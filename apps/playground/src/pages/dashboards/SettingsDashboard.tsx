import {
  AlertDialog,
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  Meter,
  RadioCards,
  RadioGroup,
  Select,
  Switch,
  Table,
  type TableColumn,
  Tabs,
  TextField,
  toast,
} from "@tesseraui/react";
import { type FormEvent, type ReactElement, useState } from "react";
import { Icon } from "../../components/Icon.tsx";
import { DashboardShell, PageHeader } from "./Shell.tsx";

const currencies = [
  { value: "PLN", label: "Polish złoty", code: "PLN" },
  { value: "EUR", label: "Euro", code: "EUR" },
  { value: "USD", label: "US dollar", code: "USD" },
];

const timeZones = [
  { value: "Europe/Warsaw", label: "Europe/Warsaw", code: "UTC+01:00" },
  { value: "Europe/Berlin", label: "Europe/Berlin", code: "UTC+01:00" },
  { value: "Europe/London", label: "Europe/London", code: "UTC+00:00" },
  { value: "Europe/Helsinki", label: "Europe/Helsinki", code: "UTC+02:00" },
];

const portalPattern = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/;

function portalError(value: string): string | undefined {
  if (value.length === 0) return "Enter a portal address.";
  if (value.includes("_")) return `Underscores aren’t allowed. Try ${value.replaceAll("_", "-")}.`;
  if (!portalPattern.test(value)) return "Use 3–32 lowercase letters, digits and hyphens.";
  return undefined;
}

const initialName = "Northwind Ltd.";
const initialPortal = "north_wind";

function GeneralPanel(): ReactElement {
  const [name, setName] = useState(initialName);
  const [portal, setPortal] = useState(initialPortal);
  const [submitted, setSubmitted] = useState(false);
  const error = portalError(portal);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    if (error === undefined && name.trim() !== "") toast("Workspace settings saved");
  };
  return (
    <form className="db-stack" onSubmit={onSubmit} noValidate>
      <Card.Root aria-labelledby="db-workspace-title">
        <Card.Header>
          <Card.Title level={2} id="db-workspace-title">
            Workspace
          </Card.Title>
          <Card.Description>Shown on invoices, emails and the customer portal.</Card.Description>
        </Card.Header>
        <Card.Body className="db-form-grid">
          <Field
            label="Workspace name"
            error={submitted && name.trim() === "" ? "Enter a workspace name." : undefined}
          >
            <TextField value={name} onValueChange={setName} required />
          </Field>
          <Field
            label="Portal address"
            description="Customers sign in to the portal at this address."
            error={error}
          >
            <TextField value={portal} onValueChange={setPortal} suffix=".tessera.app" />
          </Field>
          <Field label="Default currency">
            <Select defaultValue="PLN" options={currencies} />
          </Field>
          <Field label="Time zone">
            <Select defaultValue="Europe/Warsaw" options={timeZones} />
          </Field>
          <RadioGroup
            label="Date format"
            name="date-format"
            defaultValue="dmy"
            className="db-span"
            orientation="horizontal"
          >
            <RadioGroup.Item value="dmy" label="DD.MM.YYYY" description="06.12.2026" />
            <RadioGroup.Item value="iso" label="YYYY-MM-DD" description="2026-12-06" />
            <RadioGroup.Item value="long" label="D MMM YYYY" description="6 Dec 2026" />
          </RadioGroup>
        </Card.Body>
        <Card.Footer className="db-panel-footer">
          <Button
            variant="ghost"
            onClick={() => {
              setName(initialName);
              setPortal(initialPortal);
              setSubmitted(false);
            }}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save changes
          </Button>
        </Card.Footer>
      </Card.Root>
    </form>
  );
}

interface Member {
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Member";
  lastActive: string;
  status: "active" | "invited";
}

const members: Member[] = [
  {
    name: "Maja Kowalczyk",
    email: "maja@northwind.io",
    role: "Owner",
    lastActive: "Now",
    status: "active",
  },
  {
    name: "Jonas Weber",
    email: "jonas@northwind.io",
    role: "Admin",
    lastActive: "2 h ago",
    status: "active",
  },
  {
    name: "Ola Nowak",
    email: "ola@northwind.io",
    role: "Member",
    lastActive: "Yesterday",
    status: "active",
  },
  {
    name: "Priya Shah",
    email: "priya@northwind.io",
    role: "Member",
    lastActive: "3 days ago",
    status: "active",
  },
  {
    name: "Tomás Ortega",
    email: "tomas@northwind.io",
    role: "Member",
    lastActive: "—",
    status: "invited",
  },
];

const memberColumns: TableColumn<Member>[] = [
  {
    id: "name",
    header: "Name",
    accessor: (row) => row.name,
    rowHeader: true,
    cell: (row) => (
      <span className="db-customer">
        <Avatar name={row.name} size="xs" decorative />
        <span className="db-member">
          <span>{row.name}</span>
          <span className="db-muted">{row.email}</span>
        </span>
      </span>
    ),
  },
  { id: "role", header: "Role", accessor: (row) => row.role },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    cell: (row) =>
      row.status === "active" ? (
        <Badge tone="success" variant="dot">
          Active
        </Badge>
      ) : (
        <Badge tone="info" variant="dot">
          Invited
        </Badge>
      ),
  },
  { id: "lastActive", header: "Last active", accessor: (row) => row.lastActive, sortable: false },
];

function MembersPanel(): ReactElement {
  return (
    <Card.Root aria-labelledby="db-members-title">
      <Card.Header>
        <Card.Title level={2} id="db-members-title">
          Members
        </Card.Title>
        <Card.Description>12 seats on the Team plan, 7 free.</Card.Description>
        <Card.Action>
          <Button variant="primary" startIcon={<Icon name="plus" />}>
            Invite
          </Button>
        </Card.Action>
      </Card.Header>
      <Card.Body>
        <Table
          caption="Workspace members"
          columns={memberColumns}
          rows={members}
          getRowId={(row) => row.email}
          getRowLabel={(row) => row.name}
        />
      </Card.Body>
    </Card.Root>
  );
}

function NotificationsPanel(): ReactElement {
  return (
    <Card.Root aria-labelledby="db-notify-title">
      <Card.Header>
        <Card.Title level={2} id="db-notify-title">
          Email notifications
        </Card.Title>
        <Card.Description>Sent to maja@northwind.io. Changes apply immediately.</Card.Description>
      </Card.Header>
      <Card.Body className="db-switches">
        <Switch
          label="Daily digest"
          description="Orders and payments from the last 24 hours, at 08:00."
          defaultChecked
        />
        <Switch
          label="Overdue invoice alerts"
          description="When an invoice is 1, 7 and 14 days overdue."
          defaultChecked
        />
        <Switch label="Weekly report" description="Revenue and fulfilment every Monday." />
      </Card.Body>
    </Card.Root>
  );
}

function BillingPanel(): ReactElement {
  return (
    <div className="db-stack">
      <Card.Root aria-labelledby="db-plan-title">
        <Card.Header>
          <Card.Title level={2} id="db-plan-title">
            Plan
          </Card.Title>
          <Card.Description>Billed monthly in PLN. Change plans at any time.</Card.Description>
        </Card.Header>
        <Card.Body>
          <RadioCards aria-label="Plan" name="plan" defaultValue="team" columns={3}>
            <RadioCards.Item value="starter" label="Starter" description="€0 / month">
              Up to 3 members and 1 project.
            </RadioCards.Item>
            <RadioCards.Item value="team" label="Team" description="€12 / seat / month">
              Unlimited projects, audit log, SSO with Google.
            </RadioCards.Item>
            <RadioCards.Item value="business" label="Business" description="€29 / seat / month">
              SAML SSO, data residency, priority support.
            </RadioCards.Item>
          </RadioCards>
        </Card.Body>
      </Card.Root>
      <Card.Root aria-labelledby="db-usage-title">
        <Card.Header>
          <Card.Title level={2} id="db-usage-title">
            Usage
          </Card.Title>
          <Card.Description>Resets on 1 January 2027.</Card.Description>
        </Card.Header>
        <Card.Body className="pg-stack-md">
          <Meter
            label="Seats"
            value={5}
            max={12}
            valueLabel="5 of 12"
            valueText="5 of 12 seats used"
          />
          <Meter
            label="API calls"
            value={8.6}
            max={10}
            warningAt={8}
            dangerAt={9.5}
            valueLabel="8.6M of 10M"
            valueText="8.6 million of 10 million calls"
            status="Close to the limit"
          />
        </Card.Body>
      </Card.Root>
    </div>
  );
}

function DangerPanel(): ReactElement {
  return (
    <Card.Root aria-labelledby="db-danger-title" className="db-danger">
      <Card.Header>
        <Card.Title level={2} id="db-danger-title">
          Delete workspace
        </Card.Title>
        <Card.Description>
          Removes 1,284 orders, 412 invoices and all exports. Members lose access at once.
        </Card.Description>
      </Card.Header>
      <Card.Footer className="db-panel-footer">
        <AlertDialog
          title="Delete workspace “Northwind Ltd.”?"
          description="This permanently deletes all orders, invoices and exports. This can’t be undone."
          confirmLabel="Delete workspace"
          confirmationText="northwind"
          onConfirm={() => toast("Workspace scheduled for deletion")}
          trigger={
            <Button variant="danger" startIcon={<Icon name="trash" />}>
              Delete workspace
            </Button>
          }
        />
      </Card.Footer>
    </Card.Root>
  );
}

/** Workspace settings: vertical tabs with a validated form, members, notifications and billing. */
export function SettingsDashboard(): ReactElement {
  return (
    <DashboardShell route="settings">
      <PageHeader
        title="Settings"
        description="Workspace settings apply to all 12 members of Northwind Ltd."
      />
      <Tabs
        aria-label="Settings sections"
        orientation="vertical"
        className="db-settings"
        listClassName="db-settings-tabs"
        items={[
          {
            value: "general",
            label: "General",
            icon: <Icon name="settings" />,
            content: <GeneralPanel />,
          },
          {
            value: "members",
            label: "Members",
            icon: <Icon name="users" />,
            count: "5",
            content: <MembersPanel />,
          },
          {
            value: "notifications",
            label: "Notifications",
            icon: <Icon name="bell" />,
            content: <NotificationsPanel />,
          },
          {
            value: "billing",
            label: "Billing",
            icon: <Icon name="card" />,
            content: <BillingPanel />,
          },
          {
            value: "danger",
            label: "Danger zone",
            icon: <Icon name="alert" />,
            content: <DangerPanel />,
          },
        ]}
      />
    </DashboardShell>
  );
}
