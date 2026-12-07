"use client";

import {
  type CollectionItem,
  CollectionProvider,
  composeEventHandlers,
  createCollection,
  DismissableLayer,
  Portal,
  Presence,
  useCollectionItem,
  useCollectionItems,
  useComposedRefs,
  useControllableState,
  useId,
  useIsomorphicLayoutEffect,
  useTypeahead,
  visuallyHiddenStyle,
} from "@tesseraui/core";
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  createContext,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { type FormControlProps, useFieldControl } from "./field.tsx";
import { cx, flag } from "./internal/cx.ts";
import { type FloatingContentProps, useFloatingContent } from "./internal/floating.ts";
import { Icon } from "./internal/icons.tsx";
import { LayerProvider, useLayerZIndex } from "./internal/layer.tsx";
import { useFormReset } from "./internal/use-form-reset.ts";
import { Spinner } from "./spinner.tsx";

interface SelectItemData {
  value: string;
  disabled: boolean;
  textValue: string | undefined;
  id: string;
}

const SelectItems = createCollection<SelectItemData>("Select.Item");

const PAGE_SIZE = 10;

function getItemText(item: CollectionItem<SelectItemData>): string {
  if (item.data.textValue !== undefined) return item.data.textValue;
  const text = item.element.querySelector("[data-ts-item-text]") ?? item.element;
  return (text.textContent ?? "").trim();
}

function uniqueByValue(items: CollectionItem<SelectItemData>[]): CollectionItem<SelectItemData>[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.data.value)) return false;
    seen.add(item.data.value);
    return true;
  });
}

type HighlightSource = "keyboard" | "pointer";

interface SelectContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  openWith: (target: "selected" | "first" | "last") => void;
  multiple: boolean;
  values: string[];
  selectValue: (value: string) => void;
  highlighted: string | null;
  highlight: (value: string | null, source: HighlightSource) => void;
  highlightSource: RefObject<HighlightSource>;
  items: CollectionItem<SelectItemData>[];
  triggerId: string;
  listboxId: string;
  trigger: HTMLButtonElement | null;
  setTrigger: (node: HTMLButtonElement | null) => void;
  describedBy: string | undefined;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  required: boolean;
  loading: boolean;
}

const SelectContext = createContext<SelectContextValue | null>(null);

function useSelect(part: string): SelectContextValue {
  const context = useContext(SelectContext);
  if (context === null) throw new Error(`Select.${part} must be rendered inside Select.Root`);
  return context;
}

interface SelectRootBaseProps extends FormControlProps {
  /** Controlled open state of the listbox. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Name of the hidden native `<select>`, so the value is submitted with a `<form>`. */
  name?: string;
  /** Id of the `<form>` the hidden select belongs to, when it is rendered outside of it. */
  form?: string;
  /** Show a spinner instead of the chevron and mark the trigger `aria-busy`, while options load. */
  loading?: boolean;
  /** Id of the trigger. Taken from the surrounding `Field` when omitted. */
  id?: string;
  /** Extra ids for the trigger's `aria-describedby`. */
  "aria-describedby"?: string;
  children?: ReactNode;
}

export interface SelectSingleRootProps extends SelectRootBaseProps {
  multiple?: false;
  /** Controlled value: the selected option's `value`, or `null` for none. */
  value?: string | null;
  /** Initial value when uncontrolled. */
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

export interface SelectMultipleRootProps extends SelectRootBaseProps {
  /** Allow several values. Enter and Space toggle options and keep the list open. */
  multiple: true;
  /** Controlled values. */
  value?: string[];
  /** Initial values when uncontrolled. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type SelectRootProps = SelectSingleRootProps | SelectMultipleRootProps;

function toValues(value: string | string[] | null | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  if (value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function sameValues(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function SelectRoot(props: SelectRootProps): ReactElement {
  return (
    <CollectionProvider collection={SelectItems}>
      <SelectRootImpl {...props} />
    </CollectionProvider>
  );
}

function SelectRootImpl(props: SelectRootProps): ReactElement {
  const {
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    name,
    form,
    loading = false,
    children,
  } = props;
  const multiple = props.multiple === true;
  const control = useFieldControl(
    {
      id: props.id,
      "aria-describedby": props["aria-describedby"],
      disabled: props.disabled,
      readOnly: props.readOnly,
      invalid: props.invalid,
      required: props.required,
    },
    "ts-select",
  );
  const [open, setOpenState] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const defaultValues = useRef(toValues(props.defaultValue) ?? []);
  const controlled = toValues(props.value);
  const onValueChange = props.onValueChange as
    | ((value: string | string[] | null) => void)
    | undefined;
  const [values, setValues] = useControllableState<string[]>({
    value: controlled,
    defaultValue: defaultValues.current,
    onChange: (next) => onValueChange?.(multiple ? next : (next[0] ?? null)),
  });
  const items = useCollectionItems(SelectItems);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const highlightSource = useRef<HighlightSource>("keyboard");
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const listboxId = useId(undefined, "ts-select-listbox");
  const nativeRef = useRef<HTMLSelectElement | null>(null);
  const interactive = !control.disabled && !control.readOnly;

  const highlight = useCallback((value: string | null, source: HighlightSource) => {
    highlightSource.current = source;
    setHighlighted(value);
  }, []);

  const setOpen = useCallback(
    (next: boolean) => {
      if (next && !interactive) return;
      setOpenState(next);
      if (!next) setHighlighted(null);
    },
    [interactive, setOpenState],
  );

  const openWith = useCallback(
    (target: "selected" | "first" | "last") => {
      if (!interactive) return;
      const enabled = items.filter((item) => !item.data.disabled);
      const selected = enabled.find((item) => values.includes(item.data.value));
      const pick =
        target === "last"
          ? enabled.at(-1)
          : target === "selected"
            ? (selected ?? enabled[0])
            : enabled[0];
      highlight(pick?.data.value ?? null, "keyboard");
      setOpenState(true);
    },
    [interactive, items, values, highlight, setOpenState],
  );

  const highlightOnMount = useRef(open);
  useIsomorphicLayoutEffect(() => {
    if (!highlightOnMount.current || items.length === 0) return;
    highlightOnMount.current = false;
    if (open && highlighted === null) openWith("selected");
  }, [items, open, highlighted, openWith]);

  const selectValue = useCallback(
    (value: string) => {
      if (!interactive) return;
      if (multiple) {
        setValues((current) =>
          current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
        );
        return;
      }
      setValues((current) => (sameValues(current, [value]) ? current : [value]));
      setOpen(false);
    },
    [interactive, multiple, setValues, setOpen],
  );

  useFormReset(nativeRef, () => setValues(defaultValues.current));

  const context = useMemo<SelectContextValue>(
    () => ({
      open,
      setOpen,
      openWith,
      multiple,
      values,
      selectValue,
      highlighted,
      highlight,
      highlightSource,
      items,
      triggerId: control.id,
      listboxId,
      trigger,
      setTrigger,
      describedBy: control.describedBy,
      disabled: control.disabled,
      readOnly: control.readOnly,
      invalid: control.invalid,
      required: control.required,
      loading,
    }),
    [
      open,
      setOpen,
      openWith,
      multiple,
      values,
      selectValue,
      highlighted,
      highlight,
      items,
      control.id,
      listboxId,
      trigger,
      control.describedBy,
      control.disabled,
      control.readOnly,
      control.invalid,
      control.required,
      loading,
    ],
  );

  const options = uniqueByValue(items);
  const nativeValue = multiple ? values : (values[0] ?? "");

  return (
    <SelectContext.Provider value={context}>
      {children}
      <select
        ref={nativeRef}
        aria-hidden="true"
        tabIndex={-1}
        name={name}
        form={form}
        multiple={multiple}
        required={control.required}
        disabled={control.disabled}
        value={nativeValue}
        style={visuallyHiddenStyle}
        data-ts-select-native=""
        onFocus={() => trigger?.focus()}
        onChange={(event) => {
          const selected = Array.from(event.currentTarget.selectedOptions, (o) => o.value).filter(
            (value) => value !== "",
          );
          setValues(selected);
        }}
      >
        {multiple ? null : <option value="" />}
        {options.map((item) => (
          <option key={item.data.value} value={item.data.value} disabled={item.data.disabled}>
            {getItemText(item)}
          </option>
        ))}
      </select>
    </SelectContext.Provider>
  );
}

export interface SelectTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" | "disabled"> {
  ref?: Ref<HTMLButtonElement>;
}

function moveIndex(
  items: CollectionItem<SelectItemData>[],
  current: string | null,
  delta: number,
): string | null {
  const enabled = items.filter((item) => !item.data.disabled);
  if (enabled.length === 0) return null;
  const index = enabled.findIndex((item) => item.data.value === current);
  if (index === -1) return (delta > 0 ? enabled[0] : enabled.at(-1))?.data.value ?? null;
  const next = Math.min(enabled.length - 1, Math.max(0, index + delta));
  return enabled[next]?.data.value ?? null;
}

/**
 * The button that opens the listbox, following the APG select-only combobox: `role="combobox"`,
 * focus stays on it and `aria-activedescendant` points at the highlighted option.
 */
function SelectTrigger({
  className,
  onKeyDown,
  onKeyUp,
  onClick,
  children,
  ref,
  ...props
}: SelectTriggerProps): ReactElement {
  const context = useSelect("Trigger");
  const composedRef = useComposedRefs<HTMLButtonElement>(ref, context.setTrigger);
  const enabledItems = context.items.filter((item) => !item.data.disabled);
  const activeId = context.open
    ? context.items.find((item) => item.data.value === context.highlighted)?.data.id
    : undefined;

  const typeahead = useTypeahead({
    getTexts: () => enabledItems.map(getItemText),
    getCurrentIndex: () => {
      const reference = context.open ? context.highlighted : (context.values[0] ?? null);
      return enabledItems.findIndex((item) => item.data.value === reference);
    },
    onMatch: (index) => {
      const value = enabledItems[index]?.data.value ?? null;
      context.highlight(value, "keyboard");
      if (!context.open) context.setOpen(true);
    },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (context.disabled || context.readOnly) return;
    typeahead(event);
    if (event.defaultPrevented) return;
    const { key } = event;
    if (!context.open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || key === " ") {
        event.preventDefault();
        context.openWith("selected");
      } else if (key === "Home") {
        event.preventDefault();
        context.openWith("first");
      } else if (key === "End") {
        event.preventDefault();
        context.openWith("last");
      }
      return;
    }
    const move = (value: string | null) => {
      event.preventDefault();
      context.highlight(value, "keyboard");
    };
    switch (key) {
      case "ArrowDown":
        move(moveIndex(context.items, context.highlighted, 1));
        break;
      case "ArrowUp":
        if (event.altKey) {
          event.preventDefault();
          if (context.highlighted !== null && !context.multiple) {
            context.selectValue(context.highlighted);
          } else context.setOpen(false);
          break;
        }
        move(moveIndex(context.items, context.highlighted, -1));
        break;
      case "PageDown":
        move(moveIndex(context.items, context.highlighted, PAGE_SIZE));
        break;
      case "PageUp":
        move(moveIndex(context.items, context.highlighted, -PAGE_SIZE));
        break;
      case "Home":
        move(enabledItems[0]?.data.value ?? null);
        break;
      case "End":
        move(enabledItems.at(-1)?.data.value ?? null);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (context.highlighted !== null) context.selectValue(context.highlighted);
        break;
      case "Tab":
        if (context.highlighted !== null && !context.multiple) {
          context.selectValue(context.highlighted);
        } else context.setOpen(false);
        break;
    }
  };

  return (
    <button
      type="button"
      role="combobox"
      id={context.triggerId}
      aria-haspopup="listbox"
      aria-expanded={context.open}
      aria-controls={context.open ? context.listboxId : undefined}
      aria-activedescendant={activeId}
      aria-describedby={context.describedBy}
      aria-invalid={context.invalid || undefined}
      aria-required={context.required || undefined}
      aria-readonly={context.readOnly || undefined}
      aria-busy={context.loading || undefined}
      disabled={context.disabled}
      className={cx("ts-select-trigger", className)}
      data-state={context.open ? "open" : "closed"}
      data-placeholder={flag(context.values.length === 0)}
      data-invalid={flag(context.invalid)}
      data-readonly={flag(context.readOnly)}
      data-disabled={flag(context.disabled)}
      data-loading={flag(context.loading)}
      {...props}
      ref={composedRef}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
      onKeyUp={composeEventHandlers(onKeyUp, (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === " ") event.preventDefault();
      })}
      onClick={composeEventHandlers(onClick, () => {
        if (context.open) context.setOpen(false);
        else context.openWith("selected");
      })}
    >
      {children}
    </button>
  );
}

export interface SelectValueProps extends HTMLAttributes<HTMLSpanElement> {
  /** Muted text shown while nothing is selected. */
  placeholder?: ReactNode;
  /** How several values are shown. Defaults to the labels joined with commas. */
  formatValues?: (labels: string[]) => ReactNode;
  ref?: Ref<HTMLSpanElement>;
}

/** The selected option's text, or the placeholder. */
function SelectValue({
  placeholder,
  formatValues,
  className,
  children,
  ...props
}: SelectValueProps): ReactElement {
  const context = useSelect("Value");
  const labels = context.values.map((value) => {
    const item = context.items.find((entry) => entry.data.value === value);
    return item === undefined ? value : getItemText(item);
  });
  const empty = labels.length === 0;
  const content =
    children ?? (empty ? placeholder : formatValues ? formatValues(labels) : labels.join(", "));
  return (
    <span className={cx("ts-select-value", className)} data-placeholder={flag(empty)} {...props}>
      {content}
    </span>
  );
}

export interface SelectIconProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
}

/** The chevron at the end of the trigger. Shows a spinner while loading and a lock when read-only. */
function SelectIcon({ className, children, ...props }: SelectIconProps): ReactElement {
  const context = useSelect("Icon");
  let icon: ReactNode = children ?? <Icon name="chevronDown" className="ts-select-chevron" />;
  if (context.loading) icon = <Spinner />;
  else if (context.readOnly) icon = <Icon name="lock" className="ts-select-lock" />;
  return (
    <span aria-hidden="true" className={cx("ts-select-icon", className)} {...props}>
      {icon}
    </span>
  );
}

export interface SelectContentProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "role">,
    FloatingContentProps {
  /** Element to portal into. Defaults to `document.body`. */
  container?: Element | null;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The floating listbox. While closed its options stay mounted in a hidden element, so the trigger
 * can show the selected label, typeahead works and the hidden native select has every option.
 */
function SelectContent({ container, children, ref, ...props }: SelectContentProps): ReactElement {
  const context = useSelect("Content");
  return (
    <>
      {context.open ? null : (
        <div hidden data-ts-select-collection="">
          {children}
        </div>
      )}
      <Portal container={container}>
        <Presence present={context.open}>
          <SelectContentImpl {...props} ref={ref}>
            {children}
          </SelectContentImpl>
        </Presence>
      </Portal>
    </>
  );
}

function SelectContentImpl({
  side = "bottom",
  align = "start",
  sideOffset = 4,
  alignOffset,
  avoidCollisions,
  collisionPadding,
  className,
  style,
  ref,
  ...props
}: Omit<SelectContentProps, "container">): ReactElement {
  const context = useSelect("Content");
  const floating = useFloatingContent({
    open: context.open,
    anchor: context.trigger,
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
  });
  const zIndex = useLayerZIndex("--ts-z-popover");
  const composedRef = useComposedRefs<HTMLDivElement>(ref, floating.setFloating);
  const labelIds = context.trigger
    ? Array.from(context.trigger.labels ?? [], (label) => label.id).filter(Boolean)
    : [];
  const triggerLabel = context.trigger?.getAttribute("aria-label");
  return (
    <LayerProvider zIndex={zIndex}>
      <DismissableLayer
        role="listbox"
        id={context.listboxId}
        tabIndex={-1}
        aria-labelledby={labelIds.length > 0 ? labelIds.join(" ") : undefined}
        aria-label={labelIds.length > 0 ? undefined : (triggerLabel ?? undefined)}
        aria-multiselectable={context.multiple || undefined}
        className={cx("ts-listbox", className)}
        data-state={context.open ? "open" : "closed"}
        data-side={floating.side}
        data-align={floating.align}
        data-reference-hidden={floating.referenceHidden ? "" : undefined}
        {...floating.scope}
        {...props}
        style={{ ...floating.style, "--ts-layer-z": zIndex, ...style } as CSSProperties}
        ref={composedRef}
        onPointerDownOutside={(event) => {
          if (context.trigger?.contains(event.detail.originalEvent.target as Node)) {
            event.preventDefault();
          }
        }}
        onFocusOutside={(event) => {
          if (event.detail.originalEvent.target === context.trigger) event.preventDefault();
        }}
        onDismiss={() => context.setOpen(false)}
      />
    </LayerProvider>
  );
}

const GroupContext = createContext<string | null>(null);

export interface SelectGroupProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/** Groups options under a `Select.Label`. */
function SelectGroup({ className, ...props }: SelectGroupProps): ReactElement {
  const labelId = useId(undefined, "ts-select-group");
  return (
    <GroupContext.Provider value={labelId}>
      {/* biome-ignore lint/a11y/useSemanticElements: role="group" is how a listbox groups options; a fieldset is not allowed in a listbox */}
      <div
        role="group"
        aria-labelledby={labelId}
        className={cx("ts-listbox-group", className)}
        {...props}
      />
    </GroupContext.Provider>
  );
}

export interface SelectLabelProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/** The heading of a group. Not focusable and skipped by the arrow keys. */
function SelectLabel({ className, ...props }: SelectLabelProps): ReactElement {
  const labelId = useContext(GroupContext);
  return <div id={labelId ?? undefined} className={cx("ts-listbox-label", className)} {...props} />;
}

export interface SelectSeparatorProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/** A line between groups, hidden from assistive technology. */
function SelectSeparator({ className, ...props }: SelectSeparatorProps): ReactElement {
  return <div aria-hidden="true" className={cx("ts-listbox-separator", className)} {...props} />;
}

interface ItemContextValue {
  selected: boolean;
  disabled: boolean;
}

const ItemContext = createContext<ItemContextValue>({ selected: false, disabled: false });

export interface SelectItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  /** Value submitted and reported by `onValueChange`. */
  value: string;
  /** Skipped by the arrow keys and typeahead and cannot be chosen, but still announced. */
  disabled?: boolean;
  /** Text for the trigger and typeahead. Defaults to the text of `Select.ItemText`. */
  textValue?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One option. Gets `aria-selected`, `data-state="checked"`, `data-highlighted` and `data-disabled`. */
function SelectItem({
  value,
  disabled = false,
  textValue,
  className,
  onPointerMove,
  onPointerDown,
  onClick,
  ref,
  ...props
}: SelectItemProps): ReactElement {
  const context = useSelect("Item");
  const id = useId(undefined, "ts-select-option");
  const elementRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, elementRef);
  const data = useMemo(
    () => ({ value, disabled, textValue, id }),
    [value, disabled, textValue, id],
  );
  useCollectionItem(SelectItems, elementRef, data);
  const selected = context.values.includes(value);
  const highlighted = context.open && context.highlighted === value;

  useIsomorphicLayoutEffect(() => {
    if (!highlighted || context.highlightSource.current !== "keyboard") return;
    elementRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [highlighted, context.highlightSource]);

  return (
    <ItemContext.Provider value={{ selected, disabled }}>
      {/* biome-ignore lint/a11y/useFocusableInteractive: options stay unfocused; focus remains on the trigger, which points at them through aria-activedescendant */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the trigger handles the keyboard for its options */}
      <div
        role="option"
        id={id}
        aria-selected={selected}
        aria-disabled={disabled || undefined}
        className={cx("ts-option", className)}
        data-state={selected ? "checked" : "unchecked"}
        data-highlighted={flag(highlighted)}
        data-disabled={flag(disabled)}
        {...props}
        ref={composedRef}
        onPointerMove={composeEventHandlers(onPointerMove, () => {
          if (!disabled && context.highlighted !== value) context.highlight(value, "pointer");
        })}
        onPointerDown={composeEventHandlers(onPointerDown, (event) => event.preventDefault())}
        onClick={composeEventHandlers(onClick, () => {
          if (!disabled) context.selectValue(value);
        })}
      />
    </ItemContext.Provider>
  );
}

export interface SelectItemTextProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
}

/** The option's label, shown in the trigger once selected. */
function SelectItemText({ className, ...props }: SelectItemTextProps): ReactElement {
  return <span data-ts-item-text="" className={cx("ts-option-label", className)} {...props} />;
}

/** A muted second line under the label. */
function SelectItemDescription({ className, ...props }: SelectItemTextProps): ReactElement {
  return <span className={cx("ts-option-description", className)} {...props} />;
}

/** A check shown while the option is selected, or a lock while it is disabled. */
function SelectItemIndicator({
  className,
  children,
  ...props
}: SelectItemTextProps): ReactElement | null {
  const item = useContext(ItemContext);
  if (!item.selected && !item.disabled) return null;
  return (
    <span aria-hidden="true" className={cx("ts-option-indicator", className)} {...props}>
      {children ?? <Icon name={item.selected ? "check" : "lock"} />}
    </span>
  );
}

/** A leading slot for an icon, flag or avatar. */
function SelectItemIcon({ className, ...props }: SelectItemTextProps): ReactElement {
  return <span aria-hidden="true" className={cx("ts-option-icon", className)} {...props} />;
}

/** One option of the composed `Select`. */
export interface SelectOption {
  value: string;
  label: ReactNode;
  /** Text for the trigger and typeahead, needed when `label` is not a string. */
  textValue?: string;
  /** A muted line under the label, such as the reason a disabled option is unavailable. */
  description?: ReactNode;
  /** Small mono text after the label, such as a code. */
  code?: ReactNode;
  /** A leading icon, flag or avatar. */
  icon?: ReactNode;
  disabled?: boolean;
}

/** A labelled group of options. */
export interface SelectOptionGroup {
  label: ReactNode;
  options: SelectOption[];
}

function isGroup(entry: SelectOption | SelectOptionGroup): entry is SelectOptionGroup {
  return "options" in entry;
}

interface SelectComposedProps {
  /** Options, optionally in labelled groups. */
  options: (SelectOption | SelectOptionGroup)[];
  /** Muted text shown while nothing is selected. */
  placeholder?: ReactNode;
  /** A leading icon in the trigger. */
  icon?: ReactNode;
  /** How several values are shown in the trigger. */
  formatValues?: (labels: string[]) => ReactNode;
  /** Accessible name when there is no visible label. */
  "aria-label"?: string;
  className?: string;
  /** Class of the floating listbox. */
  contentClassName?: string;
}

export type SelectProps = SelectRootProps & SelectComposedProps;

function renderOption(option: SelectOption): ReactElement {
  return (
    <SelectItem
      key={option.value}
      value={option.value}
      disabled={option.disabled}
      textValue={option.textValue ?? (typeof option.label === "string" ? option.label : undefined)}
    >
      {option.icon === undefined ? null : <SelectItemIcon>{option.icon}</SelectItemIcon>}
      <span className="ts-option-text">
        <span className="ts-option-title">
          <SelectItemText>{option.label}</SelectItemText>
          {option.code === undefined ? null : <span className="ts-option-code">{option.code}</span>}
        </span>
        {option.description === undefined ? null : (
          <SelectItemDescription>{option.description}</SelectItemDescription>
        )}
      </span>
      <SelectItemIndicator />
    </SelectItem>
  );
}

function SelectComposed({
  options,
  placeholder,
  icon,
  formatValues,
  "aria-label": ariaLabel,
  className,
  contentClassName,
  ...rootProps
}: SelectProps): ReactElement {
  return (
    <SelectRoot {...rootProps}>
      <SelectTrigger aria-label={ariaLabel} className={className}>
        {icon === undefined ? null : (
          <span aria-hidden="true" className="ts-select-leading">
            {icon}
          </span>
        )}
        <SelectValue placeholder={placeholder} formatValues={formatValues} />
        <SelectIcon />
      </SelectTrigger>
      <SelectContent className={contentClassName}>
        {options.map((entry, index) =>
          isGroup(entry) ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: groups have no id and keep their order
            <SelectGroupWithSeparator key={index} first={index === 0} label={entry.label}>
              {entry.options.map(renderOption)}
            </SelectGroupWithSeparator>
          ) : (
            renderOption(entry)
          ),
        )}
      </SelectContent>
    </SelectRoot>
  );
}

function SelectGroupWithSeparator({
  first,
  label,
  children,
}: {
  first: boolean;
  label: ReactNode;
  children: ReactNode;
}): ReactElement {
  return (
    <>
      {first ? null : <SelectSeparator />}
      <SelectGroup>
        <SelectLabel>{label}</SelectLabel>
        {children}
      </SelectGroup>
    </>
  );
}

/**
 * Picks one value, or several, from a short known list: the APG select-only combobox with groups,
 * descriptions, icons, disabled options, typeahead, Home/End and PageUp/PageDown. Submits through
 * a hidden native `<select>` and works inside `Field`. Use `Combobox` for long or searchable lists.
 *
 * @example
 * <Field label="Warehouse">
 *   <Select
 *     name="warehouse"
 *     placeholder="Choose a warehouse"
 *     options={[{ label: "Poland", options: [{ value: "waw", label: "Warsaw" }] }]}
 *   />
 * </Field>
 */
export const Select: typeof SelectComposed & {
  Root: typeof SelectRoot;
  Trigger: typeof SelectTrigger;
  Value: typeof SelectValue;
  Icon: typeof SelectIcon;
  Content: typeof SelectContent;
  Group: typeof SelectGroup;
  Label: typeof SelectLabel;
  Separator: typeof SelectSeparator;
  Item: typeof SelectItem;
  ItemText: typeof SelectItemText;
  ItemDescription: typeof SelectItemDescription;
  ItemIndicator: typeof SelectItemIndicator;
  ItemIcon: typeof SelectItemIcon;
} = Object.assign(SelectComposed, {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Value: SelectValue,
  Icon: SelectIcon,
  Content: SelectContent,
  Group: SelectGroup,
  Label: SelectLabel,
  Separator: SelectSeparator,
  Item: SelectItem,
  ItemText: SelectItemText,
  ItemDescription: SelectItemDescription,
  ItemIndicator: SelectItemIndicator,
  ItemIcon: SelectItemIcon,
});
