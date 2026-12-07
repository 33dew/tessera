import {
  CollectionProvider,
  createCollection,
  DismissableLayer,
  FocusScope,
  Portal,
  Presence,
  RovingFocus,
  ScrollLock,
  useCollectionItem,
  useCollectionStore,
  useControllableState,
  useId,
  useTypeahead,
  VisuallyHidden,
} from "@tesseraui/core";
import { type ReactElement, type ReactNode, useCallback, useRef, useState } from "react";
import { Icon } from "../components/Icon.tsx";

function Demo({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}): ReactElement {
  const id = useId(undefined, "demo");
  return (
    <section className="pg-card pg-stack" aria-labelledby={id}>
      <div className="pg-stack-tight">
        <h2 id={id} className="pg-text-lg pg-strong pg-reset">
          {title}
        </h2>
        <p className="pg-muted pg-reset">{description}</p>
      </div>
      {children}
    </section>
  );
}

function DialogDemo(): ReactElement {
  const [open, setOpen] = useState(false);
  const titleId = useId(undefined, "dialog-title");
  const descriptionId = useId(undefined, "dialog-description");
  const state = open ? "open" : "closed";
  return (
    <Demo
      title="Modal dialog"
      description="Portal, Presence, FocusScope (trapped, looped), DismissableLayer and ScrollLock composed into a modal."
    >
      <div>
        <button
          type="button"
          className="pg-button pg-button-primary pg-control"
          onClick={() => setOpen(true)}
        >
          Open dialog
        </button>
      </div>
      <Portal>
        <Presence present={open}>
          <div className="pg-overlay" data-state={state}>
            <ScrollLock />
            <div className="pg-scrim" data-state={state} aria-hidden="true" />
            <FocusScope trapped loop asChild>
              <DismissableLayer
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                className="pg-dialog"
                data-state={state}
                disableOutsidePointerEvents
                onDismiss={() => setOpen(false)}
              >
                <h2 id={titleId} className="pg-text-lg pg-strong pg-reset">
                  Rename project
                </h2>
                <p id={descriptionId} className="pg-muted pg-reset">
                  The new name is visible to everyone in the workspace.
                </p>
                <label className="pg-field">
                  <span className="pg-label">Project name</span>
                  <input className="pg-input pg-control" defaultValue="Northwind billing" />
                </label>
                <div className="pg-form-actions">
                  <button
                    type="button"
                    className="pg-button pg-control"
                    onClick={() => setOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="pg-button pg-button-primary pg-control"
                    onClick={() => setOpen(false)}
                  >
                    Save
                  </button>
                </div>
                <button
                  type="button"
                  className="pg-icon-button pg-dialog-close"
                  onClick={() => setOpen(false)}
                >
                  <Icon name="x" />
                  <VisuallyHidden>Close</VisuallyHidden>
                </button>
              </DismissableLayer>
            </FocusScope>
          </div>
        </Presence>
      </Portal>
    </Demo>
  );
}

function LayersDemo(): ReactElement {
  const [outer, setOuter] = useState(false);
  const [inner, setInner] = useState(false);
  return (
    <Demo
      title="Nested layers"
      description="Escape closes only the top layer; clicking inside the nested panel (rendered in a portal) keeps the outer one open."
    >
      <div className="pg-relative">
        <button
          type="button"
          className="pg-button pg-control"
          aria-expanded={outer}
          onClick={() => setOuter((value) => !value)}
        >
          Filters
        </button>
        {outer && (
          <DismissableLayer
            className="pg-popover"
            aria-label="Filters"
            role="group"
            onDismiss={() => {
              setOuter(false);
              setInner(false);
            }}
          >
            <span className="pg-strong">Filters</span>
            <button
              type="button"
              className="pg-button pg-control"
              aria-expanded={inner}
              onClick={() => setInner(true)}
            >
              Status
            </button>
            {inner && (
              <Portal>
                <DismissableLayer
                  className="pg-popover pg-popover-floating"
                  role="group"
                  aria-label="Status filter"
                  onDismiss={() => setInner(false)}
                >
                  <label className="pg-check">
                    <input type="checkbox" defaultChecked />
                    Paid
                  </label>
                  <label className="pg-check">
                    <input type="checkbox" />
                    Overdue
                  </label>
                </DismissableLayer>
              </Portal>
            )}
          </DismissableLayer>
        )}
      </div>
    </Demo>
  );
}

function ToolbarDemo(): ReactElement {
  const items = [
    { id: "bold", label: "Bold", icon: "bold" },
    { id: "italic", label: "Italic", icon: "italic" },
    { id: "underline", label: "Underline", icon: "underline" },
  ] as const;
  const [pressed, setPressed] = useState<Record<string, boolean>>({ bold: true });
  return (
    <Demo
      title="Roving focus"
      description="A toolbar is one Tab stop; arrows, Home and End move between buttons and focus wraps around."
    >
      <RovingFocus.Root
        role="toolbar"
        aria-label="Text formatting"
        orientation="horizontal"
        loop
        className="pg-toolbar"
      >
        {items.map((item) => (
          <RovingFocus.Item key={item.id} asChild>
            <button
              type="button"
              className="pg-icon-button"
              aria-pressed={pressed[item.id] ?? false}
              onClick={() =>
                setPressed((current) => ({ ...current, [item.id]: !current[item.id] }))
              }
            >
              <Icon name={item.icon} />
              <VisuallyHidden>{item.label}</VisuallyHidden>
            </button>
          </RovingFocus.Item>
        ))}
      </RovingFocus.Root>
    </Demo>
  );
}

const Countries = createCollection<{ label: string }>("Countries");
const countries = [
  "Austria",
  "Belgium",
  "Croatia",
  "Czechia",
  "Denmark",
  "Estonia",
  "Finland",
  "France",
  "Germany",
  "Poland",
  "Portugal",
  "Spain",
];

function CountryOption({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  useCollectionItem(Countries, ref, { label });
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: options are focused through aria-activedescendant on the listbox
    // biome-ignore lint/a11y/useKeyWithClickEvents: the listbox handles the keyboard for its options
    <div
      ref={ref}
      id={`country-${label}`}
      role="option"
      aria-selected={selected}
      data-highlighted={selected ? "" : undefined}
      className="pg-option"
      onClick={onSelect}
    >
      {label}
    </div>
  );
}

function CountryListbox(): ReactElement {
  const store = useCollectionStore(Countries);
  const [value, setValue] = useControllableState<string>({ defaultValue: "Poland" });
  const labelId = useId(undefined, "listbox-label");
  const select = useCallback(
    (index: number) => {
      const item = store.getItems()[index];
      if (item === undefined) return;
      setValue(item.data.label);
      item.element.scrollIntoView({ block: "nearest" });
    },
    [store, setValue],
  );
  const getTexts = useCallback(() => store.getItems().map((item) => item.data.label), [store]);
  const getCurrentIndex = useCallback(() => getTexts().indexOf(value), [getTexts, value]);
  const typeahead = useTypeahead({ getTexts, getCurrentIndex, onMatch: select });
  return (
    <div className="pg-stack-sm">
      <span id={labelId} className="pg-label">
        Country
      </span>
      <div
        role="listbox"
        tabIndex={0}
        aria-labelledby={labelId}
        aria-activedescendant={`country-${value}`}
        className="pg-listbox"
        onKeyDown={(event) => {
          const index = getCurrentIndex();
          const last = store.getItems().length - 1;
          if (event.key === "ArrowDown") select(Math.min(index + 1, last));
          else if (event.key === "ArrowUp") select(Math.max(index - 1, 0));
          else if (event.key === "Home") select(0);
          else if (event.key === "End") select(last);
          else {
            typeahead(event);
            return;
          }
          event.preventDefault();
        }}
      >
        {countries.map((country) => (
          <CountryOption
            key={country}
            label={country}
            selected={country === value}
            onSelect={() => setValue(country)}
          />
        ))}
      </div>
      <output className="pg-text-xs pg-muted">Selected: {value}</output>
    </div>
  );
}

function CollectionDemo(): ReactElement {
  return (
    <Demo
      title="Collection and typeahead"
      description="Options register in a collection that knows their DOM order. Type to jump: “p” then “p” again cycles Poland → Portugal."
    >
      <CollectionProvider collection={Countries}>
        <CountryListbox />
      </CollectionProvider>
    </Demo>
  );
}

function DisclosureDemo(): ReactElement {
  const [controlledOpen, setControlledOpen] = useState(false);
  return (
    <Demo
      title="Controllable state"
      description="The same component used uncontrolled (defaultOpen) and controlled (open + onOpenChange)."
    >
      <div className="pg-grid-2">
        <Disclosure label="Uncontrolled" defaultOpen />
        <Disclosure label="Controlled" open={controlledOpen} onOpenChange={setControlledOpen} />
      </div>
      <output className="pg-text-xs pg-muted">Controlled open: {String(controlledOpen)}</output>
    </Demo>
  );
}

function Disclosure({
  label,
  open,
  defaultOpen = false,
  onOpenChange,
}: {
  label: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}): ReactElement {
  const [isOpen, setOpen] = useControllableState({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const contentId = useId(undefined, "disclosure");
  return (
    <div className="pg-stack-sm">
      <button
        type="button"
        className="pg-button pg-control"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <Icon name="chevron-down" className="pg-chevron" />
      </button>
      <div id={contentId} hidden={!isOpen} className="pg-muted">
        Content of the {label.toLowerCase()} disclosure.
      </div>
    </div>
  );
}

export function Primitives(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>Primitives</h1>
        <p className="pg-text-md pg-muted">
          Headless building blocks from <code className="pg-code">@tesseraui/core</code>, composed
          with playground-only styles.
        </p>
      </header>
      <div className="pg-grid-2 pg-align-start">
        <DialogDemo />
        <LayersDemo />
        <ToolbarDemo />
        <DisclosureDemo />
        <CollectionDemo />
      </div>
    </div>
  );
}
