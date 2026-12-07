"use client";

import {
  DismissableLayer,
  findTextMatch,
  foldText,
  Portal,
  Presence,
  useCallbackRef,
  useComposedRefs,
  useControllableState,
  useId,
  useIsomorphicLayoutEffect,
  useVirtualList,
  VisuallyHidden,
} from "@tesseraui/core";
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type FormControlProps, useFieldControl } from "./field.tsx";
import { cx, flag } from "./internal/cx.ts";
import { useFloatingContent } from "./internal/floating.ts";
import { Icon } from "./internal/icons.tsx";
import { LayerProvider, useLayerZIndex } from "./internal/layer.tsx";
import { useFormReset } from "./internal/use-form-reset.ts";
import { Spinner } from "./spinner.tsx";

/** One option of a `Combobox`. */
export interface ComboboxOption {
  value: string;
  /** Text shown in the list and in the input once selected. Filtering matches against it. */
  label: string;
  /** Muted text at the end of the row, such as a city or a count. */
  meta?: ReactNode;
  /** A leading icon, flag or avatar. */
  icon?: ReactNode;
  /** Options with the same group are listed together under a heading. */
  group?: string;
  disabled?: boolean;
}

/** Texts of a `Combobox`, for translation. */
export interface ComboboxLabels {
  noResults: (query: string) => ReactNode;
  results: (count: number) => string;
  loading: string;
  error: string;
  retry: string;
  create: (query: string) => ReactNode;
  clear: string;
  showOptions: string;
  removeTag: (label: string) => string;
  moreTags: (hidden: string[]) => string;
}

const defaultLabels: ComboboxLabels = {
  noResults: (query) => (query === "" ? "No options" : `No results for “${query}”`),
  results: (count) => (count === 1 ? "1 result" : `${count} results`),
  loading: "Searching…",
  error: "Couldn’t load options.",
  retry: "Retry",
  create: (query) => (
    <>
      Create <strong>“{query}”</strong>
    </>
  ),
  clear: "Clear",
  showOptions: "Show options",
  removeTag: (label) => `Remove ${label}`,
  moreTags: (hidden) => `Show ${hidden.length} more: ${hidden.join(", ")}`,
};

/** State passed to `renderOption`. */
export interface ComboboxOptionState {
  selected: boolean;
  highlighted: boolean;
  /** The label with the matched part wrapped in `<mark>`. */
  label: ReactNode;
}

/** Numbers passed to `status` for the line under the list. */
export interface ComboboxStatusInfo {
  query: string;
  /** Options matching the query. */
  count: number;
  /** All options before filtering. */
  total: number;
  loading: boolean;
}

export interface ComboboxLoadContext {
  /** Aborted when a newer query starts or the list closes. Pass it to `fetch`. */
  signal: AbortSignal;
}

interface ComboboxBaseProps extends FormControlProps {
  /** Options to filter in the browser. */
  options?: ComboboxOption[];
  /**
   * Loads options for a query from a server, after `debounce` ms. Older requests are aborted
   * through `signal` and their late results dropped. When set, `options` only seeds the labels of
   * the initial value.
   */
  loadOptions?: (query: string, context: ComboboxLoadContext) => Promise<ComboboxOption[]>;
  /** Delay before `loadOptions` runs, in ms. Defaults to 200. */
  debounce?: number;
  /**
   * Decides whether an option matches the query. Defaults to a case- and accent-insensitive
   * substring match on the label. `false` keeps every option, for lists filtered elsewhere.
   */
  filter?: ((option: ComboboxOption, query: string) => boolean) | false;
  /** Controlled text of the input. */
  inputValue?: string;
  /** Initial text of the input when uncontrolled. */
  defaultInputValue?: string;
  onInputValueChange?: (value: string) => void;
  /** Controlled open state of the list. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Offer “Create …” for text that matches no option. */
  creatable?: boolean;
  /** Called to create an option from the typed text. Return the new option, or nothing to use the text as both value and label. */
  onCreate?: (query: string) => ComboboxOption | undefined;
  /** Shown when nothing matches. Defaults to “No results for …”. */
  emptyContent?: ReactNode | ((query: string) => ReactNode);
  /** A line under the list, such as “4 of 12,480 customers”. */
  status?: (info: ComboboxStatusInfo) => ReactNode;
  /** Custom content of an option row. */
  renderOption?: (option: ComboboxOption, state: ComboboxOptionState) => ReactNode;
  /** Tags shown before the rest collapse into “+N”. Defaults to 3. */
  maxVisibleTags?: number;
  /** A leading icon in the field. */
  icon?: ReactNode;
  placeholder?: string;
  /** Name of the hidden inputs, so the value is submitted with a `<form>`. */
  name?: string;
  /** Id of the `<form>` the hidden inputs belong to. */
  form?: string;
  /** Id of the input. Taken from the surrounding `Field` when omitted. */
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  /** Texts for translation. */
  labels?: Partial<ComboboxLabels>;
  className?: string;
  /** Class of the floating list. */
  contentClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

export interface ComboboxSingleProps extends ComboboxBaseProps {
  multiple?: false;
  /** Controlled value, or `null` for none. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

export interface ComboboxMultipleProps extends ComboboxBaseProps {
  /** Allow several values, shown as removable tags. */
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;

const CREATE_KEY = "\u0000create";
const RETRY_KEY = "\u0000retry";
const PAGE_SIZE = 10;
const noOptions: ComboboxOption[] = [];

type Row =
  | { type: "group"; label: string }
  | { type: "option"; option: ComboboxOption; index: number };

function toValues(value: string | string[] | null | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  if (value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function buildRows(options: ComboboxOption[]): Row[] {
  if (!options.some((option) => option.group !== undefined)) {
    return options.map((option, index) => ({ type: "option", option, index }));
  }
  const groups = new Map<string, ComboboxOption[]>();
  for (const option of options) {
    const key = option.group ?? "";
    const list = groups.get(key);
    if (list) list.push(option);
    else groups.set(key, [option]);
  }
  const rows: Row[] = [];
  let index = 0;
  for (const [label, list] of groups) {
    if (label !== "") rows.push({ type: "group", label });
    for (const option of list) {
      rows.push({ type: "option", option, index });
      index += 1;
    }
  }
  return rows;
}

function highlightMatch(label: string, query: string): ReactNode {
  const range = findTextMatch(label, query);
  if (range === null) return label;
  return (
    <>
      {label.slice(0, range[0])}
      <mark className="ts-option-match">{label.slice(range[0], range[1])}</mark>
      {label.slice(range[1])}
    </>
  );
}

function readPx(element: Element, property: string, fallback: number): number {
  const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(property));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * A text input that filters a list: the APG editable combobox with list autocomplete. Matches
 * ignore case and accents and are highlighted, several values show as tags (Backspace removes the
 * last), unknown text can be created, options can load from a server with debounce and
 * cancellation, and the list is virtualised, so tens of thousands of options stay smooth.
 *
 * @example
 * <Field label="Customer">
 *   <Combobox name="customer" options={customers} placeholder="Search customers" />
 * </Field>
 */
export function Combobox(props: ComboboxProps): ReactElement {
  const {
    options: optionsProp,
    loadOptions,
    debounce = 200,
    filter,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    creatable = false,
    onCreate,
    emptyContent,
    status,
    renderOption,
    maxVisibleTags = 3,
    icon,
    placeholder,
    name,
    form,
    labels: labelsProp,
    className,
    contentClassName,
    ref,
  } = props;
  const multiple = props.multiple === true;
  const labels = { ...defaultLabels, ...labelsProp };
  const control = useFieldControl(
    {
      id: props.id,
      "aria-describedby": props["aria-describedby"],
      disabled: props.disabled,
      readOnly: props.readOnly,
      invalid: props.invalid,
      required: props.required,
    },
    "ts-combobox",
  );
  const interactive = !control.disabled && !control.readOnly;
  const listboxId = useId(undefined, "ts-combobox-listbox");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const composedInputRef = useComposedRefs<HTMLInputElement>(ref, inputRef);
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);

  const cache = useRef(new Map<string, ComboboxOption>());
  for (const option of optionsProp ?? noOptions) {
    if (!cache.current.has(option.value)) cache.current.set(option.value, option);
  }
  const labelOf = (value: string) => cache.current.get(value)?.label ?? value;

  const defaultValues = useRef(toValues(props.defaultValue) ?? []);
  const onValueChange = props.onValueChange as
    | ((value: string | string[] | null) => void)
    | undefined;
  const [values, setValues] = useControllableState<string[]>({
    value: toValues(props.value),
    defaultValue: defaultValues.current,
    onChange: (next) => onValueChange?.(multiple ? next : (next[0] ?? null)),
  });
  const initialInput = useRef(
    props.defaultInputValue ??
      (multiple || defaultValues.current[0] === undefined ? "" : labelOf(defaultValues.current[0])),
  );
  const [inputValue, setInputValue] = useControllableState({
    value: props.inputValue,
    defaultValue: initialInput.current,
    onChange: props.onInputValueChange,
  });
  const [open, setOpenState] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [dirty, setDirty] = useState(false);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [tagsExpanded, setTagsExpanded] = useState(false);
  const query = dirty || multiple ? inputValue : "";

  const [loaded, setLoaded] = useState<ComboboxOption[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const load = useCallbackRef(loadOptions);
  const async = loadOptions !== undefined;

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt changes only to retry a failed request
  useEffect(() => {
    if (!async || !open) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const timer = setTimeout(() => {
      load(query, { signal: controller.signal })?.then(
        (result) => {
          if (controller.signal.aborted) return;
          for (const option of result) cache.current.set(option.value, option);
          setLoaded(result);
          setLoading(false);
        },
        (reason: unknown) => {
          if (controller.signal.aborted) return;
          setError(reason);
          setLoading(false);
        },
      );
    }, debounce);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [async, open, query, debounce, attempt, load]);

  const source = async ? (loaded ?? noOptions) : (optionsProp ?? noOptions);
  const folded = useMemo(() => source.map((option) => foldText(option.label)), [source]);
  const filtered = useMemo(() => {
    if (async || filter === false) return source;
    const needle = foldText(query).trim();
    if (filter) return source.filter((option) => filter(option, query));
    if (needle === "") return source;
    return source.filter((_, index) => folded[index]?.includes(needle));
  }, [async, filter, source, folded, query]);
  const rows = useMemo(() => buildRows(filtered), [filtered]);
  const trimmed = query.trim();
  const showCreate =
    creatable &&
    trimmed !== "" &&
    !loading &&
    !source.some((option) => foldText(option.label) === foldText(trimmed));
  const showRetry = error !== null && !loading;

  const navigation = useMemo(() => {
    const keys: string[] = [];
    for (const row of rows) {
      if (row.type === "option" && !row.option.disabled) keys.push(row.option.value);
    }
    if (showCreate) keys.push(CREATE_KEY);
    if (showRetry) keys.push(RETRY_KEY);
    return keys;
  }, [rows, showCreate, showRetry]);

  const rowIndexByValue = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach((row, index) => {
      if (row.type === "option") map.set(row.option.value, index);
    });
    return map;
  }, [rows]);

  const setOpen = (next: boolean) => {
    if (next && !interactive) return;
    setOpenState(next);
    if (!next) setHighlighted(null);
  };

  const highlightKeyboard = useRef(true);
  const highlight = (key: string | null, keyboard = true) => {
    highlightKeyboard.current = keyboard;
    setHighlighted(key);
  };

  useIsomorphicLayoutEffect(() => {
    if (!open) return;
    if (highlighted !== null && navigation.includes(highlighted)) return;
    if (highlighted === null && trimmed === "") return;
    highlight(navigation[0] ?? null);
  }, [open, navigation, trimmed]);

  const selectedLabel = multiple || values[0] === undefined ? "" : labelOf(values[0]);
  const syncedLabel = useRef(selectedLabel);
  useIsomorphicLayoutEffect(() => {
    if (syncedLabel.current === selectedLabel) return;
    syncedLabel.current = selectedLabel;
    if (!multiple && !dirty) setInputValue(selectedLabel);
  }, [selectedLabel]);

  const commitSingle = (value: string | null) => {
    setValues(value === null ? [] : [value]);
    setInputValue(value === null ? "" : labelOf(value));
    setDirty(false);
    setOpen(false);
  };

  const choose = (value: string) => {
    if (!interactive) return;
    if (multiple) {
      setValues((current) =>
        current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
      );
      setInputValue("");
      setDirty(false);
      return;
    }
    commitSingle(value);
  };

  const create = () => {
    if (!interactive || trimmed === "") return;
    const created = onCreate?.(trimmed) ?? { value: trimmed, label: trimmed };
    cache.current.set(created.value, created);
    if (multiple) {
      setValues((current) =>
        current.includes(created.value) ? current : [...current, created.value],
      );
      setInputValue("");
      setDirty(false);
      return;
    }
    commitSingle(created.value);
  };

  const activate = (key: string) => {
    if (key === CREATE_KEY) create();
    else if (key === RETRY_KEY) setAttempt((count) => count + 1);
    else choose(key);
  };

  const removeValue = (value: string) => {
    if (!interactive) return;
    setValues((current) => current.filter((v) => v !== value));
  };

  const reset = () => {
    setValues(defaultValues.current);
    setInputValue(initialInput.current);
    setDirty(false);
    setOpen(false);
  };
  useFormReset(inputRef, reset);

  const openList = (target: "selected" | "first" | "last" | "none") => {
    if (!interactive) return;
    setOpenState(true);
    if (target === "none") return highlight(null);
    const selected = navigation.find((key) => values.includes(key));
    highlight(
      target === "last"
        ? (navigation.at(-1) ?? null)
        : target === "selected"
          ? (selected ?? navigation[0] ?? null)
          : (navigation[0] ?? null),
    );
  };

  const move = (delta: number) => {
    if (navigation.length === 0) return;
    const index = highlighted === null ? -1 : navigation.indexOf(highlighted);
    const next =
      index === -1
        ? delta > 0
          ? 0
          : navigation.length - 1
        : Math.min(navigation.length - 1, Math.max(0, index + delta));
    highlight(navigation[next] ?? null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!interactive) return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!open) openList(event.altKey ? "none" : "selected");
        else move(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (!open) openList("last");
        else if (event.altKey) setOpen(false);
        else move(-1);
        break;
      case "PageDown":
        if (!open) return;
        event.preventDefault();
        move(PAGE_SIZE);
        break;
      case "PageUp":
        if (!open) return;
        event.preventDefault();
        move(-PAGE_SIZE);
        break;
      case "Enter":
        if (!open) return;
        event.preventDefault();
        if (highlighted !== null) activate(highlighted);
        break;
      case "Escape":
        if (open) return;
        if (inputValue !== "" || (!multiple && values.length > 0)) {
          event.preventDefault();
          event.stopPropagation();
          if (multiple) setInputValue("");
          else commitSingle(null);
        }
        break;
      case "Backspace": {
        const last = values.at(-1);
        if (multiple && inputValue === "" && last !== undefined) {
          event.preventDefault();
          removeValue(last);
        }
        break;
      }
    }
  };

  const handleBlur = () => {
    setOpen(false);
    if (multiple) {
      if (dirty) setInputValue("");
      setDirty(false);
      return;
    }
    if (!dirty) return;
    if (inputValue.trim() === "") commitSingle(null);
    else {
      setInputValue(selectedLabel);
      setDirty(false);
    }
  };

  const optionCount = filtered.length;
  const listVisible = rows.length > 0 || showCreate || showRetry;
  const activeId =
    open && highlighted !== null
      ? highlighted === CREATE_KEY
        ? `${listboxId}-create`
        : highlighted === RETRY_KEY
          ? `${listboxId}-retry`
          : rowIndexByValue.has(highlighted)
            ? `${listboxId}-${rowIndexByValue.get(highlighted)}`
            : undefined
      : undefined;

  const visibleTags = tagsExpanded ? values : values.slice(0, maxVisibleTags);
  const hiddenTags = values.slice(visibleTags.length);
  const showClear = interactive && !multiple && (inputValue !== "" || values.length > 0);

  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: clicks on the field's padding focus the input, which carries the role and keyboard handling */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the input inside handles the keyboard */}
      <div
        ref={setAnchor}
        className={cx("ts-input", "ts-combobox", className)}
        data-multiple={flag(multiple)}
        data-state={open ? "open" : "closed"}
        data-invalid={flag(control.invalid)}
        data-readonly={flag(control.readOnly)}
        data-disabled={flag(control.disabled)}
        onClick={(event) => {
          if (event.target === event.currentTarget) inputRef.current?.focus();
        }}
      >
        {icon === undefined ? null : (
          <span aria-hidden="true" className="ts-input-slot">
            {icon}
          </span>
        )}
        {multiple
          ? visibleTags.map((value) => (
              <span key={value} className="ts-tag" data-disabled={flag(!interactive)}>
                <span className="ts-tag-label">{labelOf(value)}</span>
                {interactive ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    className="ts-tag-remove"
                    aria-label={labels.removeTag(labelOf(value))}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => removeValue(value)}
                  >
                    <Icon name="x" />
                  </button>
                ) : null}
              </span>
            ))
          : null}
        {multiple && hiddenTags.length > 0 ? (
          <button
            type="button"
            tabIndex={-1}
            className="ts-tag-more"
            aria-label={labels.moreTags(hiddenTags.map(labelOf))}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => setTagsExpanded(true)}
          >
            +{hiddenTags.length}
          </button>
        ) : null}
        <input
          ref={composedInputRef}
          type="text"
          role="combobox"
          id={control.id}
          className="ts-input-control ts-combobox-input"
          aria-label={props["aria-label"]}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open && listVisible ? listboxId : undefined}
          aria-activedescendant={activeId}
          aria-describedby={control.describedBy}
          aria-invalid={control.invalid || undefined}
          aria-required={control.required || undefined}
          aria-busy={loading || undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={multiple && values.length > 0 ? undefined : placeholder}
          required={!multiple && control.required}
          disabled={control.disabled}
          readOnly={control.readOnly}
          value={inputValue}
          onChange={(event) => {
            setInputValue(event.target.value);
            setDirty(true);
            if (!open) setOpen(true);
          }}
          onClick={() => {
            if (!open) openList("selected");
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
        {loading ? (
          <span className="ts-input-slot ts-combobox-spinner">
            <Spinner />
          </span>
        ) : showClear ? (
          <button
            type="button"
            tabIndex={-1}
            className="ts-input-button"
            aria-label={labels.clear}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              commitSingle(null);
              inputRef.current?.focus();
            }}
          >
            <Icon name="x" />
          </button>
        ) : interactive ? (
          <button
            type="button"
            tabIndex={-1}
            className="ts-input-button ts-combobox-toggle"
            aria-label={labels.showOptions}
            aria-expanded={open}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              inputRef.current?.focus();
              if (open) setOpen(false);
              else openList("selected");
            }}
          >
            <Icon name="chevronDown" />
          </button>
        ) : control.readOnly ? (
          <span aria-hidden="true" className="ts-input-slot">
            <Icon name="lock" />
          </span>
        ) : null}
      </div>
      {values.map((value) => (
        <input
          key={value}
          type="hidden"
          name={name}
          form={form}
          value={value}
          disabled={control.disabled}
        />
      ))}
      <Portal>
        <Presence present={open}>
          <ComboboxContent
            open={open}
            anchor={anchor}
            className={contentClassName}
            onDismiss={() => setOpen(false)}
            input={inputRef.current}
          >
            {listVisible ? (
              <ComboboxList
                listboxId={listboxId}
                rows={rows}
                optionCount={optionCount}
                values={values}
                highlighted={highlighted}
                scrollToHighlighted={highlightKeyboard.current}
                rowIndexByValue={rowIndexByValue}
                query={query}
                multiple={multiple}
                loading={loading}
                label={props["aria-label"]}
                input={inputRef.current}
                renderOption={renderOption}
                onHighlight={(key) => highlight(key, false)}
                onActivate={activate}
                create={
                  showCreate ? (
                    // biome-ignore lint/a11y/useFocusableInteractive: options stay unfocused; focus remains in the combobox, which points at them through aria-activedescendant
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox handles the keyboard for its options
                    <div
                      role="option"
                      id={`${listboxId}-create`}
                      aria-selected={false}
                      className="ts-option ts-option-create"
                      data-highlighted={flag(highlighted === CREATE_KEY)}
                      onPointerMove={() => {
                        if (highlighted !== CREATE_KEY) highlight(CREATE_KEY, false);
                      }}
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={create}
                    >
                      <span aria-hidden="true" className="ts-option-icon">
                        <Icon name="plus" />
                      </span>
                      <span className="ts-option-label">{labels.create(trimmed)}</span>
                      <span aria-hidden="true" className="ts-option-key">
                        ↵
                      </span>
                    </div>
                  ) : null
                }
                retry={
                  showRetry ? (
                    // biome-ignore lint/a11y/useFocusableInteractive: options stay unfocused; focus remains in the combobox, which points at them through aria-activedescendant
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox handles the keyboard for its options
                    <div
                      role="option"
                      id={`${listboxId}-retry`}
                      aria-selected={false}
                      aria-label={labels.retry}
                      aria-describedby={`${listboxId}-error`}
                      className="ts-listbox-error"
                      data-highlighted={flag(highlighted === RETRY_KEY)}
                      onPointerMove={() => {
                        if (highlighted !== RETRY_KEY) highlight(RETRY_KEY, false);
                      }}
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => activate(RETRY_KEY)}
                    >
                      <Icon name="alert" />
                      <span id={`${listboxId}-error`}>{labels.error}</span>
                      <span aria-hidden="true" className="ts-listbox-retry">
                        {labels.retry}
                      </span>
                    </div>
                  ) : null
                }
              />
            ) : null}
            {loading && rows.length === 0 ? (
              <div className="ts-listbox-skeleton" aria-hidden="true">
                <span />
                <span />
              </div>
            ) : null}
            {!listVisible && !loading && error === null ? (
              <div className="ts-listbox-empty">
                {typeof emptyContent === "function"
                  ? emptyContent(trimmed)
                  : (emptyContent ?? (
                      <span className="ts-listbox-empty-title">{labels.noResults(trimmed)}</span>
                    ))}
              </div>
            ) : null}
            {status ? (
              <div className="ts-listbox-status">
                {status({ query: trimmed, count: optionCount, total: source.length, loading })}
              </div>
            ) : null}
            <VisuallyHidden role="status">
              {loading
                ? labels.loading
                : showRetry
                  ? labels.error
                  : listVisible
                    ? labels.results(optionCount)
                    : labels.noResults(trimmed)}
            </VisuallyHidden>
          </ComboboxContent>
        </Presence>
      </Portal>
    </>
  );
}

function ComboboxContent({
  open,
  anchor,
  input,
  className,
  onDismiss,
  children,
}: {
  open: boolean;
  anchor: HTMLElement | null;
  input: HTMLInputElement | null;
  className: string | undefined;
  onDismiss: () => void;
  children: ReactNode;
}): ReactElement {
  const floating = useFloatingContent({
    open,
    anchor,
    side: "bottom",
    align: "start",
    sideOffset: 4,
  });
  const zIndex = useLayerZIndex("--ts-z-popover");
  return (
    <LayerProvider zIndex={zIndex}>
      <DismissableLayer
        className={cx("ts-listbox", "ts-combobox-content", className)}
        data-state={open ? "open" : "closed"}
        data-side={floating.side}
        data-align={floating.align}
        data-reference-hidden={floating.referenceHidden ? "" : undefined}
        {...floating.scope}
        style={{ ...floating.style, "--ts-layer-z": zIndex } as CSSProperties}
        ref={floating.setFloating}
        onPointerDownOutside={(event) => {
          if (anchor?.contains(event.detail.originalEvent.target as Node)) event.preventDefault();
        }}
        onFocusOutside={(event) => {
          if (event.detail.originalEvent.target === input) event.preventDefault();
        }}
        onDismiss={onDismiss}
      >
        {children}
      </DismissableLayer>
    </LayerProvider>
  );
}

interface ComboboxListProps {
  listboxId: string;
  rows: Row[];
  optionCount: number;
  values: string[];
  highlighted: string | null;
  scrollToHighlighted: boolean;
  rowIndexByValue: Map<string, number>;
  query: string;
  multiple: boolean;
  loading: boolean;
  label: string | undefined;
  input: HTMLInputElement | null;
  renderOption: ComboboxBaseProps["renderOption"];
  onHighlight: (key: string) => void;
  onActivate: (key: string) => void;
  create: ReactNode;
  retry: ReactNode;
}

function ComboboxList({
  listboxId,
  rows,
  optionCount,
  values,
  highlighted,
  scrollToHighlighted,
  rowIndexByValue,
  query,
  multiple,
  loading,
  label,
  input,
  renderOption,
  onHighlight,
  onActivate,
  create,
  retry,
}: ComboboxListProps): ReactElement {
  const [metrics, setMetrics] = useState({ itemSize: 32, padding: 4 });
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const list = useVirtualList({
    count: rows.length,
    itemSize: metrics.itemSize,
    paddingStart: metrics.padding,
    paddingEnd: create === null && retry === null ? metrics.padding : 0,
  });
  const composedRef = useComposedRefs<HTMLDivElement>(viewportRef, list.scrollRef);

  useIsomorphicLayoutEffect(() => {
    const element = viewportRef.current;
    if (element === null) return;
    const itemSize = readPx(element, "--ts-item-height", 32);
    const padding = readPx(element, "--ts-space-1", 4);
    setMetrics((current) =>
      current.itemSize === itemSize && current.padding === padding
        ? current
        : { itemSize, padding },
    );
  }, []);

  const highlightedRow = highlighted === null ? undefined : rowIndexByValue.get(highlighted);
  const { scrollToIndex } = list;
  useIsomorphicLayoutEffect(() => {
    if (highlightedRow !== undefined && scrollToHighlighted) scrollToIndex(highlightedRow);
  }, [highlightedRow, scrollToHighlighted, scrollToIndex]);

  const labelIds = input
    ? Array.from(input.labels ?? [], (element) => element.id).filter(Boolean)
    : [];
  let pinnedGroup: string | null = null;
  for (let index = list.firstVisibleIndex; index >= 0; index -= 1) {
    const row = rows[index];
    if (row?.type === "group") {
      if (index < list.firstVisibleIndex) pinnedGroup = row.label;
      break;
    }
  }

  return (
    <div
      ref={composedRef}
      role="listbox"
      id={listboxId}
      tabIndex={-1}
      aria-labelledby={labelIds.length > 0 ? labelIds.join(" ") : undefined}
      aria-label={labelIds.length > 0 ? undefined : label}
      aria-multiselectable={multiple || undefined}
      aria-busy={loading || undefined}
      className="ts-listbox-viewport"
      data-loading={flag(loading)}
    >
      {pinnedGroup === null ? null : (
        <div
          aria-hidden="true"
          className="ts-listbox-label ts-listbox-pinned"
          style={{ blockSize: metrics.itemSize, marginBlockEnd: -metrics.itemSize }}
        >
          {pinnedGroup}
        </div>
      )}
      <div className="ts-listbox-rows" style={{ blockSize: list.totalSize }}>
        {list.items.map((item) => {
          const row = rows[item.index];
          if (row === undefined) return null;
          const style: CSSProperties = { insetBlockStart: item.start, blockSize: item.size };
          if (row.type === "group") {
            return (
              <div
                key={`group-${row.label}`}
                role="presentation"
                className="ts-listbox-label"
                style={style}
              >
                {row.label}
              </div>
            );
          }
          const { option } = row;
          const selected = values.includes(option.value);
          const isHighlighted = highlighted === option.value;
          const labelNode = highlightMatch(option.label, query);
          return (
            // biome-ignore lint/a11y/useFocusableInteractive: options stay unfocused; focus remains in the combobox, which points at them through aria-activedescendant
            // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox handles the keyboard for its options
            <div
              key={option.value}
              role="option"
              id={`${listboxId}-${item.index}`}
              aria-selected={selected}
              aria-disabled={option.disabled || undefined}
              aria-setsize={optionCount}
              aria-posinset={row.index + 1}
              className="ts-option ts-option-row"
              data-state={selected ? "checked" : "unchecked"}
              data-highlighted={flag(isHighlighted)}
              data-disabled={flag(option.disabled)}
              style={style}
              onPointerMove={() => {
                if (!option.disabled && !isHighlighted) onHighlight(option.value);
              }}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                if (!option.disabled) onActivate(option.value);
              }}
            >
              {renderOption ? (
                renderOption(option, { selected, highlighted: isHighlighted, label: labelNode })
              ) : (
                <>
                  {multiple ? (
                    <span
                      aria-hidden="true"
                      className="ts-option-check"
                      data-state={selected ? "checked" : "unchecked"}
                    >
                      {selected ? <Icon name="check" /> : null}
                    </span>
                  ) : option.icon === undefined ? null : (
                    <span aria-hidden="true" className="ts-option-icon">
                      {option.icon}
                    </span>
                  )}
                  <span className="ts-option-label">{labelNode}</span>
                  {option.meta === undefined ? null : (
                    <span className="ts-option-meta">{option.meta}</span>
                  )}
                  {!multiple && selected ? (
                    <span aria-hidden="true" className="ts-option-indicator">
                      <Icon name="check" />
                    </span>
                  ) : null}
                </>
              )}
            </div>
          );
        })}
      </div>
      {create === null ? null : (
        <>
          {rows.length > 0 ? <div aria-hidden="true" className="ts-listbox-separator" /> : null}
          <div className="ts-listbox-create">{create}</div>
        </>
      )}
      {retry === null ? null : (
        <>
          {rows.length > 0 || create !== null ? (
            <div aria-hidden="true" className="ts-listbox-separator" />
          ) : null}
          {retry}
        </>
      )}
    </div>
  );
}
