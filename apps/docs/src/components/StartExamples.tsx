import { Button, ButtonGroup, Card, Field, Select, Switch, TextField } from "@tesseraui/react";
import type { DensityName, ThemeName } from "@tesseraui/tokens";
import { type ReactElement, useState } from "react";

export function GettingStartedExample(): ReactElement {
  const [theme, setTheme] = useState<ThemeName>("light");
  const [density, setDensity] = useState<DensityName>("default");
  return (
    <div className="ts-demo not-content" data-column="">
      <div className="docs-toolbar">
        <ButtonGroup
          aria-label="Motyw przykładu"
          value={theme}
          onValueChange={(value) => setTheme(value as ThemeName)}
        >
          <ButtonGroup.Item value="light">Jasny</ButtonGroup.Item>
          <ButtonGroup.Item value="dark">Ciemny</ButtonGroup.Item>
        </ButtonGroup>
        <ButtonGroup
          aria-label="Gęstość przykładu"
          value={density}
          onValueChange={(value) => setDensity(value as DensityName)}
        >
          <ButtonGroup.Item value="compact">Compact</ButtonGroup.Item>
          <ButtonGroup.Item value="default">Default</ButtonGroup.Item>
          <ButtonGroup.Item value="comfortable">Comfortable</ButtonGroup.Item>
        </ButtonGroup>
      </div>
      <div className="docs-scope" data-theme={theme} data-density={density}>
        <Card.Root elevation={1} aria-labelledby="start-card-title">
          <Card.Header>
            <Card.Title id="start-card-title">Nowy klient</Card.Title>
            <Card.Description>
              data-theme="{theme}" · data-density="{density}"
            </Card.Description>
          </Card.Header>
          <Card.Body>
            <Field label="Nazwa firmy" required>
              <TextField defaultValue="Northwind Ltd." />
            </Field>
            <Field label="Waluta">
              <Select
                defaultValue="PLN"
                options={[
                  { value: "PLN", label: "PLN" },
                  { value: "EUR", label: "EUR" },
                ]}
              />
            </Field>
            <Switch label="Wysyłaj faktury e-mailem" defaultChecked />
          </Card.Body>
          <Card.Footer>
            <Button variant="primary">Zapisz klienta</Button>
          </Card.Footer>
        </Card.Root>
      </div>
    </div>
  );
}
