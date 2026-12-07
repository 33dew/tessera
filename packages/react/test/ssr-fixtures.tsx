import type { ReactElement } from "react";
import {
  Accordion,
  ActionCard,
  AlertDialog,
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Calendar,
  Card,
  Checkbox,
  CheckboxGroup,
  Chip,
  ChipGroup,
  Code,
  ColorPicker,
  ColorPickerPopover,
  Combobox,
  CommandPalette,
  ContextMenu,
  CopyButton,
  DataGrid,
  type DataGridColumn,
  DateField,
  DatePicker,
  DateRangePicker,
  DateTimePicker,
  DescriptionList,
  Drawer,
  EmptyState,
  Field,
  FileDrop,
  FilterChip,
  Heading,
  HoverCard,
  IconButton,
  Kbd,
  Link,
  Menu,
  Meter,
  Modal,
  NumberField,
  Pagination,
  PasswordField,
  PinInput,
  Popover,
  Portal,
  Progress,
  ProgressCircle,
  RadioCards,
  RadioGroup,
  RangeCalendar,
  SearchField,
  Select,
  Separator,
  Sidebar,
  Skeleton,
  SkeletonGroup,
  Slider,
  Slot,
  Sparkline,
  Spinner,
  SplitButton,
  Stat,
  Stepper,
  Switch,
  Table,
  type TableColumn,
  Tabs,
  Text,
  Textarea,
  TextField,
  TimeField,
  Timeline,
  ToastProvider,
  Tooltip,
  Topbar,
  TreeView,
  VisuallyHidden,
} from "../src/index.ts";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
}

const invoices: Invoice[] = [
  { id: "INV-1", customer: "Northwind", amount: 120 },
  { id: "INV-2", customer: "Contoso", amount: 480.5 },
  { id: "INV-3", customer: "Fabrikam", amount: 99 },
];

const tableColumns: TableColumn<Invoice>[] = [
  { id: "id", header: "Invoice", accessor: (row) => row.id },
  { id: "amount", header: "Amount", accessor: (row) => row.amount, align: "end" },
];

const gridColumns: DataGridColumn<Invoice>[] = [
  { id: "id", header: "Invoice", accessor: (row) => row.id, rowHeader: true },
  { id: "customer", header: "Customer", accessor: (row) => row.customer, type: "enum" },
  { id: "amount", header: "Amount", accessor: (row) => row.amount, type: "number" },
];

const date = { year: 2026, month: 12, day: 7 };

/** One element per public component, in the states that render differently on the server. */
export const ssrFixtures: Record<string, () => ReactElement> = {
  Button: () => (
    <>
      <Button variant="primary">Save</Button>
      <Button loading>Saving</Button>
      <Button asChild>
        <a href="/x">Open the report</a>
      </Button>
    </>
  ),
  IconButton: () => (
    <Tooltip.Provider>
      <IconButton aria-label="Refresh" tooltip shortcut="R">
        R
      </IconButton>
    </Tooltip.Provider>
  ),
  ButtonGroup: () => (
    <ButtonGroup aria-label="Range" defaultValue="week">
      <ButtonGroup.Item value="day">Day</ButtonGroup.Item>
      <ButtonGroup.Item value="week">Week</ButtonGroup.Item>
    </ButtonGroup>
  ),
  SplitButton: () => (
    <SplitButton menuLabel="More" menu={<Menu.Item>Staging</Menu.Item>}>
      Deploy
    </SplitButton>
  ),
  Spinner: () => <Spinner label="Loading" />,
  Kbd: () => <Kbd>⌘K</Kbd>,
  Typography: () => (
    <>
      <Heading level={2}>Title</Heading>
      <Text tone="muted">Body</Text>
      <Link href="/docs">Docs</Link>
      <Code>pnpm add</Code>
      <Separator />
      <VisuallyHidden>Hidden</VisuallyHidden>
    </>
  ),
  Slot: () => (
    <Slot className="slotted">
      <span>Slot child</span>
    </Slot>
  ),
  Portal: () => (
    <Portal>
      <span>Portalled</span>
    </Portal>
  ),
  Field: () => (
    <Field label="E-mail" description="Work address" error="Required" required>
      <TextField type="email" />
    </Field>
  ),
  TextField: () => (
    <>
      <Field label="Amount">
        <TextField startAddon="€" defaultValue="10" clearable clearLabel="Clear" />
      </Field>
      <PasswordField aria-label="Password" defaultValue="secret" />
      <SearchField aria-label="Search" defaultValue="north" clearLabel="Clear" />
      <Field label="Notes" maxLength={60} counter>
        <Textarea defaultValue="Ramp B" />
      </Field>
    </>
  ),
  NumberField: () => (
    <Field label="Budget">
      <NumberField defaultValue={1200} min={0} locale="pl-PL" />
    </Field>
  ),
  Choice: () => (
    <>
      <Checkbox label="Accept" defaultChecked="indeterminate" />
      <CheckboxGroup label="Notify" defaultValue={["a"]}>
        <CheckboxGroup.SelectAll label="All" />
        <CheckboxGroup.Items>
          <Checkbox value="a" label="A" />
          <Checkbox value="b" label="B" />
        </CheckboxGroup.Items>
      </CheckboxGroup>
      <RadioGroup label="Cycle" defaultValue="m">
        <RadioGroup.Item value="m" label="Monthly" />
        <RadioGroup.Item value="y" label="Yearly" />
      </RadioGroup>
      <RadioCards label="Plan" defaultValue="team" columns={2}>
        <RadioCards.Item value="team" label="Team" />
        <RadioCards.Item value="pro" label="Pro" />
      </RadioCards>
      <Switch label="2FA" defaultChecked />
    </>
  ),
  Slider: () => (
    <Field label="Range">
      <Slider defaultValue={[20, 80]} thumbLabels={["Min", "Max"]} />
    </Field>
  ),
  PinInput: () => (
    <Field label="Code">
      <PinInput length={6} groupSize={3} />
    </Field>
  ),
  FileDrop: () => (
    <FileDrop label="Drop files" browseLabel="browse" accept=".pdf">
      <FileDrop.List title="Files">
        <FileDrop.Item name="a.pdf" size={2048} status="uploading" progress={40} />
      </FileDrop.List>
    </FileDrop>
  ),
  ColorPicker: () => (
    <>
      <ColorPicker aria-label="Colour" defaultValue="#5B43D6" />
      <Field label="Project colour">
        <ColorPickerPopover defaultValue="#0E7C66" />
      </Field>
    </>
  ),
  Select: () => (
    <>
      <Field label="Warehouse">
        <Select
          name="warehouse"
          defaultValue="waw"
          options={[
            { value: "waw", label: "Warsaw" },
            { value: "ber", label: "Berlin" },
          ]}
        />
      </Field>
      <Field label="Channels">
        <Select
          multiple
          defaultOpen
          defaultValue={["email"]}
          options={[
            { value: "email", label: "E-mail" },
            { value: "sms", label: "SMS" },
          ]}
        />
      </Field>
    </>
  ),
  Combobox: () => (
    <Field label="Customer">
      <Combobox
        multiple
        defaultValue={["a"]}
        options={[
          { value: "a", label: "Northwind" },
          { value: "b", label: "Contoso" },
        ]}
      />
    </Field>
  ),
  Overlays: () => (
    <>
      <Popover.Root defaultOpen>
        <Popover.Trigger>Share</Popover.Trigger>
        <Popover.Content>
          <Popover.Title>Share</Popover.Title>
          <Popover.Arrow />
        </Popover.Content>
      </Popover.Root>
      <Tooltip.Provider>
        <Tooltip content="Copy" defaultOpen>
          <Button>Copy</Button>
        </Tooltip>
      </Tooltip.Provider>
      <HoverCard.Root defaultOpen>
        <HoverCard.Trigger href="/u">Ola</HoverCard.Trigger>
        <HoverCard.Content>Finance lead</HoverCard.Content>
      </HoverCard.Root>
      <Menu.Root defaultOpen>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Item>Edit</Menu.Item>
          <Menu.CheckboxItem defaultChecked>Archived</Menu.CheckboxItem>
          <Menu.Sub>
            <Menu.SubTrigger>Move</Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item>Warsaw</Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu.Root>
      <ContextMenu.Root>
        <ContextMenu.Trigger>Row</ContextMenu.Trigger>
        <ContextMenu.Content aria-label="Row">
          <ContextMenu.Item>Open</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>
    </>
  ),
  Dialogs: () => (
    <>
      <Modal title="Invite" defaultOpen trigger={<Button>Invite</Button>}>
        Body
      </Modal>
      <AlertDialog
        title="Delete?"
        description="Cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        trigger={<Button>Delete</Button>}
      />
      <Drawer title="Order" closeLabel="Close" trigger={<Button>Open</Button>}>
        Order details
      </Drawer>
    </>
  ),
  Toast: () => (
    <ToastProvider label="Notifications">
      <span>App</span>
    </ToastProvider>
  ),
  CommandPalette: () => (
    <CommandPalette
      defaultOpen
      items={[
        { id: "new", label: "New invoice", group: "Actions", shortcut: "mod+i" },
        { id: "go", label: "Go to orders", group: "Navigation" },
      ]}
    />
  ),
  Navigation: () => (
    <>
      <Tabs
        aria-label="Customer"
        items={[
          { value: "a", label: "Overview", content: <p>Overview</p> },
          { value: "b", label: "Orders", count: 3, content: <p>Orders</p> },
        ]}
      />
      <Accordion
        collapsible
        defaultValue="a"
        items={[
          { value: "a", title: "Shipping", content: "Free over 500" },
          { value: "b", title: "Tax", content: "OSS" },
        ]}
      />
      <Breadcrumbs
        aria-label="Breadcrumbs"
        items={[
          { label: "Home", href: "/" },
          { label: "Reports", href: "/r" },
          { label: "2026", href: "/r/2026" },
          { label: "Exports", href: "/e" },
          { label: "orders.csv" },
        ]}
      />
      <Pagination total={1284} defaultPage={7} />
      <Stepper
        aria-label="Setup"
        value={1}
        steps={[{ label: "Account" }, { label: "Billing" }, { label: "Done" }]}
      />
    </>
  ),
  Sidebar: () => (
    <Sidebar.Provider>
      <Sidebar.Root aria-label="Main">
        <Sidebar.Content>
          <Sidebar.Section label="Workspace">
            <Sidebar.Item href="/" active>
              Dashboard
            </Sidebar.Item>
            <Sidebar.Submenu label="Orders" defaultOpen>
              <Sidebar.Item href="/orders" badge="12">
                All
              </Sidebar.Item>
            </Sidebar.Submenu>
          </Sidebar.Section>
        </Sidebar.Content>
      </Sidebar.Root>
      <Sidebar.Inset>
        <Topbar>
          <Sidebar.Trigger />
          <Topbar.Spacer />
        </Topbar>
      </Sidebar.Inset>
    </Sidebar.Provider>
  ),
  Dates: () => (
    <>
      <Calendar defaultValue={date} locale="en-GB" showWeekNumbers />
      <RangeCalendar defaultValue={{ start: date, end: { ...date, day: 14 } }} months={2} />
      <Field label="Born">
        <DateField defaultValue={date} locale="pl-PL" />
      </Field>
      <Field label="Pickup">
        <TimeField defaultValue={{ hour: 14, minute: 30 }} locale="en-US" />
      </Field>
      <Field label="Delivery">
        <DatePicker defaultValue={date} />
      </Field>
      <Field label="Period">
        <DateRangePicker defaultValue={{ start: date, end: { ...date, day: 14 } }} />
      </Field>
      <Field label="Pickup at">
        <DateTimePicker defaultValue={{ ...date, hour: 9, minute: 0 }} />
      </Field>
    </>
  ),
  DataDisplay: () => (
    <>
      <Card.Root elevation={1}>
        <Card.Header>
          <Card.Title>Invoices</Card.Title>
          <Card.Description>Open</Card.Description>
        </Card.Header>
        <Card.Body>42</Card.Body>
        <Card.Footer>Updated</Card.Footer>
      </Card.Root>
      <ActionCard href="/i" title="Invoices" description="42 open" />
      <ChipGroup aria-label="Statuses">
        <Badge tone="success">Paid</Badge>
        <Chip onRemove={() => undefined}>Poland</Chip>
        <FilterChip count={3}>Overdue</FilterChip>
      </ChipGroup>
      <Avatar name="Ola Nowak" status="online" />
      <AvatarGroup aria-label="Team" max={2}>
        <Avatar name="A B" />
        <Avatar name="C D" />
        <Avatar name="E F" />
      </AvatarGroup>
      <Stat
        label="Revenue"
        value="€ 482,910"
        trend={{ direction: "up", value: "+12%" }}
        chart={<Sparkline data={[1, 3, 2, 5]} label="Rising" />}
      />
      <Meter label="Disk" value={43} max={50} warningAt={40} dangerAt={47} />
      <Progress label="Upload" value={40} />
      <Progress label="Sync" />
      <ProgressCircle label="Score" value={72} />
      <DescriptionList
        items={[{ term: "VAT", description: "DE 298", copyValue: "DE298" }]}
        copyLabel={(term) => `Copy ${term}`}
      />
      <CopyButton value="abc" aria-label="Copy" />
      <Timeline aria-label="History">
        <Timeline.Item time="today" dateTime="2026-12-07">
          Paid
        </Timeline.Item>
      </Timeline>
      <EmptyState title="No invoices" description="Create one" />
      <Skeleton width={120} />
      <SkeletonGroup label="Loading">
        <Skeleton />
      </SkeletonGroup>
    </>
  ),
  Table: () => (
    <Table
      caption="Invoices"
      columns={tableColumns}
      rows={invoices}
      getRowId={(row) => row.id}
      selectable
      defaultSort={{ columnId: "amount", direction: "descending" }}
    />
  ),
  DataGrid: () => (
    <>
      <DataGrid
        aria-label="Invoices"
        columns={gridColumns}
        rows={invoices}
        getRowId={(row) => row.id}
        selectable
        height={240}
      />
      <DataGrid
        aria-label="Grouped invoices"
        columns={gridColumns}
        rows={invoices}
        getRowId={(row) => row.id}
        defaultGrouping={["customer"]}
        defaultColumnPinning={{ start: ["id"], end: [] }}
        height={240}
      />
    </>
  ),
  TreeView: () => (
    <TreeView
      aria-label="Files"
      checkable
      defaultExpanded={["docs"]}
      items={[
        {
          id: "docs",
          label: "Documents",
          children: [
            { id: "a", label: "a.pdf" },
            { id: "b", label: "b.pdf" },
          ],
        },
        { id: "lazy", label: "Archive", hasChildren: true },
      ]}
    />
  ),
};
