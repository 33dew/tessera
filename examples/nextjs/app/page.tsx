import { Badge, Card, Kbd, Stat } from "@tesseraui/react";
import { Invoices } from "./invoices";
import { Preferences } from "./preferences";

export default function Page() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl text-text">Invoices</h1>
          <p className="m-0 text-sm text-text-muted">
            Rendered on the server; the table and the form hydrate on the client. Press{" "}
            <Kbd>Tab</Kbd> to move through them.
          </p>
        </div>
        <Badge tone="success" variant="dot">
          Synced
        </Badge>
      </header>
      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-3">
        <Stat label="Open" value="€ 18,420" period="December" />
        <Stat
          label="Overdue"
          value="€ 4,120"
          period="December"
          trend={{ direction: "up", value: "+2", sentiment: "warning", note: "since Monday" }}
        />
        <Stat
          label="Paid"
          value="€ 61,980"
          period="December"
          trend={{ direction: "up", value: "+8.1%", note: "vs November" }}
        />
      </section>
      <Invoices />
      <Card.Root aria-labelledby="preferences-title">
        <Card.Header>
          <Card.Title level={2} id="preferences-title">
            Preferences
          </Card.Title>
          <Card.Description>Client component with controlled state.</Card.Description>
        </Card.Header>
        <Card.Body>
          <Preferences />
        </Card.Body>
      </Card.Root>
    </main>
  );
}
