import {
  Button,
  ButtonGroup,
  type ButtonVariant,
  Checkbox,
  CheckboxGroup,
  ColorPicker,
  ColorPickerPopover,
  Field,
  FileDrop,
  type FileStatus,
  IconButton,
  Menu,
  NumberField,
  PasswordField,
  PinInput,
  RadioCards,
  RadioGroup,
  SearchField,
  Slider,
  SplitButton,
  Switch,
  Textarea,
  TextField,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "../components/Icon.tsx";
import "./actions-forms.css";
import { CreateProject } from "./CreateProject.tsx";

const sections = [
  "Button",
  "Field anatomy",
  "Text inputs",
  "Selection controls",
  "Groups, RadioCards and Switch",
  "Slider and PinInput",
  "FileDrop and ColorPicker",
  "Example · Create project",
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

function Section({
  index,
  description,
  children,
}: {
  index: number;
  description: ReactNode;
  children: ReactNode;
}): ReactElement {
  const id = `af-section-${index}`;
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

const ico = (name: IconName) => <Icon name={name} stroke={2.25} />;

const buttonStates = [
  "Default",
  "Hover",
  "Focus-visible",
  "Pressed",
  "Disabled",
  "Loading",
] as const;

const buttonVariants: {
  variant: ButtonVariant;
  name: string;
  use: string;
  label: string;
  icon?: IconName;
}[] = [
  {
    variant: "primary",
    name: "Primary",
    use: "main action",
    label: "Create invoice",
    icon: "plus",
  },
  {
    variant: "secondary",
    name: "Secondary",
    use: "supporting action",
    label: "Export",
    icon: "download",
  },
  {
    variant: "outline",
    name: "Outline",
    use: "toolbars, filters",
    label: "Filter",
    icon: "filter",
  },
  { variant: "ghost", name: "Ghost", use: "low emphasis", label: "Discard", icon: "x" },
  { variant: "danger", name: "Danger", use: "destructive", label: "Delete order", icon: "trash" },
  { variant: "link", name: "Link", use: "inline navigation", label: "View invoice" },
];

const forced: Record<(typeof buttonStates)[number], string | undefined> = {
  Default: undefined,
  Hover: "pg-force-hover",
  "Focus-visible": "pg-force-focus",
  Pressed: "pg-force-active",
  Disabled: undefined,
  Loading: undefined,
};

function ButtonMatrix(): ReactElement {
  return (
    <div className="pg-card pg-flush">
      <table className="af-matrix">
        <caption className="af-visually-hidden">Button variants in every state</caption>
        <thead>
          <tr>
            <th scope="col">Variant</th>
            {buttonStates.map((state) => (
              <th key={state} scope="col">
                {state}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {buttonVariants.map((row) => (
            <tr key={row.variant}>
              <th scope="row">
                <span className="pg-stack-tight">
                  <span className="pg-strong">{row.name}</span>
                  <span className="af-cap">{row.use}</span>
                </span>
              </th>
              {buttonStates.map((state) => (
                <td key={state}>
                  <Button
                    variant={row.variant}
                    className={forced[state]}
                    disabled={state === "Disabled"}
                    loading={state === "Loading"}
                    startIcon={row.icon ? ico(row.icon) : undefined}
                    endIcon={row.variant === "link" ? <Icon name="arrow" size="14px" /> : undefined}
                    aria-label={`${row.label}, ${state.toLowerCase()}`}
                  >
                    {row.label}
                  </Button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="af-note-row">
        <span>Hover 120ms · pressed adds an inset shadow, never a size change</span>
        <span>
          Disabled uses <code>disabled</code>; loading keeps width, sets <code>aria-busy</code> and
          blocks repeat clicks
        </span>
        <span>Text on every fill ≥ 4.5:1</span>
      </div>
    </div>
  );
}

function ButtonSizes(): ReactElement {
  const [view, setView] = useState("list");
  return (
    <div className="af-two-one">
      <div className="pg-card pg-stack-md">
        <span className="af-card-title">Sizes · icons · icon-only</span>
        {(["sm", "md", "lg"] as const).map((size) => (
          <div key={size} className="af-size-row">
            <span className="af-cap">{size}</span>
            <div className="pg-inline-wrap af-gap-sm">
              <Button variant="primary" size={size} startIcon={ico("plus")}>
                New order
              </Button>
              <Button variant="outline" size={size} endIcon={ico("chevron-down")}>
                Sort: Newest
              </Button>
              <IconButton variant="outline" size={size} aria-label={`More actions (${size})`}>
                {ico("more")}
              </IconButton>
              <IconButton size={size} aria-label={`Refresh (${size})`} tooltip shortcut="R">
                {ico("refresh")}
              </IconButton>
              <IconButton variant="danger" size={size} aria-label={`Delete order (${size})`}>
                {ico("trash")}
              </IconButton>
            </div>
          </div>
        ))}
        <div className="af-size-row af-divided">
          <span className="af-cap">full width</span>
          <div className="pg-stack-sm">
            <Button variant="primary" size="lg" fullWidth>
              Continue to payment
            </Button>
            <Button variant="outline" size="lg" fullWidth startIcon={ico("lock")}>
              Sign in with SSO
            </Button>
          </div>
        </div>
        <span className="pg-text-xs pg-muted">
          Icon-only buttons are always square and always carry <code>aria-label</code>.
        </span>
      </div>
      <div className="pg-card pg-stack-md">
        <span className="af-card-title">ButtonGroup · attached, single select</span>
        <ButtonGroup aria-label="Date range" defaultValue="week" size="md">
          <ButtonGroup.Item value="day">Day</ButtonGroup.Item>
          <ButtonGroup.Item value="week">Week</ButtonGroup.Item>
          <ButtonGroup.Item value="month">Month</ButtonGroup.Item>
          <ButtonGroup.Item value="quarter" disabled>
            Quarter
          </ButtonGroup.Item>
        </ButtonGroup>
        <ButtonGroup aria-label="View" value={view} onValueChange={setView}>
          <ButtonGroup.Item value="list" aria-label="List view" startIcon={ico("list")} />
          <ButtonGroup.Item value="board" aria-label="Board view" startIcon={ico("board")} />
          <ButtonGroup.Item
            value="calendar"
            aria-label="Calendar view"
            startIcon={ico("calendar")}
          />
        </ButtonGroup>
        <span className="pg-text-xs pg-muted">
          Selected segment: fill-hover, semibold and a check, so it never relies on colour. Shared
          1px borders collapse.
        </span>
        <ButtonGroup aria-label="Bulk actions" attached={false}>
          <Button variant="outline" startIcon={ico("download")}>
            Export
          </Button>
          <Button variant="ghost">Archive</Button>
        </ButtonGroup>
        <SplitButton
          variant="primary"
          startIcon={ico("deploy")}
          menuLabel="More deploy options"
          menu={
            <>
              <Menu.Item>Deploy to staging</Menu.Item>
              <Menu.Item>Schedule deploy…</Menu.Item>
              <Menu.Separator />
              <Menu.Item>Roll back to v2.14.0</Menu.Item>
            </>
          }
        >
          Deploy
        </SplitButton>
        <span className="pg-text-xs pg-muted">
          SplitButton: the main action plus a menu button for related ones (Button + Menu).
        </span>
      </div>
    </div>
  );
}

const anatomy = [
  ["Label", "text-sm 500, always visible, linked with for/id. Never replaced by a placeholder."],
  [
    "Required marker",
    "Asterisk in danger-text, hidden from screen readers, which announce “required”.",
  ],
  ["Optional hint", "Muted “Optional” after the label, read with it."],
  ["Description", "text-xs muted, under the label, referenced by aria-describedby."],
  [
    "Control",
    "control-height, radius-md, border-control. Prefix and suffix slots sit inside the border.",
  ],
  [
    "Error message",
    "Icon plus text in danger-text, sets aria-invalid. Shown after blur or submit.",
  ],
  ["Counter", "Mono tabular, right aligned. Turns danger-text with an icon when over the limit."],
] as const;

function FieldAnatomy(): ReactElement {
  return (
    <div className="pg-card af-anatomy">
      <div className="pg-stack">
        <Field
          label="Billing email"
          required
          description="Invoices and payment receipts are sent here."
          error="Enter a full address, like name@company.com"
          maxLength={120}
        >
          <TextField type="email" defaultValue="finance@northwind" prefix={<Icon name="mail" />} />
        </Field>
        <Field label="Purchase order number" optional>
          <TextField placeholder="e.g. PO-2026-118" inputClassName="ts-input-mono" />
        </Field>
      </div>
      <ol className="af-anatomy-list">
        {anatomy.map(([name, spec], index) => (
          <li key={name}>
            <span className="af-marker" aria-hidden="true">
              {index + 1}
            </span>
            <span className="pg-strong">{name}</span>
            <span className="pg-muted">{spec}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const textStates: {
  state: string;
  value: string;
  className?: string;
  message: string;
  tone?: "success" | "danger";
  props?: Parameters<typeof TextField>[0];
}[] = [
  { state: "Default · empty", value: "", message: "As shown on invoices." },
  { state: "Hover", value: "", className: "pg-force-hover", message: "As shown on invoices." },
  {
    state: "Focus-visible",
    value: "Northw",
    className: "pg-force-focus",
    message: "As shown on invoices.",
  },
  {
    state: "Filled · valid",
    value: "Northwind Ltd.",
    message: "Name is available.",
    tone: "success",
    props: { suffix: <Icon name="check" stroke={2.5} className="af-success-icon" /> },
  },
  {
    state: "Disabled",
    value: "Northwind Ltd.",
    message: "Locked while the invoice is open.",
    props: { disabled: true },
  },
  {
    state: "Read-only",
    value: "Northwind Ltd.",
    message: "Synced from Salesforce.",
    props: { readOnly: true },
  },
  {
    state: "Invalid",
    value: "N",
    message: "Use at least 2 characters.",
    tone: "danger",
    props: { invalid: true },
  },
  {
    state: "Loading",
    value: "Northwind Ltd.",
    message: "Checking availability…",
    props: { loading: true },
  },
];

function TextInputs(): ReactElement {
  return (
    <>
      <div className="pg-card af-grid-4">
        {textStates.map((item) => (
          <div key={item.state} className="pg-stack-sm">
            <span className="af-cap af-upper">{item.state}</span>
            <Field
              label="Company name"
              disabled={item.props?.disabled}
              error={item.tone === "danger" ? item.message : undefined}
              description={item.tone === "danger" ? undefined : item.message}
              className={item.tone === "success" ? "af-field-success" : undefined}
            >
              <TextField
                defaultValue={item.value}
                placeholder="Northwind Ltd."
                className={item.className}
                {...item.props}
              />
            </Field>
          </div>
        ))}
      </div>
      <div className="pg-grid-3 pg-align-start">
        <div className="pg-card pg-stack">
          <span className="af-card-title">Prefix and suffix</span>
          <Field label="Invoice amount">
            <TextField
              startAddon="€"
              endAddon={<span className="pg-mono">EUR</span>}
              defaultValue="4,120.00"
              inputMode="decimal"
              inputClassName="af-num af-end"
            />
          </Field>
          <Field label="Parcel weight">
            <TextField
              defaultValue="12.5"
              suffix="kg"
              inputMode="decimal"
              inputClassName="af-num"
            />
          </Field>
          <Field label="Workspace address">
            <TextField
              startAddon={<span className="pg-mono">https://</span>}
              endAddon={<span className="pg-mono">.tessera.app</span>}
              defaultValue="northwind"
            />
          </Field>
          <Field
            label="Customer"
            description="Clear appears once there is a value; Esc also clears."
          >
            <TextField defaultValue="Northwind Traders" clearable clearLabel="Clear customer" />
          </Field>
        </div>
        <div className="pg-card pg-stack">
          <span className="af-card-title">PasswordField · SearchField</span>
          <Field label="Password · hidden">
            <PasswordField defaultValue="Tr4vel-Oak-91" />
          </Field>
          <Field label="Password · revealed" description={<PasswordStrength />}>
            <PasswordField
              defaultValue="Tr4vel-Oak-91"
              defaultVisible
              autoComplete="new-password"
            />
          </Field>
          <div className="pg-stack-sm">
            <span className="af-cap">SearchField · idle</span>
            <SearchField
              aria-label="Search orders"
              placeholder="Search orders, customers, invoices"
              shortcut="mod+k"
            />
          </div>
          <div className="pg-stack-sm">
            <span className="af-cap">SearchField · with query</span>
            <SearchField
              aria-label="Search invoices"
              defaultValue="INV-2026-04"
              suffix={<span className="af-num pg-text-xs">14 results</span>}
            />
          </div>
        </div>
        <div className="pg-card pg-stack">
          <span className="af-card-title">Textarea · NumberField</span>
          <Field
            label="Delivery notes"
            description="Grows to 8 lines, then scrolls."
            maxLength={280}
          >
            <Textarea
              minRows={3}
              defaultValue="Leave at the loading dock, gate B. Call Jonas on arrival; the reception closes at 16:00 on Fridays."
            />
          </Field>
          <Field label="Refund reason" maxLength={100} error="6 characters over the limit">
            <Textarea defaultValue="Customer received the wrong size twice and the replacement arrived after the event it was ordered for." />
          </Field>
          <Field
            label="Monthly budget"
            description="Formatted with the locale (pl-PL) on blur; raw 1250 while typing. ↑ ↓ step 50, Shift ×10."
          >
            <NumberField
              defaultValue={1250}
              min={0}
              max={50000}
              step={50}
              locale="pl-PL"
              formatOptions={{ style: "currency", currency: "PLN", useGrouping: "always" }}
              decrementLabel="Decrease by 50"
              incrementLabel="Increase by 50"
            />
          </Field>
          <Field label="Seats" description="At minimum (1) the decrease stepper disables.">
            <NumberField
              defaultValue={1}
              min={1}
              max={500}
              align="center"
              className="af-seats"
              decrementLabel="Decrease seats"
              incrementLabel="Increase seats"
            />
          </Field>
        </div>
      </div>
    </>
  );
}

function PasswordStrength(): ReactElement {
  return (
    <span className="pg-stack-sm">
      <span className="af-strength" aria-hidden="true">
        <span data-on="" />
        <span data-on="" />
        <span data-on="" />
        <span />
      </span>
      <span className="af-success-text pg-inline">
        <Icon name="check" size="14px" stroke={2.5} />
        Strong · 13 characters, mixed case, a number
      </span>
    </span>
  );
}

const selectionStates = [
  "Default",
  "Hover",
  "Focus",
  "Pressed",
  "Disabled",
  "Read-only",
  "Invalid",
  "Loading",
] as const;

type SelectionState = (typeof selectionStates)[number];

const selectionForce: Partial<Record<SelectionState, string>> = {
  Hover: "pg-force-hover",
  Focus: "pg-force-focus",
  Pressed: "pg-force-active",
};

const selectionRows = [
  { name: "Checkbox", kind: "checkbox", checked: false },
  { name: "Checkbox · checked", kind: "checkbox", checked: true },
  { name: "Checkbox · mixed", kind: "checkbox", checked: "indeterminate" },
  { name: "Radio", kind: "radio", checked: false },
  { name: "Radio · selected", kind: "radio", checked: true },
  { name: "Switch · off", kind: "switch", checked: false },
  { name: "Switch · on", kind: "switch", checked: true },
] as const;

function SelectionCell({
  row,
  state,
}: {
  row: (typeof selectionRows)[number];
  state: SelectionState;
}): ReactElement {
  const label = `${row.name}, ${state.toLowerCase()}`;
  const common = {
    className: selectionForce[state],
    disabled: state === "Disabled",
    readOnly: state === "Read-only",
    invalid: state === "Invalid",
  };
  if (row.kind === "switch") {
    if (state === "Invalid")
      return (
        <span className="af-na" aria-hidden="true">
          —
        </span>
      );
    return (
      <Switch
        {...common}
        defaultChecked={row.checked}
        loading={state === "Loading"}
        inputProps={{ "aria-label": label }}
      />
    );
  }
  if (state === "Loading")
    return (
      <span className="af-na" aria-hidden="true">
        —
      </span>
    );
  if (row.kind === "radio") {
    return (
      <RadioGroup
        aria-label={label}
        defaultValue={row.checked ? "on" : null}
        disabled={common.disabled}
        readOnly={common.readOnly}
        invalid={common.invalid}
      >
        <RadioGroup.Item
          value="on"
          className={common.className}
          inputProps={{ "aria-label": label }}
        />
      </RadioGroup>
    );
  }
  return <Checkbox {...common} defaultChecked={row.checked} inputProps={{ "aria-label": label }} />;
}

function SelectionMatrix(): ReactElement {
  return (
    <div className="pg-card pg-flush">
      <table className="af-matrix af-matrix-center">
        <caption className="af-visually-hidden">Checkbox, radio and switch in every state</caption>
        <thead>
          <tr>
            <th scope="col">Control</th>
            {selectionStates.map((state) => (
              <th key={state} scope="col">
                {state}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {selectionRows.map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              {selectionStates.map((state) => (
                <td key={state}>
                  <SelectionCell row={row} state={state} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="af-note-row">
        <span>Box follows --ts-check-size · radius-sm · mark on-accent</span>
        <span>Unchecked border uses border-control (3:1)</span>
        <span>Pressed scales to 0.92 in 120ms; reduced motion skips the scale</span>
        <span>Switch loading: thumb spinner, aria-busy, ignores input</span>
      </div>
    </div>
  );
}

function Groups(): ReactElement {
  const [events, setEvents] = useState<string[]>(["deploys", "builds"]);
  return (
    <>
      <div className="pg-grid-3 pg-align-start">
        <div className="pg-card pg-stack-md">
          <div className="pg-row-between">
            <span className="af-card-title">CheckboxGroup · select all</span>
            <span className="pg-text-xs pg-muted af-num">{events.length} of 4 selected</span>
          </div>
          <CheckboxGroup
            aria-label="Notify me about"
            name="events"
            value={events}
            onValueChange={setEvents}
          >
            <CheckboxGroup.SelectAll label="Notify me about all events" />
            <CheckboxGroup.Items>
              <Checkbox
                value="deploys"
                label="Deployments"
                description="Every production deploy and rollback"
              />
              <Checkbox
                value="builds"
                label="Failed builds"
                description="Only on branches you pushed to"
              />
              <Checkbox
                value="invoices"
                label="Invoices paid"
                description="Daily summary at 09:00"
              />
              <Checkbox
                value="members"
                label="New members"
                description="When someone joins the workspace"
              />
            </CheckboxGroup.Items>
          </CheckboxGroup>
        </div>
        <div className="pg-card pg-stack">
          <RadioGroup label="Billing cycle" name="cycle" defaultValue="annual">
            <RadioGroup.Item
              value="monthly"
              label="Monthly"
              description="Billed on the 1st of each month"
            />
            <RadioGroup.Item
              value="annual"
              label="Annually"
              description="Save 15% · billed every 6 December"
            />
            <RadioGroup.Item
              value="custom"
              label="Custom terms"
              description="Available on Enterprise only"
              disabled
            />
          </RadioGroup>
          <div className="af-divided">
            <RadioGroup
              label="Default currency"
              name="currency"
              orientation="horizontal"
              defaultValue="PLN"
            >
              <RadioGroup.Item value="EUR" label={<span className="pg-mono">EUR</span>} />
              <RadioGroup.Item value="PLN" label={<span className="pg-mono">PLN</span>} />
              <RadioGroup.Item value="USD" label={<span className="pg-mono">USD</span>} />
            </RadioGroup>
          </div>
        </div>
        <div className="pg-card af-switch-list">
          <Switch
            label="Two-factor authentication"
            description="Required for owners and admins"
            defaultChecked
          />
          <Switch label="Weekly digest" description="A summary of orders every Monday" />
          <Switch
            label="Auto-archive paid invoices"
            description="Managed by your organisation"
            defaultChecked
            disabled
          />
          <SavingSwitch />
          <span className="pg-text-xs pg-muted">
            Switches apply immediately. In a form that saves on submit, use a checkbox instead.
          </span>
        </div>
      </div>
      <div className="pg-card pg-stack-md">
        <div className="pg-row-between">
          <span className="af-card-title">RadioCards · plan</span>
          <span className="af-cap">default · selected · focus-visible · disabled</span>
        </div>
        <RadioCards aria-label="Plan" name="plan" defaultValue="team" columns={4}>
          <PlanCard value="starter" name="Starter" price="€0" per="/ month" tag="Current plan">
            Up to 3 members and 1 project. Community support.
          </PlanCard>
          <PlanCard
            value="team"
            name="Team"
            price="€12"
            per="/ seat / month"
            tag="Selected · 8 seats"
            accent
          >
            Unlimited projects, audit log, SSO with Google.
          </PlanCard>
          <PlanCard
            value="business"
            name="Business"
            price="€29"
            per="/ seat / month"
            tag="SAML SSO"
          >
            SAML SSO, approvals, 99.9% uptime SLA.
          </PlanCard>
          <PlanCard
            value="enterprise"
            name="Enterprise"
            price="Custom"
            tag="Requires annual billing"
            disabled
          >
            Dedicated region, custom contract terms.
          </PlanCard>
        </RadioCards>
      </div>
    </>
  );
}

function SavingSwitch(): ReactElement {
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  return (
    <Switch
      label="Sync to accounting"
      description={saving ? "Saving…" : "Applies after the server confirms"}
      checked={checked}
      loading={saving}
      onCheckedChange={(next) => {
        setSaving(true);
        window.setTimeout(() => {
          setChecked(next);
          setSaving(false);
        }, 900);
      }}
    />
  );
}

function PlanCard({
  value,
  name,
  price,
  per,
  tag,
  accent = false,
  disabled,
  children,
}: {
  value: string;
  name: string;
  price: string;
  per?: string;
  tag: string;
  accent?: boolean;
  disabled?: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <RadioCards.Item
      value={value}
      label={name}
      disabled={disabled}
      description={
        <>
          {children}
          <span className={accent ? "af-plan-tag af-accent" : "af-plan-tag"}>{tag}</span>
        </>
      }
    >
      <span className="af-plan-price">
        <span className="af-num">{price}</span>
        {per ? <span className="pg-text-xs pg-muted">{per}</span> : null}
      </span>
    </RadioCards.Item>
  );
}

const euro = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

function SliderAndPin(): ReactElement {
  const [discount, setDiscount] = useState([25]);
  const [range, setRange] = useState([40, 180]);
  const [alert, setAlert] = useState([80]);
  return (
    <div className="af-five-four">
      <div className="pg-card af-slider-card">
        <div className="pg-stack af-slider-stack">
          <div className="pg-stack-sm">
            <Field label="Volume discount">
              <div className="af-slider-value af-num">{discount[0]}%</div>
              <Slider
                className="af-slider-spaced"
                max={50}
                value={discount}
                onValueChange={setDiscount}
                getValueText={(value) => `${value}%`}
              />
            </Field>
            <span className="af-cap">single · focus-visible with tooltip</span>
          </div>
          <div className="pg-stack-sm">
            <Field label="Order value">
              <div className="af-slider-value af-num">
                {euro.format(range[0] ?? 0)} – {euro.format(range[1] ?? 0)}
              </div>
              <Slider
                max={200}
                step={5}
                largeStep={50}
                value={range}
                onValueChange={setRange}
                thumbLabels={["Minimum order value", "Maximum order value"]}
                getValueText={(value) => euro.format(value)}
                marks={[
                  { value: 0, label: "€ 0" },
                  { value: 50, label: "50" },
                  { value: 100, label: "100" },
                  { value: 150, label: "150" },
                  { value: 200, label: "200" },
                ]}
              />
            </Field>
            <span className="af-cap">range · marks every € 50 · Shift moves to the next mark</span>
          </div>
          <div className="pg-stack-sm">
            <Field label="Retention (days)" disabled>
              <div className="af-slider-value af-num">30</div>
              <Slider max={90} defaultValue={[30]} />
            </Field>
            <span className="af-cap">disabled · locked by plan</span>
          </div>
        </div>
        <div className="af-vertical">
          <Field label="Alert at" className="af-center">
            <Slider
              orientation="vertical"
              value={alert}
              onValueChange={setAlert}
              getValueText={(value) => `${value}%`}
              marks={[0, 25, 50, 75, 100].map((value) => ({ value, label: `${value}%` }))}
            />
            <span className="pg-strong af-num">{alert[0]}%</span>
          </Field>
          <span className="af-cap">vertical</span>
        </div>
      </div>
      <div className="pg-card pg-stack">
        <div className="pg-stack-sm">
          <span className="af-cap">4 cells · empty</span>
          <PinInput aria-label="Card PIN" length={4} mask={false} />
        </div>
        <div className="pg-stack-sm">
          <span className="af-cap">6 cells · partly filled</span>
          <Field description="Sent to +48 ••• ••• 214 · resend in 0:42">
            <PinInput aria-label="Verification code" length={6} groupSize={3} defaultValue="482" />
          </Field>
        </div>
        <div className="pg-stack-sm">
          <span className="af-cap">6 cells · complete</span>
          <PinInput
            aria-label="Verified code"
            length={6}
            groupSize={3}
            defaultValue="482913"
            className="af-pin-success"
            aria-describedby="af-pin-verified"
          />
          <span id="af-pin-verified" className="af-success-text pg-inline">
            <Icon name="check" size="14px" stroke={2.5} />
            Verified
          </span>
        </div>
        <div className="pg-stack-sm">
          <span className="af-cap">6 cells · error</span>
          <Field error="Code expired. Request a new one.">
            <PinInput aria-label="Expired code" length={6} groupSize={3} defaultValue="123456" />
          </Field>
        </div>
        <div className="pg-stack-sm">
          <span className="af-cap">6 cells · disabled</span>
          <Field description="Too many attempts. Try again in 5 minutes." disabled>
            <PinInput
              aria-label="Locked code"
              length={6}
              groupSize={3}
              defaultValue="000000"
              mask
            />
          </Field>
        </div>
      </div>
    </div>
  );
}

interface UploadItem {
  id: number;
  name: string;
  size: number;
  status: FileStatus;
  progress: number;
  error?: string;
}

const initialUploads: UploadItem[] = [
  { id: 1, name: "invoice-oct-2026.pdf", size: 1_200_000, status: "uploading", progress: 64 },
  { id: 2, name: "receipts-q3.zip", size: 18_400_000, status: "done", progress: 100 },
  {
    id: 3,
    name: "scan-0042.heic",
    size: 2_500_000,
    status: "error",
    progress: 0,
    error: "HEIC isn’t supported. Use PDF, PNG or CSV.",
  },
  { id: 4, name: "customers-export.csv", size: 0, status: "queued", progress: 0 },
];

function useFakeUploads() {
  const [items, setItems] = useState(initialUploads);
  const nextId = useRef(10);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setItems((current) =>
        current.map((item) => {
          if (item.status !== "uploading") return item;
          const progress = Math.min(100, item.progress + 4);
          return progress === 100 ? { ...item, progress, status: "done" } : { ...item, progress };
        }),
      );
    }, 400);
    return () => window.clearInterval(timer);
  }, []);
  return {
    items,
    add: (files: File[], rejected: { file: File; errors: string[] }[]) =>
      setItems((current) => [
        ...current,
        ...files.map((file) => ({
          id: nextId.current++,
          name: file.name,
          size: file.size,
          status: "uploading" as const,
          progress: 0,
        })),
        ...rejected.map(({ file, errors }) => ({
          id: nextId.current++,
          name: file.name,
          size: file.size,
          status: "error" as const,
          progress: 0,
          error: errors.includes("file-too-large")
            ? "Larger than 25 MB."
            : "This type isn’t supported. Use PDF, PNG or CSV.",
        })),
      ]),
    remove: (id: number) => setItems((current) => current.filter((item) => item.id !== id)),
    retry: (id: number) =>
      setItems((current) =>
        current.map((item) =>
          item.id === id ? { ...item, status: "uploading", progress: 0, error: undefined } : item,
        ),
      ),
  };
}

function Files(): ReactElement {
  const uploads = useFakeUploads();
  const done = uploads.items.filter((item) => item.status === "done").length;
  const failed = uploads.items.filter((item) => item.status === "error").length;
  const total = uploads.items.reduce((sum, item) => sum + item.size, 0);
  return (
    <div className="pg-card pg-stack-md">
      <div className="pg-grid-2">
        <div className="pg-stack-sm">
          <span className="af-cap">empty</span>
          <FileDrop
            label="Drop invoices here"
            hint="PDF, PNG or CSV · up to 25 MB each"
            accept=".pdf,.png,.csv"
            maxSize={25_000_000}
            onFilesAdded={uploads.add}
          />
        </div>
        <div className="pg-stack-sm">
          <span className="af-cap">dragging over</span>
          <div className="ts-file-drop-zone" data-dragging="" aria-hidden="true">
            <span className="ts-file-drop-icon">
              <Icon name="upload" size="var(--ts-icon-lg)" />
            </span>
            <span className="ts-file-drop-title">Release to upload 3 files</span>
            <span className="ts-file-drop-hint">2 PDF · 1 CSV · 4.8 MB</span>
          </div>
        </div>
      </div>
      <FileDrop.List
        title={`Uploading ${uploads.items.length} files`}
        summary={`${done} done · ${failed} failed · ${(total / 1_000_000).toFixed(1)} MB`}
      >
        {uploads.items.map((item) => (
          <FileDrop.Item
            key={item.id}
            name={item.name}
            size={item.size || undefined}
            status={item.status}
            progress={item.progress}
            error={item.error}
            locale="en-GB"
            onCancel={() => uploads.remove(item.id)}
            onRemove={() => uploads.remove(item.id)}
            onRetry={item.status === "error" ? () => uploads.retry(item.id) : undefined}
          />
        ))}
      </FileDrop.List>
    </div>
  );
}

const colorParts = [
  [
    "Saturation area",
    "2D slider. Arrows move 1%, Shift+arrows 10%. Handle ring stays visible on any colour.",
  ],
  ["Hue strip", "Slider 0–360°, 12px tall, 16px handle. The only rainbow in Tessera."],
  ["Eyedropper", "Uses the EyeDropper API where supported, hidden elsewhere."],
  ["Hex input", "Mono, accepts 3 or 6 digits with or without #, validates on blur."],
  [
    "Swatches",
    "The data-1…8 palette by default; selected gets a 2px text-colour ring and aria-pressed.",
  ],
] as const;

function Colors(): ReactElement {
  const [color, setColor] = useState("#2F7FD8");
  return (
    <div className="pg-card af-color">
      <div className="pg-stack-md">
        <span className="pg-inline pg-mono pg-text-xs">
          <span className="af-color-chip" style={{ background: color }} aria-hidden="true" />
          {color}
        </span>
        <div className="af-color-panel">
          <ColorPicker
            aria-label="Label colour"
            value={color}
            onValueChange={setColor}
            name="labelColor"
          />
        </div>
        <Field
          label="Project colour"
          description="Swatch and hex on the trigger, picker in a popover."
        >
          <ColorPickerPopover value={color} onValueChange={setColor} />
        </Field>
      </div>
      <ul className="af-parts">
        {colorParts.map(([name, spec]) => (
          <li key={name}>
            <span className="pg-strong">{name}</span>
            <span className="pg-text-xs pg-muted">{spec}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ActionsForms(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>Actions and forms</h1>
        <p className="pg-text-md pg-muted">
          Buttons, text inputs, selection controls, sliders, PIN entry, file upload and colour
          picking. Every control is shown in every state it can be in, side by side, built only from
          Foundations tokens.
        </p>
        <ol className="pg-toc">
          {sections.map((label, i) => (
            <li key={label}>
              <a
                className="pg-toc-link"
                href={`#af-section-${i + 1}`}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(`af-section-${i + 1}`)?.scrollIntoView();
                }}
              >
                <span className="pg-mono pg-num pg-muted">{pad(i + 1)}</span>
                {label}
              </a>
            </li>
          ))}
        </ol>
      </header>
      <Section
        index={1}
        description="Six variants for one job each. Use one primary per view; danger only for destructive actions; link for navigation inside text-heavy areas."
      >
        <ButtonMatrix />
        <ButtonSizes />
      </Section>
      <Section
        index={2}
        description="Every input sits inside Field, which wires label, description, error and counter to the control with ids and aria attributes."
      >
        <FieldAnatomy />
      </Section>
      <Section
        index={3}
        description="TextField states first, then the specialised fields built on it. All inputs follow the density tokens."
      >
        <TextInputs />
      </Section>
      <Section
        index={4}
        description="Checkbox, radio and switch in every state. Read-only uses a dashed border and a lock; invalid adds an error icon; mixed shows a dash."
      >
        <SelectionMatrix />
      </Section>
      <Section
        index={5}
        description="Selection controls composed into real settings. Groups are labelled, so the question is read with every option."
      >
        <Groups />
      </Section>
      <Section
        index={6}
        description="Slider: track 4px, thumb 16px with a 24px hit area, value tooltip while dragging or focused. PinInput: one field per character, pasting fills all cells, Backspace moves back."
      >
        <SliderAndPin />
      </Section>
      <Section
        index={7}
        description="A drop zone with a real file input behind it and a list that reports each file's progress, then a colour picker in which every part works with the keyboard."
      >
        <Files />
        <Colors />
      </Section>
      <Section
        index={8}
        description="The fields above in one real form. Submit it empty to see inline validation, the error summary and the sticky footer."
      >
        <CreateProject />
      </Section>
      <footer className="pg-footer">
        <span>Tessera · Actions and forms</span>
        <span className="pg-mono">
          @tesseraui/react · Button · Field · TextField · Checkbox · Radio · Switch · Slider ·
          PinInput · FileDrop · ColorPicker
        </span>
      </footer>
    </div>
  );
}
