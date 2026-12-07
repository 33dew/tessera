"use client";

import { DatePicker, Field, Select, Switch } from "@tesseraui/react";
import { useState } from "react";

export function Preferences() {
  const [currency, setCurrency] = useState<string | null>("EUR");
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Currency" description={`Selected: ${currency ?? "none"}`}>
        <Select
          value={currency}
          onValueChange={setCurrency}
          options={[
            { value: "EUR", label: "Euro" },
            { value: "PLN", label: "Polish złoty" },
          ]}
        />
      </Field>
      <Field label="Due date">
        <DatePicker defaultValue={{ year: 2026, month: 12, day: 31 }} />
      </Field>
      <Switch label="Email reminders" description="Three days before the due date" defaultChecked />
    </div>
  );
}
