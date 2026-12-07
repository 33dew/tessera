import { Button, Combobox, Field, Kbd, Select } from "@tesseraui/react";
import { type ReactElement, type ReactNode, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import {
  customers,
  flaggedWarehouses,
  labels,
  manyCustomers,
  searchCustomers,
  warehouseGroups,
} from "./select-data.ts";
import "./navigation.css";

const sections = ["Select", "Combobox"] as const;
const pad = (n: number) => String(n).padStart(2, "0");
const numberFormat = new Intl.NumberFormat("en-US");

function Section({
  index,
  description,
  children,
}: {
  index: number;
  description: ReactNode;
  children: ReactNode;
}): ReactElement {
  const id = `sl-section-${index}`;
  return (
    <section className="pg-section" aria-labelledby={id}>
      <div className="pg-section-head">
        <h2 id={id}>
          <span className="pg-section-index">{pad(index)}</span>
          {sections[index - 1]}
        </h2>
        <p>{description}</p>
      </div>
      {children}
    </section>
  );
}

function Cap({ children }: { children: ReactNode }): ReactElement {
  return <span className="nv-cap">{children}</span>;
}

const warehouseIcon = <Icon name="warehouse" />;

function SelectStates(): ReactElement {
  return (
    <div className="pg-card nv-states">
      <div className="pg-stack-sm">
        <Cap>default · empty</Cap>
        <Field label="Warehouse" description="Stock is reserved here.">
          <Select name="w-empty" placeholder="Choose a warehouse" options={warehouseGroups} />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>filled · icon</Cap>
        <Field label="Warehouse" description="Stock is reserved here.">
          <Select
            name="w-filled"
            icon={warehouseIcon}
            defaultValue="ber"
            options={warehouseGroups}
          />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>disabled</Cap>
        <Field label="Warehouse" description="Shipped orders can’t change warehouse." disabled>
          <Select icon={warehouseIcon} defaultValue="ber" options={warehouseGroups} />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>read-only</Cap>
        <Field label="Warehouse" description="Set by the fulfilment rule." readOnly>
          <Select
            name="w-readonly"
            icon={warehouseIcon}
            defaultValue="ber"
            options={warehouseGroups}
          />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>invalid</Cap>
        <Field label="Warehouse" required error="Choose where the order ships from.">
          <Select placeholder="Choose a warehouse" options={warehouseGroups} />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>loading</Cap>
        <Field label="Warehouse" description="Options arrive from the API.">
          <Select loading placeholder="Loading warehouses…" options={[]} />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>multiple</Cap>
        <Field label="Warehouses" description="Orders split across these.">
          <Select
            multiple
            name="w-multiple"
            placeholder="Choose warehouses"
            defaultValue={["waw", "ham"]}
            formatValues={(values) =>
              values.length > 2 ? `${values.length} warehouses` : values.join(", ")
            }
            options={warehouseGroups}
          />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>parts · custom option</Cap>
        <Select.Root defaultValue="normal">
          <Select.Trigger aria-label="Priority">
            <Select.Value />
            <Select.Icon />
          </Select.Trigger>
          <Select.Content>
            {["low", "normal", "high", "urgent"].map((priority) => (
              <Select.Item key={priority} value={priority}>
                <Select.ItemIcon>
                  <span className="nv-dot" data-priority={priority} />
                </Select.ItemIcon>
                <Select.ItemText>
                  {priority.charAt(0).toUpperCase() + priority.slice(1)}
                </Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </div>
    </div>
  );
}

const keys = [
  { k: "↑ ↓", d: "move" },
  { k: "Home End", d: "first / last" },
  { k: "PgUp PgDn", d: "jump 10" },
  { k: "↵", d: "select" },
  { k: "Esc", d: "close" },
  { k: "A–Z", d: "typeahead" },
  { k: "Tab", d: "select and leave" },
];

function SelectAnatomy(): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <div className="pg-split">
      <div className="pg-card nv-sunken pg-stack-sm">
        <Field label="Ship from warehouse">
          <Select
            name="ship-from"
            open={open}
            onOpenChange={setOpen}
            icon={warehouseIcon}
            defaultValue="ber"
            options={flaggedWarehouses}
            contentClassName="nv-flag-list"
          />
        </Field>
        <Button variant="outline" size="sm" className="nv-self-start" onClick={() => setOpen(true)}>
          Open the listbox
        </Button>
      </div>
      <div className="pg-card pg-stack-md">
        <strong className="pg-text-sm">Keyboard</strong>
        <div className="nv-keys">
          {keys.map((key) => (
            <span key={key.k} className="pg-inline">
              <Kbd>{key.k}</Kbd>
              <span className="pg-muted pg-text-xs">{key.d}</span>
            </span>
          ))}
        </div>
        <p className="pg-muted pg-text-sm">
          Focus stays on the trigger; the highlighted option is announced through
          aria-activedescendant. Disabled options are skipped by the arrows but still announced. The
          value is submitted through a hidden native select.
        </p>
      </div>
    </div>
  );
}

function ComboboxDemos(): ReactElement {
  return (
    <>
      <div className="nv-combos">
        <div className="pg-card nv-sunken pg-stack-sm">
          <Cap>filtering · match highlighted</Cap>
          <Field label="Customer">
            <Combobox
              name="customer"
              icon={<Icon name="search" />}
              placeholder="Search customers"
              options={customers}
              status={({ count, total, query }) =>
                query === "" ? `${total} customers` : `${count} of ${total} customers`
              }
            />
          </Field>
        </div>
        <div className="pg-card nv-sunken pg-stack-sm">
          <Cap>multiple · tags · +N overflow · create</Cap>
          <Field label="Labels">
            <Combobox
              multiple
              creatable
              name="labels"
              placeholder="Add labels"
              defaultValue={["billing", "urgent", "eu-vat", "refund", "q4", "priority-b"]}
              options={labels}
              labels={{
                create: (query) => (
                  <>
                    Create label <strong>“{query}”</strong>
                  </>
                ),
              }}
            />
          </Field>
        </div>
        <div className="pg-stack">
          <div className="pg-card nv-sunken pg-stack-sm">
            <Cap>async loading · 600ms API · aborts stale requests</Cap>
            <Field label="Customer (remote)">
              <Combobox
                icon={<Icon name="search" />}
                placeholder="Type to search 12,480 customers"
                loadOptions={(query, { signal }) => searchCustomers(query, signal)}
                labels={{ loading: "Searching 12,480 customers…" }}
              />
            </Field>
          </div>
          <div className="pg-card nv-sunken pg-stack-sm">
            <Cap>empty state</Cap>
            <Field label="Customer (empty state)">
              <Combobox
                icon={<Icon name="search" />}
                defaultInputValue="Nordwnd"
                options={customers}
                emptyContent={(query) => (
                  <>
                    <span className="ts-listbox-empty-title">No results for “{query}”</span>
                    <span>Check the spelling, or search by VAT ID or customer number.</span>
                    <Button
                      variant="outline"
                      size="sm"
                      startIcon={<Icon name="plus" />}
                      onPointerDown={(event) => event.preventDefault()}
                    >
                      New customer “{query}”
                    </Button>
                  </>
                )}
              />
            </Field>
          </div>
        </div>
      </div>
      <div className="pg-split">
        <div className="pg-card nv-sunken pg-stack-sm">
          <Cap>virtualised long list · {numberFormat.format(manyCustomers.length)} options</Cap>
          <Field label="Bill to">
            <Combobox
              name="bill-to"
              icon={<Icon name="search" />}
              placeholder={`Search ${numberFormat.format(manyCustomers.length)} customers`}
              options={manyCustomers}
              defaultValue="c-1206"
              status={({ count, total }) =>
                `${numberFormat.format(count)} of ${numberFormat.format(total)} customers`
              }
            />
          </Field>
          <span className="pg-muted pg-text-xs">
            Only the visible rows plus 5 of overscan are rendered; aria-posinset and aria-setsize
            give the true position.
          </span>
        </div>
        <div className="pg-card pg-stack-md">
          <strong className="pg-text-sm">Combobox rules</strong>
          <ul className="nv-rules">
            <li>Filtering ignores case and accents: “lodz” finds “Łódź”.</li>
            <li>Backspace on an empty input removes the last tag.</li>
            <li>
              “Create …” appears only without an exact match; ↵ creates and keeps the list open.
            </li>
            <li>
              Async: 200ms debounce, spinner, aria-busy; late responses for old queries are dropped.
            </li>
            <li>Escape closes the list, a second Escape clears the input.</li>
          </ul>
        </div>
      </div>
    </>
  );
}

export function SelectPage(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>Select</h1>
        <p className="pg-text-md pg-muted">
          Select picks from a short known list; Combobox filters long or remote lists, takes several
          values as tags and creates new ones. Both follow the WAI-ARIA combobox pattern and submit
          with a native form.
        </p>
      </header>
      <Section
        index={1}
        description="One value from a short, known list (up to ~15 options). Longer or searchable lists use Combobox."
      >
        <SelectStates />
        <SelectAnatomy />
      </Section>
      <Section
        index={2}
        description="A text input that filters a listbox. Shares trigger states with Select; adds filtering, multiple values, creation, async loading and virtualisation."
      >
        <ComboboxDemos />
      </Section>
    </div>
  );
}
