export type OrderStatus =
  | "overdue"
  | "processing"
  | "shipped"
  | "delivered"
  | "refunded"
  | "cancelled";

export interface Order {
  id: string;
  customer: string;
  status: OrderStatus;
  date: Date;
  items: number;
  total: number;
  country: string;
  channel: "Web" | "Sales" | "API" | "Marketplace";
  warehouse: string;
  placedBy: string;
}

export const statusMeta: Record<
  OrderStatus,
  { label: string; tone: "warning" | "info" | "accent" | "success" | "neutral" | "danger" }
> = {
  overdue: { label: "Overdue", tone: "warning" },
  processing: { label: "Processing", tone: "info" },
  shipped: { label: "Shipped", tone: "accent" },
  delivered: { label: "Delivered", tone: "success" },
  refunded: { label: "Refunded", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

const customers = [
  "Bergmann Logistik GmbH",
  "Rosenberg & Söhne KG",
  "Majewski Transport",
  "Marine Supply BV",
  "Heidelberg Print Sp. z o.o.",
  "Bergen Sjømat AS",
  "Malmö Frakt AB",
  "Markt Partner AG",
  "Northwind Billing",
  "Café Zürich",
  "Łódź Packaging S.A.",
  "Atlas Freight Ltd",
  "Porto Vinhos Lda",
  "Helsinki Cargo Oy",
  "Kowalczyk & Syn",
  "Duna Logisztika Kft",
];

const countries = [
  "DE · Germany",
  "DE · Germany",
  "PL · Poland",
  "NL · Netherlands",
  "PL · Poland",
  "NO · Norway",
  "SE · Sweden",
  "AT · Austria",
  "GB · United Kingdom",
  "CH · Switzerland",
  "PL · Poland",
  "GB · United Kingdom",
  "PT · Portugal",
  "FI · Finland",
  "PL · Poland",
  "HU · Hungary",
];

const statusCycle: OrderStatus[] = [
  "delivered",
  "shipped",
  "processing",
  "delivered",
  "shipped",
  "overdue",
  "delivered",
  "refunded",
  "processing",
  "delivered",
  "cancelled",
  "shipped",
];
const channels: Order["channel"][] = ["Web", "Sales", "API", "Web", "Marketplace"];
const warehouses = ["WAW-1", "BER-1", "HAM-3", "POZ-1", "GDN-2"];
const people = ["Ola Nowak", "Jonas Weber", "API · erp-sync", "Priya Shah", "Maja Kowalczyk"];

function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const END = new Date(2026, 11, 6).getTime();

/** Deterministic orders, newest first, so screenshots and tests never change. */
export function makeOrders(count: number, seed = 10_471): Order[] {
  const next = random(seed);
  const orders: Order[] = new Array(count);
  for (let index = 0; index < count; index += 1) {
    const customer = Math.floor(next() * customers.length);
    const items = 1 + Math.floor(next() * 14);
    orders[index] = {
      id: `#${10_471 + index}`,
      customer: customers[customer] ?? "",
      status: statusCycle[Math.floor(next() * statusCycle.length)] ?? "delivered",
      date: new Date(END - Math.floor((index * 30 * DAY) / Math.max(1, count)) - DAY),
      items,
      total: Math.round((items * (40 + next() * 900) + next() * 100) * 100) / 100,
      country: countries[customer] ?? "",
      channel: channels[Math.floor(next() * channels.length)] ?? "Web",
      warehouse: warehouses[Math.floor(next() * warehouses.length)] ?? "",
      placedBy: people[Math.floor(next() * people.length)] ?? "",
    };
  }
  return orders;
}

export const euro: Intl.NumberFormat = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
});

export const shortDate: Intl.DateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
