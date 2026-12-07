"use client";

import { Badge, Button, Table, type TableColumn, ToastProvider, toast } from "@tesseraui/react";

interface Invoice {
  id: string;
  customer: string;
  status: "paid" | "open" | "overdue";
  total: number;
}

const invoices: Invoice[] = [
  { id: "INV-2041", customer: "Bergmann Logistik GmbH", status: "overdue", total: 4120 },
  { id: "INV-2042", customer: "Marine Supply BV", status: "open", total: 1890.5 },
  { id: "INV-2043", customer: "Heidelberg Print Sp. z o.o.", status: "paid", total: 920 },
  { id: "INV-2044", customer: "Bergen Sjømat AS", status: "open", total: 12_410 },
];

const tones = { paid: "success", open: "info", overdue: "warning" } as const;
const euro = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" });

const columns: TableColumn<Invoice>[] = [
  { id: "id", header: "Invoice", accessor: (row) => row.id, rowHeader: true },
  { id: "customer", header: "Customer", accessor: (row) => row.customer },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    cell: (row) => <Badge tone={tones[row.status]}>{row.status}</Badge>,
  },
  {
    id: "total",
    header: "Total",
    accessor: (row) => row.total,
    cell: (row) => euro.format(row.total),
    numeric: true,
  },
];

export function Invoices() {
  return (
    <ToastProvider>
      <Table
        caption="Invoices"
        columns={columns}
        rows={invoices}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.id}
        selectable
        defaultSort={{ columnId: "total", direction: "descending" }}
        bulkActions={(ids) => (
          <Button
            size="sm"
            variant="outline"
            onClick={() => toast(`Reminder sent for ${ids.length}`)}
          >
            Send reminder
          </Button>
        )}
      />
    </ToastProvider>
  );
}
