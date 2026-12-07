import {
  AlertDialog,
  type Align,
  Button,
  Checkbox,
  CheckboxGroup,
  ContextMenu,
  Drawer,
  Field,
  HoverCard,
  IconButton,
  Kbd,
  Menu,
  Modal,
  Popover,
  Select,
  type Side,
  TextField,
  Tooltip,
  toast,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useState } from "react";
import { Icon, type IconName } from "../components/Icon.tsx";
import "./overlays.css";

const sections = [
  "Popover, Tooltip and HoverCard",
  "Menu and ContextMenu",
  "Modal and AlertDialog",
  "Drawer and bottom sheet",
  "Toast",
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
  const id = `ov-section-${index}`;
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

const ico = (name: IconName) => <Icon name={name} />;

function Cap({ children }: { children: ReactNode }): ReactElement {
  return <span className="ov-cap">{children}</span>;
}

function Popovers(): ReactElement {
  return (
    <div className="pg-card ov-popovers">
      <div className="pg-stack-sm ov-demo">
        <Popover.Root>
          <Popover.Trigger asChild>
            <Button variant="outline" startIcon={ico("truck")}>
              Delivery
            </Button>
          </Popover.Trigger>
          <Popover.Content side="top" className="ov-popover-narrow">
            <Popover.Title>Shipping estimate</Popover.Title>
            <Popover.Description>
              2–3 business days with DHL Express. Today's cut-off is 14:00.
            </Popover.Description>
            <Popover.Arrow />
          </Popover.Content>
        </Popover.Root>
        <Cap>placement · top</Cap>
      </div>
      <div className="pg-stack-sm ov-demo">
        <Popover.Root>
          <Popover.Trigger asChild>
            <IconButton variant="outline" aria-label="Pinned columns">
              {ico("columns")}
            </IconButton>
          </Popover.Trigger>
          <Popover.Content side="right" className="ov-popover-narrow">
            <Popover.Title>Pinned columns</Popover.Title>
            <Popover.Description>
              Order, Customer stay visible while you scroll.
            </Popover.Description>
            <Popover.Arrow />
          </Popover.Content>
        </Popover.Root>
        <Cap>placement · right</Cap>
      </div>
      <div className="pg-stack-sm ov-demo">
        <Popover.Root>
          <Popover.Trigger asChild>
            <Button variant="outline" startIcon={ico("link")}>
              Share
            </Button>
          </Popover.Trigger>
          <Popover.Content side="bottom" className="ov-share">
            <Popover.Title>Share invoice</Popover.Title>
            <div className="ov-share-row">
              <TextField
                aria-label="Invoice link"
                readOnly
                defaultValue="tessera.app/i/7f3c9e1"
                inputClassName="pg-mono"
              />
              <Button variant="outline" startIcon={ico("copy")}>
                Copy
              </Button>
            </div>
            <Popover.Arrow />
          </Popover.Content>
        </Popover.Root>
        <Cap>placement · bottom · interactive</Cap>
      </div>
      <div className="pg-stack-sm ov-demo">
        <Popover.Root>
          <Popover.Trigger asChild>
            <Button variant="ghost" startIcon={ico("check")}>
              VAT ID verified
            </Button>
          </Popover.Trigger>
          <Popover.Content side="left" className="ov-popover-narrow" aria-label="VAT ID">
            <span className="pg-mono pg-text-xs">PL 5252344078 · VIES</span>
            <Popover.Arrow />
          </Popover.Content>
        </Popover.Root>
        <Cap>placement · left</Cap>
      </div>
      <div className="pg-stack-sm ov-demo">
        <Popover.Root modal>
          <Popover.Trigger asChild>
            <Button variant="secondary">Rename view</Button>
          </Popover.Trigger>
          <Popover.Content side="bottom" align="start" className="ov-share">
            <Popover.Title>Rename view</Popover.Title>
            <Field label="Name">
              <TextField defaultValue="Overdue invoices" />
            </Field>
            <div className="ov-actions">
              <Popover.Close asChild>
                <Button variant="ghost" size="sm">
                  Cancel
                </Button>
              </Popover.Close>
              <Popover.Close asChild>
                <Button variant="primary" size="sm">
                  Save
                </Button>
              </Popover.Close>
            </div>
          </Popover.Content>
        </Popover.Root>
        <Cap>modal · focus trapped, scroll locked</Cap>
      </div>
    </div>
  );
}

const placements: readonly [Side, Align][] = [
  ["top", "start"],
  ["top", "center"],
  ["top", "end"],
  ["right", "start"],
  ["right", "center"],
  ["right", "end"],
  ["bottom", "start"],
  ["bottom", "center"],
  ["bottom", "end"],
  ["left", "start"],
  ["left", "center"],
  ["left", "end"],
];

function Placements(): ReactElement {
  return (
    <div className="pg-card pg-stack-md">
      <span className="pg-strong">12 placements</span>
      <span className="pg-text-xs pg-muted">
        Each side with start, centre and end alignment. Near a viewport edge the popover flips to
        the opposite side and shifts along it to stay in view.
      </span>
      <div className="ov-placements">
        {placements.map(([side, align]) => (
          <Popover.Root key={`${side}-${align}`}>
            <Popover.Trigger asChild>
              <Button variant="outline" size="sm" data-placement={`${side}-${align}`}>
                {side} {align}
              </Button>
            </Popover.Trigger>
            <Popover.Content side={side} align={align} aria-label={`${side} ${align}`}>
              <span className="pg-mono pg-text-xs">
                {side}-{align}
              </span>
              <Popover.Arrow />
            </Popover.Content>
          </Popover.Root>
        ))}
      </div>
    </div>
  );
}

function Tooltips(): ReactElement {
  return (
    <div className="pg-card pg-stack-md">
      <span className="pg-strong">Tooltip</span>
      <div className="ov-tooltips">
        <div className="pg-stack-sm ov-demo">
          <IconButton variant="outline" aria-label="Archive" tooltip>
            {ico("archive")}
          </IconButton>
          <Cap>label · on focus</Cap>
        </div>
        <div className="pg-stack-sm ov-demo">
          <Tooltip content="Duplicate order" shortcut="⌘D">
            <Button variant="outline" startIcon={ico("copy")}>
              Duplicate
            </Button>
          </Tooltip>
          <Cap>with shortcut · hover</Cap>
        </div>
        <div className="pg-stack-sm ov-demo">
          <Tooltip content="Bergmann Logistik GmbH, Niederlassung Berlin-Spandau">
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a truncated value is focusable so keyboard users can read it in full */}
            <span className="ov-truncate" tabIndex={0}>
              Bergmann Logistik GmbH, Niederlassung Berlin-Spandau
            </span>
          </Tooltip>
          <Cap>truncated text</Cap>
        </div>
        <div className="pg-stack-sm ov-demo">
          <Tooltip content="Only owners can delete projects">
            <Button variant="danger" aria-disabled="true" startIcon={ico("trash")}>
              Delete
            </Button>
          </Tooltip>
          <Cap>explains aria-disabled</Cap>
        </div>
      </div>
      <ul className="ov-rules">
        <li>Inverted: text on text token, 12/16 medium, radius-sm, 6px offset.</li>
        <li>Opens after 500ms hover or at once on focus; 0ms between neighbours.</li>
        <li>Never interactive, never the only way to see information.</li>
      </ul>
    </div>
  );
}

function HoverCards(): ReactElement {
  return (
    <div className="pg-card pg-stack-md">
      <span className="pg-strong">HoverCard</span>
      <p className="ov-approved">
        Approved by{" "}
        <HoverCard.Root>
          <HoverCard.Trigger href="#/overlays">Ola Nowak</HoverCard.Trigger>
          <HoverCard.Content>
            <div className="ov-person">
              <span className="ov-avatar" aria-hidden="true">
                ON
              </span>
              <div className="pg-stack-tight">
                <span className="pg-strong">Ola Nowak</span>
                <span className="pg-text-xs pg-muted">Finance lead · Northwind Ltd.</span>
                <span className="pg-text-xs pg-muted">
                  <span className="pg-num">07:12</span> in Warsaw ·{" "}
                  <span className="ov-online">Online</span>
                </span>
              </div>
            </div>
            <dl className="ov-stats">
              <div>
                <dt>open invoices</dt>
                <dd className="pg-num">14</dd>
              </div>
              <div>
                <dt>waiting approval</dt>
                <dd className="pg-num">3</dd>
              </div>
            </dl>
            <div className="ov-actions">
              <Button variant="outline" size="sm">
                Message
              </Button>
              <Button variant="ghost" size="sm">
                View profile
              </Button>
            </div>
            <HoverCard.Arrow />
          </HoverCard.Content>
        </HoverCard.Root>{" "}
        on 4 Dec, 16:08
      </p>
      <span className="pg-text-xs pg-muted">
        Opens after 700ms hover or focus; stays while the pointer moves into it. The link still
        works on click.
      </span>
    </div>
  );
}

const warehouses = [
  ["WAW-1", "Warsaw"],
  ["GDN-2", "Gdańsk"],
  ["BER-1", "Berlin"],
  ["HAM-3", "Hamburg"],
] as const;

function OrderMenu(): ReactElement {
  const [archived, setArchived] = useState(true);
  const [compact, setCompact] = useState(false);
  const [sort, setSort] = useState("newest");
  const [warehouse, setWarehouse] = useState("WAW-1");
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="pg-card pg-stack-md ov-menu-card">
      <div className="pg-inline">
        <Menu.Root>
          <Menu.Trigger asChild>
            <Button variant="outline" endIcon={ico("chevron-down")}>
              Actions
            </Button>
          </Menu.Trigger>
          <Menu.Content align="start" className="ov-menu">
            <Menu.Group>
              <Menu.Label>Order #10492</Menu.Label>
              <Menu.Item icon={ico("edit")} shortcut="⌘E" onSelect={() => toast("Editing #10492")}>
                Edit details
              </Menu.Item>
              <Menu.Item
                icon={ico("copy")}
                shortcut="⌘D"
                onSelect={() => toast.success("Order duplicated")}
              >
                Duplicate
              </Menu.Item>
              <Menu.Sub>
                <Menu.SubTrigger icon={ico("move")}>Move to warehouse</Menu.SubTrigger>
                <Menu.SubContent>
                  <Menu.RadioGroup value={warehouse} onValueChange={setWarehouse}>
                    {warehouses.map(([code, city]) => (
                      <Menu.RadioItem key={code} value={code} textValue={city}>
                        <span className="pg-mono pg-text-xs pg-muted ov-code">{code}</span>
                        {city}
                      </Menu.RadioItem>
                    ))}
                  </Menu.RadioGroup>
                </Menu.SubContent>
              </Menu.Sub>
            </Menu.Group>
            <Menu.Separator />
            <Menu.Group>
              <Menu.Label>View</Menu.Label>
              <Menu.CheckboxItem checked={archived} onCheckedChange={setArchived}>
                Show archived
              </Menu.CheckboxItem>
              <Menu.CheckboxItem checked={compact} onCheckedChange={setCompact} shortcut="⌘⇧C">
                Compact rows
              </Menu.CheckboxItem>
            </Menu.Group>
            <Menu.Separator />
            <Menu.Group>
              <Menu.Label>Sort by</Menu.Label>
              <Menu.RadioGroup value={sort} onValueChange={setSort}>
                <Menu.RadioItem value="newest">Newest first</Menu.RadioItem>
                <Menu.RadioItem value="oldest">Oldest first</Menu.RadioItem>
                <Menu.RadioItem value="amount">Amount</Menu.RadioItem>
              </Menu.RadioGroup>
            </Menu.Group>
            <Menu.Separator />
            <Menu.Item icon={ico("download")} disabled textValue="Export as PDF">
              Export as PDF
              <span className="ov-badge">Business</span>
            </Menu.Item>
            <Menu.Separator />
            <Menu.Item
              variant="danger"
              icon={ico("trash")}
              shortcut="⌘⌫"
              onSelect={() => setConfirm(true)}
            >
              Delete order
            </Menu.Item>
          </Menu.Content>
        </Menu.Root>
        <span className="pg-text-xs pg-muted">
          Warehouse <span className="pg-mono">{warehouse}</span> · sort {sort}
        </span>
      </div>
      <AlertDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete order #10492?"
        description="The order and its 4 items are removed. Invoices stay in the archive."
        confirmLabel="Delete order"
        onConfirm={() => toast("Order #10492 deleted")}
      />
      <span className="pg-text-xs pg-muted">
        Pointer and keyboard share one highlight (fill). Destructive items are red text with an icon
        and confirm in an AlertDialog. Submenus open on → or after 150ms hover, with a safe triangle
        toward them.
      </span>
    </div>
  );
}

const files = [
  ["invoice-sep-2026.pdf", "184 KB", "1 Oct 2026"],
  ["invoice-oct-2026.pdf", "201 KB", "2 Nov 2026"],
  ["orders-q3.csv", "2.4 MB", "3 Oct 2026"],
  ["contract-bergmann.pdf", "1.1 MB", "14 Aug 2026"],
  ["logo-northwind.svg", "14 KB", "2 Mar 2026"],
] as const;

function FileRows(): ReactElement {
  return (
    <div className="pg-card pg-flush">
      <table className="ov-files">
        <caption className="pg-text-xs pg-muted">
          ContextMenu · right-click, Shift+F10, the Menu key or a long press on a file row
        </caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Size</th>
            <th scope="col">Modified</th>
          </tr>
        </thead>
        <tbody>
          {files.map(([name, size, date]) => (
            <ContextMenu.Root key={name}>
              <ContextMenu.Trigger asChild>
                <tr tabIndex={0} aria-label={name}>
                  <td>
                    <span className="pg-inline">
                      {ico("file")}
                      {name}
                    </span>
                  </td>
                  <td className="pg-num">{size}</td>
                  <td>{date}</td>
                </tr>
              </ContextMenu.Trigger>
              <ContextMenu.Content aria-label={name}>
                <ContextMenu.Item icon={ico("open")} shortcut="↵">
                  Open
                </ContextMenu.Item>
                <ContextMenu.Item icon={ico("download")} shortcut="⌘S">
                  Download
                </ContextMenu.Item>
                <ContextMenu.Item icon={ico("pencil")} shortcut="F2">
                  Rename
                </ContextMenu.Item>
                <ContextMenu.Item
                  icon={ico("link")}
                  shortcut="⌘L"
                  onSelect={() => toast.success("Link copied")}
                >
                  Copy link
                </ContextMenu.Item>
                <ContextMenu.Item icon={ico("folder")}>Move to…</ContextMenu.Item>
                <ContextMenu.Separator />
                <ContextMenu.Item
                  variant="danger"
                  icon={ico("trash")}
                  shortcut="⌘⌫"
                  onSelect={() =>
                    toast(`${name} deleted`, {
                      undo: { onUndo: () => toast.info(`${name} restored`) },
                    })
                  }
                >
                  Delete
                </ContextMenu.Item>
              </ContextMenu.Content>
            </ContextMenu.Root>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InviteModal(): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Invite team member"
      description="They'll get access to Northwind Billing."
      trigger={<Button variant="primary">Invite member</Button>}
      footer={
        <>
          <Modal.Close asChild>
            <Button variant="outline">Cancel</Button>
          </Modal.Close>
          <Button variant="primary" type="submit" form="ov-invite" startIcon={ico("send")}>
            Send invite
          </Button>
        </>
      }
    >
      <form
        id="ov-invite"
        className="pg-stack-md"
        onSubmit={(event) => {
          event.preventDefault();
          setOpen(false);
          toast.success("Invite sent");
        }}
      >
        <Field label="Work email" required>
          <TextField type="email" placeholder="name@company.com" />
        </Field>
        <Field label="Role" description="Admins can invite others and manage billing.">
          <Select
            name="role"
            defaultValue="editor"
            options={[
              { value: "viewer", label: "Viewer", description: "Can view orders and reports" },
              { value: "editor", label: "Editor", description: "Can create and edit orders" },
              { value: "admin", label: "Admin", description: "Full access, including billing" },
            ]}
          />
        </Field>
        <Modal
          title="Invite link"
          description="Anyone with the link can join as a viewer."
          trigger={
            <Button variant="link" startIcon={ico("link")} className="ov-self-start">
              Use an invite link instead
            </Button>
          }
          footer={
            <Modal.Close asChild>
              <Button variant="outline">Done</Button>
            </Modal.Close>
          }
          size="sm"
        >
          <TextField
            aria-label="Invite link"
            readOnly
            defaultValue="tessera.app/join/n0rthw1nd"
            inputClassName="pg-mono"
          />
        </Modal>
      </form>
    </Modal>
  );
}

function Dialogs(): ReactElement {
  return (
    <div className="pg-grid-2 pg-align-start">
      <div className="pg-card pg-stack-md">
        <div className="pg-inline">
          <InviteModal />
        </div>
        <Cap>Modal · 480px · e3 · radius-xl · focus starts in the first field</Cap>
        <span className="pg-text-xs pg-muted">
          Opens a second modal from the link inside; Escape closes them one at a time.
        </span>
      </div>
      <div className="pg-card pg-stack-md">
        <div className="pg-inline">
          <AlertDialog
            title="Delete project “northwind-billing”?"
            description="This permanently deletes 1,284 orders, 412 invoices and all exports. Members lose access at once. This can't be undone."
            confirmLabel="Delete project"
            confirmIcon={ico("trash")}
            confirmationText="northwind-billing"
            onConfirm={() =>
              new Promise<void>((resolve) => setTimeout(resolve, 800)).then(() => {
                toast("Project northwind-billing deleted");
              })
            }
            trigger={
              <Button variant="danger" startIcon={ico("trash")}>
                Delete project
              </Button>
            }
          />
        </div>
        <Cap>AlertDialog · focus starts on Cancel · scrim click does nothing</Cap>
      </div>
    </div>
  );
}

const orderDetails = [
  ["Customer", "Bergmann Logistik GmbH", ""],
  ["Ship to", "Am Juliusturm 14, 13599 Berlin", ""],
  ["Warehouse", "WAW-1 · Warsaw", ""],
  ["Carrier", "DHL Express · JD014600006282041", "pg-mono"],
  ["Total", "€ 4,120.00 incl. VAT", "pg-num"],
  ["Payment", "Paid by SEPA on 3 Dec", ""],
] as const;

const shipment = [
  ["Picked up in Warsaw", "Scanned by DHL hub WAW", "3 Dec 09:14", "done"],
  ["In transit to Berlin", "Estimated arrival 7 Dec", "4 Dec 21:40", "current"],
  ["Out for delivery", "Pending", "—", "pending"],
] as const;

function OrderDrawer({ side }: { side: Side }): ReactElement {
  return (
    <Drawer
      side={side}
      title="Order #10492"
      description="Bergmann Logistik GmbH · placed 2 Dec 2026"
      trigger={
        <Button variant={side === "right" ? "primary" : "outline"}>
          {side === "right" ? "Open order #10492" : `From ${side}`}
        </Button>
      }
      actions={
        <Menu.Root>
          <Menu.Trigger asChild>
            <IconButton variant="ghost" aria-label="More order actions">
              {ico("more")}
            </IconButton>
          </Menu.Trigger>
          <Menu.Content align="end">
            <Menu.Item icon={ico("printer")}>Print label</Menu.Item>
            <Menu.Item icon={ico("copy")}>Duplicate</Menu.Item>
          </Menu.Content>
        </Menu.Root>
      }
      footer={
        <>
          <Button variant="outline" startIcon={ico("printer")}>
            Print label
          </Button>
          <Button variant="outline">Refund</Button>
          <Drawer.Close asChild>
            <Button variant="primary">Mark delivered</Button>
          </Drawer.Close>
        </>
      }
    >
      <div className="pg-stack">
        <span className="ov-status">In transit</span>
        <dl className="ov-details">
          {orderDetails.map(([key, value, className]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd className={className}>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="pg-stack-md">
          <span className="pg-strong">Shipment</span>
          <ol className="ov-steps">
            {shipment.map(([title, detail, time, state]) => (
              <li key={title} data-state={state}>
                <span className="ov-step-dot" aria-hidden="true" />
                <div className="pg-stack-tight">
                  <span className="pg-strong">{title}</span>
                  <span className="pg-text-xs pg-muted">{detail}</span>
                </div>
                <span className="pg-text-xs pg-muted pg-num">{time}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Drawer>
  );
}

const filterOptions = [
  ["Paid", 214, true],
  ["Awaiting payment", 104, true],
  ["Shipped", 562, false],
  ["Returned", 37, false],
  ["Cancelled", 19, false],
] as const;

function FilterSheet(): ReactElement {
  const initial = filterOptions.filter(([, , on]) => on).map(([label]) => label);
  const [checked, setChecked] = useState<string[]>(initial);
  const total = filterOptions.reduce(
    (sum, [label, n]) => sum + (checked.includes(label) ? n : 0),
    0,
  );
  return (
    <Drawer.Root>
      <Drawer.Trigger asChild>
        <Button variant="outline" startIcon={ico("filter")}>
          Filter orders
        </Button>
      </Drawer.Trigger>
      <Drawer.Content sheet="always">
        <Drawer.Header>
          <div className="ts-dialog-heading">
            <Drawer.Title>Filter orders</Drawer.Title>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setChecked([])}>
            Reset
          </Button>
        </Drawer.Header>
        <Drawer.Body>
          <CheckboxGroup label="Status" value={checked} onValueChange={setChecked}>
            {filterOptions.map(([label, n]) => (
              <Checkbox
                key={label}
                value={label}
                label={
                  <span className="ov-filter">
                    {label}
                    <span className="pg-num pg-muted">{n}</span>
                  </span>
                }
              />
            ))}
          </CheckboxGroup>
        </Drawer.Body>
        <Drawer.Footer>
          <Drawer.Close asChild>
            <Button variant="primary" fullWidth>
              Show {total} orders
            </Button>
          </Drawer.Close>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  );
}

function Drawers(): ReactElement {
  return (
    <div className="pg-grid-2 pg-align-start">
      <div className="pg-card pg-stack-md">
        <div className="pg-inline-wrap ov-drawer-triggers">
          <OrderDrawer side="right" />
          <OrderDrawer side="left" />
          <OrderDrawer side="top" />
          <OrderDrawer side="bottom" />
        </div>
        <Cap>Drawer · right · 440px (sm 360, lg 560) · slides 240ms</Cap>
        <span className="pg-text-xs pg-muted">
          Below the md breakpoint the same drawer opens as a bottom sheet.
        </span>
      </div>
      <div className="pg-card pg-stack-md">
        <div className="pg-inline">
          <FilterSheet />
        </div>
        <Cap>Bottom sheet · drag handle snaps to 50% and 90% · targets ≥ 44px</Cap>
        <span className="pg-text-xs pg-muted">
          Drag the handle down to close; ↑ and ↓ on the focused handle switch snap points.
        </span>
      </div>
    </div>
  );
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function Toasts(): ReactElement {
  const [count, setCount] = useState(0);
  return (
    <div className="pg-grid-2 pg-align-start">
      <div className="pg-card pg-stack-md">
        <span className="pg-strong">Variants</span>
        <div className="ov-toast-buttons">
          <Button
            variant="outline"
            onClick={() =>
              toast("Draft saved", { description: "Invoice INV-2026-0413 · autosaved at 07:18" })
            }
          >
            Default
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast.success("Invoice sent", {
                description: "INV-2026-0412 was emailed to finance@northwind.io",
                action: { label: "View invoice", onClick: () => {} },
              })
            }
          >
            Success
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast.error("Couldn’t sync with Stripe", {
                description: "The API returned 503. Your changes are saved locally.",
                action: {
                  label: "Retry",
                  onClick: () => {
                    toast.promise(wait(1200), {
                      loading: "Syncing with Stripe…",
                      success: "Synced with Stripe",
                      error: "Still offline",
                    });
                  },
                },
                secondaryAction: { label: "Details", onClick: () => {} },
              })
            }
          >
            Error
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast.warning("Storage 90% full", {
                description: "45 of 50 GB used. Exports will pause at 100%.",
                action: { label: "Manage storage", onClick: () => {} },
              })
            }
          >
            Warning
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast.info("Maintenance on Sunday", {
                description: "Exports pause 13 Dec, 03:00–04:00 CET.",
              })
            }
          >
            Info
          </Button>
        </div>
      </div>
      <div className="pg-card pg-stack-md">
        <span className="pg-strong">Flows</span>
        <div className="ov-toast-buttons">
          <Button
            variant="outline"
            startIcon={ico("trash")}
            onClick={() =>
              toast("Order #10488 deleted", {
                undo: { onUndo: () => toast.info("Order #10488 restored") },
                onAutoClose: () => {},
              })
            }
          >
            Delete with undo
          </Button>
          <Button
            variant="outline"
            startIcon={ico("download")}
            onClick={() =>
              toast.promise(wait(2000), {
                loading: {
                  title: "Exporting 1,284 orders…",
                  description: "You can keep working; we’ll tell you when it’s ready.",
                },
                success: {
                  title: "Export ready",
                  description: "orders-2026-12-06.csv · 2.4 MB",
                  action: { label: "Download", onClick: () => {} },
                },
                error: "Export failed",
              })
            }
          >
            Export (loading → success)
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              for (let i = 1; i <= 5; i += 1) {
                toast.success(`Invoice ${count + i} of ${count + 5} sent`);
              }
              setCount(count + 5);
            }}
          >
            Send 5 invoices
          </Button>
          <Button variant="ghost" onClick={() => toast.dismiss()}>
            Dismiss all
          </Button>
        </div>
        <span className="pg-text-xs pg-muted">
          3 visible, newest in front, expands on hover. <Kbd>F8</Kbd> moves focus to the stack;
          hover, focus or a hidden tab pause the timers.
        </span>
      </div>
    </div>
  );
}

export function Overlays(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>Overlays</h1>
        <p className="pg-text-md pg-muted">
          Popovers, tooltips, hover cards, menus, dialogs, drawers and toasts. Every layer is
          positioned with Floating UI, stacked with z-index tokens, animated with motion tokens and
          dismissed one at a time with Escape.
        </p>
        <ol className="pg-toc">
          {sections.map((label, i) => (
            <li key={label}>
              <a
                className="pg-toc-link"
                href={`#ov-section-${i + 1}`}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(`ov-section-${i + 1}`)?.scrollIntoView();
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
        description="Popovers hold interactive content and are opened by click. Tooltips hold a short label only, open on hover and focus. HoverCards preview a linked object."
      >
        <Popovers />
        <div className="pg-grid-2 pg-align-start">
          <Tooltips />
          <HoverCards />
        </div>
        <Placements />
      </Section>
      <Section
        index={2}
        description="Actions on an object. Shortcuts right-aligned in mono; checkbox and radio items keep a 16px leading slot so labels line up."
      >
        <div className="pg-grid-2 pg-align-start">
          <OrderMenu />
          <FileRows />
        </div>
      </Section>
      <Section
        index={3}
        description="Blocking layers on a scrim. Modal for tasks; AlertDialog for irreversible decisions, which never closes on scrim click."
      >
        <Dialogs />
      </Section>
      <Section
        index={4}
        description="Drawers keep the list in view while showing details. Below the md breakpoint the same content opens as a bottom sheet."
      >
        <Drawers />
      </Section>
      <Section
        index={5}
        description="Short, non-blocking feedback in the bottom-right. Errors and toasts with actions stay or wait longer; others leave after 5s, paused on hover and focus."
      >
        <Toasts />
      </Section>
    </div>
  );
}
