import { Head, router, useForm } from "@inertiajs/react";
import {
  Badge,
  Button,
  DataGrid,
  type DataGridColumn,
  Field,
  Modal,
  TextField,
  toast,
} from "@tesseraui/react";
import { useState } from "react";
import { AppLayout } from "../../Layouts/AppLayout.tsx";

interface Order {
  id: number;
  customer: string;
  status: "open" | "shipped" | "cancelled";
  total: number;
}

const tones = { open: "info", shipped: "success", cancelled: "neutral" } as const;
const euro = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" });

const columns: DataGridColumn<Order>[] = [
  {
    id: "id",
    header: "Order",
    accessor: (row) => row.id,
    type: "number",
    rowHeader: true,
    width: 96,
  },
  { id: "customer", header: "Customer", accessor: (row) => row.customer, width: 260 },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    type: "enum",
    cell: ({ row }) => <Badge tone={tones[row.status]}>{row.status}</Badge>,
  },
  {
    id: "total",
    header: "Total",
    accessor: (row) => row.total,
    type: "number",
    format: (value) => euro.format(value as number),
  },
];

function NewOrder() {
  const [open, setOpen] = useState(false);
  const form = useForm({ customer: "" });
  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="New order"
      trigger={<Button variant="primary">New order</Button>}
      footer={
        <>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={form.processing}
            onClick={() =>
              form.post("/orders", {
                onSuccess: () => {
                  setOpen(false);
                  form.reset();
                  toast("Order created");
                },
              })
            }
          >
            Create
          </Button>
        </>
      }
    >
      <Field label="Customer" error={form.errors.customer}>
        <TextField
          value={form.data.customer}
          onValueChange={(value) => form.setData("customer", value)}
        />
      </Field>
    </Modal>
  );
}

export default function OrdersIndex({ orders }: { orders: Order[] }) {
  return (
    <AppLayout title="Orders">
      <Head title="Orders" />
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--ts-space-4)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h1 style={{ margin: 0 }}>Orders</h1>
          <NewOrder />
        </div>
        <DataGrid
          aria-label="Orders"
          columns={columns}
          rows={orders}
          getRowId={(row) => String(row.id)}
          selectable
          height={480}
          bulkActions={({ selectedIds }) => (
            <Button
              size="sm"
              variant="outline"
              onClick={() => router.post("/orders/ship", { ids: selectedIds })}
            >
              Mark shipped
            </Button>
          )}
        />
      </div>
    </AppLayout>
  );
}
