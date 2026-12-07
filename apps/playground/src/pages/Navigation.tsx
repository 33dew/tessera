import { Accordion, Breadcrumbs, Button, Pagination, Stepper, Tabs } from "@tesseraui/react";
import { type ReactElement, type ReactNode, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import "./navigation.css";

const sections = [
  "Tabs",
  "Accordion, Breadcrumbs, Pagination and Stepper",
  "Sidebar and Topbar",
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
  const id = `nv-section-${index}`;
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

const members = [
  { initials: "MK", name: "Maja Kowalczyk", role: "Owner" },
  { initials: "ON", name: "Ola Nowak", role: "Admin" },
  { initials: "JW", name: "Jonas Weber", role: "Editor" },
];

function TabsDemo(): ReactElement {
  return (
    <div className="pg-card pg-stack">
      <div className="pg-stack-sm">
        <Cap>underline · with counts · disabled</Cap>
        <Tabs
          aria-label="Customer"
          items={[
            {
              value: "overview",
              label: "Overview",
              content: <p className="pg-muted">Customer overview.</p>,
            },
            {
              value: "orders",
              label: "Orders",
              count: "1,284",
              content: <p className="pg-muted">1,284 orders.</p>,
            },
            {
              value: "invoices",
              label: "Invoices",
              count: "42",
              content: <p className="pg-muted">42 invoices.</p>,
            },
            {
              value: "returns",
              label: "Returns",
              count: "3",
              content: <p className="pg-muted">3 returns.</p>,
            },
            {
              value: "activity",
              label: "Activity",
              content: <p className="pg-muted">Activity log.</p>,
            },
            { value: "contracts", label: "Contracts", disabled: true },
          ]}
        />
      </div>
      <div className="pg-split">
        <div className="pg-stack">
          <div className="pg-stack-sm">
            <Cap>segmented · manual activation</Cap>
            <Tabs
              aria-label="Chart range"
              variant="segmented"
              activationMode="manual"
              defaultValue="30d"
              items={["Today", "7 days", "30 days", "Quarter", "Year"].map((label) => ({
                value: label === "30 days" ? "30d" : label,
                label,
              }))}
            />
          </div>
          <div className="pg-stack-sm">
            <Cap>overflow · scroll buttons and edge fade</Cap>
            <div className="nv-overflow">
              <Tabs
                aria-label="Warehouses"
                defaultValue="Berlin"
                items={[
                  ["Warsaw", 412],
                  ["Gdańsk", 128],
                  ["Poznań", 96],
                  ["Berlin", 344],
                  ["Hamburg", 51],
                  ["Munich", 77],
                  ["Vienna", 38],
                  ["Prague", 64],
                  ["Bratislava", 12],
                ].map(([label, count]) => ({ value: String(label), label, count }))}
              />
            </div>
          </div>
          <div className="pg-stack-sm">
            <Cap>RTL</Cap>
            <Tabs
              aria-label="RTL example"
              dir="rtl"
              items={[
                { value: "a", label: "نظرة عامة" },
                { value: "b", label: "الطلبات", count: "12" },
                { value: "c", label: "الفواتير" },
              ]}
            />
          </div>
        </div>
        <div className="pg-stack-sm">
          <Cap>vertical · settings</Cap>
          <Tabs
            aria-label="Settings"
            orientation="vertical"
            defaultValue="members"
            className="nv-vertical-tabs"
            items={[
              {
                value: "general",
                label: "General",
                icon: <Icon name="settings" />,
                content: <p className="pg-muted">General settings.</p>,
              },
              {
                value: "members",
                label: "Members",
                icon: <Icon name="users" />,
                count: "12",
                content: (
                  <div className="pg-stack-sm">
                    <strong>Members</strong>
                    <span className="pg-muted pg-text-sm">
                      12 people have access to Northwind Ltd. Owners can change roles and remove
                      members.
                    </span>
                    <ul className="nv-members">
                      {members.map((member) => (
                        <li key={member.name}>
                          <span aria-hidden="true" className="nv-avatar">
                            {member.initials}
                          </span>
                          <span>{member.name}</span>
                          <span className="pg-muted">{member.role}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
              },
              {
                value: "billing",
                label: "Billing",
                icon: <Icon name="card" />,
                content: <p className="pg-muted">Billing.</p>,
              },
              {
                value: "keys",
                label: "API keys",
                icon: <Icon name="key" />,
                count: "3",
                content: <p className="pg-muted">API keys.</p>,
              },
              {
                value: "security",
                label: "Security",
                icon: <Icon name="shield" />,
                content: <p className="pg-muted">Security.</p>,
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function AccordionDemo(): ReactElement {
  return (
    <div className="pg-split">
      <div className="pg-card pg-stack-md">
        <div className="pg-row-between">
          <strong className="pg-text-sm">Accordion · single</strong>
          <Cap>one open at a time, collapsible</Cap>
        </div>
        <Accordion
          collapsible
          defaultValue="shipping"
          items={[
            {
              value: "shipping",
              title: "Shipping rules",
              meta: "4 rules",
              content:
                "Orders over € 500 ship free inside the EU. Orders placed after 14:00 ship the next business day. Hazardous items need a manual check.",
            },
            {
              value: "tax",
              title: "Tax settings",
              meta: "OSS · 27 rates",
              content: "One-Stop-Shop VAT rates per country.",
            },
            {
              value: "returns",
              title: "Returns policy",
              meta: "30 days",
              content: "Returns are accepted within 30 days.",
            },
            {
              value: "customs",
              title: "Customs (non-EU)",
              meta: "Business plan",
              disabled: true,
              content: "",
            },
          ]}
        />
      </div>
      <div className="pg-card pg-stack-md">
        <div className="pg-row-between">
          <strong className="pg-text-sm">Accordion · multiple</strong>
          <Cap>any number open</Cap>
        </div>
        <Accordion
          type="multiple"
          defaultValue={["numbering", "terms"]}
          items={[
            {
              value: "numbering",
              title: "Invoice numbering",
              meta: "INV-YYYY-####",
              content:
                "Numbers are sequential per calendar year and never reused, as required for Polish and German VAT invoices.",
            },
            {
              value: "terms",
              title: "Payment terms",
              meta: "Net 30",
              content:
                "Default terms for new customers. Reminders go out 3 days before and 1, 7 and 14 days after the due date.",
            },
            {
              value: "banks",
              title: "Bank accounts",
              meta: "2 accounts",
              content: "PL61 1090 1014 0000 0712 1981 2874",
            },
          ]}
        />
      </div>
    </div>
  );
}

function WayfindingDemo(): ReactElement {
  const [page, setPage] = useState(7);
  return (
    <div className="pg-split">
      <div className="pg-card pg-stack">
        <strong className="pg-text-sm">Breadcrumbs</strong>
        <Breadcrumbs
          aria-label="Breadcrumb, order"
          items={[
            { label: "Northwind Ltd.", href: "#/navigation" },
            { label: "Orders", href: "#/navigation" },
            { label: <span className="pg-mono">#10492</span>, textValue: "#10492" },
          ]}
        />
        <Breadcrumbs
          aria-label="Breadcrumb, export"
          items={[
            { label: "Northwind Ltd.", href: "#/navigation" },
            { label: "Reports", href: "#/navigation" },
            { label: "Finance", href: "#/navigation" },
            { label: "2026", href: "#/navigation" },
            { label: "Exports", href: "#/navigation" },
            {
              label: <span className="pg-mono">orders-2026-11.csv</span>,
              textValue: "orders-2026-11.csv",
            },
          ]}
        />
        <span className="pg-muted pg-text-xs">
          Over 4 levels the middle collapses into “…”. The current page is text with
          aria-current="page".
        </span>
      </div>
      <div className="pg-card pg-stack">
        <strong className="pg-text-sm">Pagination</strong>
        <div className="pg-stack-sm">
          <Cap>first page · previous disabled</Cap>
          <Pagination
            total={1284}
            defaultPage={1}
            variant="full"
            locale="pl-PL"
            labels={{ nav: "Pagination, first page" }}
          />
        </div>
        <div className="pg-stack-sm">
          <Cap>middle page · gaps on both sides</Cap>
          <Pagination
            total={1284}
            page={page}
            onPageChange={setPage}
            variant="full"
            locale="pl-PL"
          />
        </div>
        <div className="pg-stack-sm">
          <Cap>compact · for drawers and cards</Cap>
          <Pagination
            total={1284}
            page={page}
            onPageChange={setPage}
            variant="compact"
            labels={{ nav: "Pagination, compact" }}
          />
        </div>
      </div>
    </div>
  );
}

function StepperDemo(): ReactElement {
  const [step, setStep] = useState(2);
  return (
    <div className="pg-split">
      <div className="pg-card pg-stack">
        <strong className="pg-text-sm">Stepper · horizontal</strong>
        <div className="pg-stack-sm">
          <Cap>in progress · clickable</Cap>
          <Stepper
            aria-label="Workspace setup"
            value={step}
            onValueChange={setStep}
            steps={[
              { label: "Account", description: step > 0 ? "Done" : "Step 1 of 4" },
              { label: "Billing", description: step > 1 ? "Done" : "Not started" },
              {
                label: "Warehouses",
                description: step === 2 ? "Step 3 of 4" : step > 2 ? "Done" : "Not started",
              },
              { label: "Review", description: step === 3 ? "Step 4 of 4" : "Not started" },
            ]}
          />
        </div>
        <div className="pg-stack-sm">
          <Cap>with an error</Cap>
          <Stepper
            aria-label="Workspace setup with an error"
            value={1}
            steps={[
              { label: "Account", description: "Done" },
              { label: "Billing", description: "Card declined", status: "error" },
              { label: "Warehouses", description: "Not started" },
              { label: "Review", description: "Not started", disabled: true },
            ]}
          />
        </div>
      </div>
      <div className="pg-card pg-stack-md">
        <strong className="pg-text-sm">Stepper · vertical · CSV import</strong>
        <Stepper
          aria-label="Import orders"
          orientation="vertical"
          value={2}
          steps={[
            { label: "Upload file", description: "orders-nov-2026.csv · 1,296 rows" },
            { label: "Map columns", description: "14 of 14 columns matched" },
            {
              label: "Validate",
              description: "12 rows have an invalid VAT ID or date",
              status: "error",
              content: (
                <Button variant="outline" size="sm">
                  Review 12 rows
                </Button>
              ),
            },
            { label: "Import", description: "Waiting for validation" },
          ]}
        />
      </div>
    </div>
  );
}

export function Navigation(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>Navigation</h1>
        <p className="pg-text-md pg-muted">
          Tabs, accordions, breadcrumbs, pagination, steppers and the app shell. All use real
          buttons and links with aria-selected, aria-expanded and aria-current, and work with the
          keyboard as the WAI-ARIA patterns describe.
        </p>
      </header>
      <Section
        index={1}
        description="Switch views within one page. Underline for page sections, segmented for small toggles, vertical for settings. Arrow keys move between tabs."
      >
        <TabsDemo />
      </Section>
      <Section
        index={2}
        description="Disclosure and wayfinding. All use real buttons and links with aria-expanded, aria-current and aria-label on the nav landmark."
      >
        <AccordionDemo />
        <WayfindingDemo />
        <StepperDemo />
      </Section>
      <Section
        index={3}
        description="The app shell. Sidebar 248px expanded, 56px as an icon rail (below lg, or by the user), a drawer on mobile. The active item has a fill, semibold text and a 2px accent marker."
      >
        <div className="pg-card pg-stack-md">
          <p className="pg-muted pg-text-sm">
            The layout needs the whole viewport, so it lives on its own page. Resize the window to
            see the expanded sidebar (≥ 1024px), the rail (768–1023px) and the drawer (&lt; 768px).
          </p>
          <Button
            variant="primary"
            className="nv-self-start"
            onClick={() => window.location.assign("#/app")}
          >
            Open the app layout
          </Button>
        </div>
      </Section>
    </div>
  );
}
