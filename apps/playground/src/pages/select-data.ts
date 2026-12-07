import type { ComboboxOption, SelectOptionGroup } from "@tesseraui/react";

export const warehouseGroups: SelectOptionGroup[] = [
  {
    label: "Poland",
    options: [
      {
        value: "waw",
        label: "Warsaw",
        code: "WAW-1",
        description: "Main hub · 12,480 SKUs · cut-off 14:00",
      },
      { value: "gdn", label: "Gdańsk", code: "GDN-2", description: "Port · 3,210 SKUs" },
      {
        value: "poz",
        label: "Poznań",
        code: "POZ-1",
        description: "Closed for stocktake until 15 Dec",
        disabled: true,
      },
    ],
  },
  {
    label: "Germany",
    options: [
      { value: "ber", label: "Berlin", code: "BER-1", description: "Returns centre · 5,904 SKUs" },
      { value: "ham", label: "Hamburg", code: "HAM-3", description: "Cold chain · 812 SKUs" },
    ],
  },
];

export const flaggedWarehouses: SelectOptionGroup[] = warehouseGroups.map((group) => ({
  ...group,
  options: group.options.map((option) => ({
    ...option,
    icon: group.label === "Poland" ? "PL" : "DE",
  })),
}));

export const customers: ComboboxOption[] = [
  { value: "bergmann", label: "Bergmann Logistik GmbH", meta: "Berlin · DE" },
  { value: "rosenberg", label: "Rosenberg & Söhne KG", meta: "Hamburg · DE" },
  { value: "bergen", label: "Bergen Sjømat AS", meta: "Bergen · NO" },
  { value: "heidelberg", label: "Heidelberg Print Sp. z o.o.", meta: "Wrocław · PL" },
  { value: "lodz", label: "Łódź Textile Works", meta: "Łódź · PL" },
  { value: "nordwind", label: "Nordwind Shipping", meta: "Gdańsk · PL" },
  { value: "malmo", label: "Malmö Frakt AB", meta: "Malmö · SE" },
  { value: "zurich", label: "Zürich Feinmechanik AG", meta: "Zürich · CH" },
  { value: "porto", label: "Porto Cork Lda.", meta: "Porto · PT" },
  { value: "kosice", label: "Košice Steel s.r.o.", meta: "Košice · SK" },
  { value: "aarhus", label: "Aarhus Wind ApS", meta: "Aarhus · DK" },
  { value: "lyon", label: "Lyon Soieries SARL", meta: "Lyon · FR" },
];

const labelColors = ["billing", "urgent", "eu-vat", "refund", "q4", "priority-b"];

export const labels: ComboboxOption[] = [
  ...labelColors.map((label) => ({ value: label, label })),
  { value: "bug-triage", label: "bug-triage", meta: "128" },
  { value: "debugging", label: "debugging", meta: "42" },
  { value: "design", label: "design", meta: "17" },
  { value: "docs", label: "docs", meta: "9" },
];

const prefixes = ["Maier", "Majewski", "Malmö", "Mannheim", "Marek", "Marine", "Markt", "Martel"];
const kinds = ["Logistik GmbH", "Transport", "Frakt AB", "Kühlhaus", "& Syn s.c.", "Supply BV"];
const countries = ["DE", "PL", "SE", "NL", "AT", "FR"];

export const manyCustomers: ComboboxOption[] = Array.from({ length: 12_480 }, (_, index) => {
  const prefix = prefixes[index % prefixes.length] ?? "Maier";
  const kind = kinds[Math.floor(index / prefixes.length) % kinds.length] ?? "GmbH";
  const country = countries[index % countries.length] ?? "DE";
  return {
    value: `c-${index + 1}`,
    label: `${prefix} ${kind} ${index + 1}`,
    meta: `${country} · ${(index * 7) % 60} orders`,
    group: prefix.charAt(0),
  };
});

/** A fake API that answers after a delay and honours the abort signal. */
export function searchCustomers(query: string, signal: AbortSignal): Promise<ComboboxOption[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const needle = query.trim().toLocaleLowerCase();
      resolve(
        manyCustomers
          .filter((customer) => customer.label.toLocaleLowerCase().includes(needle))
          .slice(0, 50)
          .map(({ group: _group, ...customer }) => customer),
      );
    }, 600);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}
