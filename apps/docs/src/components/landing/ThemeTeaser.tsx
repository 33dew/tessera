import { Badge, Button, ButtonGroup } from "@tesseraui/react";
import { type ContrastResult, generateTheme, type ThemeName } from "@tesseraui/tokens";
import { type CSSProperties, type ReactElement, useEffect, useId, useState } from "react";

const accents = [
  { value: "#5B43D6", label: "Fiolet" },
  { value: "#0E7C66", label: "Morski" },
  { value: "#1F6FC4", label: "Niebieski" },
  { value: "#C2410C", label: "Pomarańcz" },
  { value: "#BE185D", label: "Malina" },
] as const;

const pairs: [string, string][] = [
  ["text", "surface"],
  ["text-muted", "surface"],
  ["accent-text", "surface"],
  ["accent-text", "accent-soft"],
  ["on-accent", "accent"],
  ["focus", "surface"],
];

const ratioFormat = new Intl.NumberFormat("pl-PL", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});

function grade(result: ContrastResult): { label: string; tone: "success" | "info" | "danger" } {
  if (!result.passes) return { label: "Za niski", tone: "danger" };
  if (result.minimum < 4.5) return { label: "3:1 UI", tone: "info" };
  return result.ratio >= 7 ? { label: "AAA", tone: "success" } : { label: "AA", tone: "success" };
}

export function ThemeTeaser(): ReactElement {
  const [appearance, setAppearance] = useState<ThemeName>("light");
  const [accent, setAccent] = useState<string>(accents[0].value);
  const name = useId();
  useEffect(() => {
    if (document.documentElement.dataset.theme === "dark") setAppearance("dark");
  }, []);
  const theme = generateTheme({ accent, appearance });
  const roles = theme.roles as Record<string, string>;
  const vars = Object.fromEntries([
    ...Object.entries(roles).map(([role, value]) => [`--ts-${role}`, value]),
    ...theme.accent.map((value, index) => [`--ts-accent-${index + 1}`, value]),
    ...theme.gray.map((value, index) => [`--ts-gray-${index + 1}`, value]),
  ]) as CSSProperties;
  const rows = pairs
    .map(([foreground, background]) =>
      theme.contrast.find(
        (item) => item.foreground === foreground && item.background === background,
      ),
    )
    .filter((item): item is ContrastResult => item !== undefined);

  return (
    <div className="lp-te" data-theme={appearance} style={vars}>
      <div className="lp-te-head">
        <span className="lp-te-title">Edytor motywu</span>
        <ButtonGroup
          size="sm"
          aria-label="Motyw w edytorze"
          value={appearance}
          onValueChange={(value) => setAppearance(value as ThemeName)}
        >
          <ButtonGroup.Item value="light">Jasny</ButtonGroup.Item>
          <ButtonGroup.Item value="dark">Ciemny</ButtonGroup.Item>
        </ButtonGroup>
      </div>
      <fieldset className="lp-te-accents">
        <legend className="lp-te-legend">Kolor akcentu</legend>
        {accents.map((option) => (
          <label key={option.value} className="lp-te-accent" title={option.label}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={accent === option.value}
              onChange={() => setAccent(option.value)}
            />
            <span className="lp-te-dot" style={{ background: option.value }} aria-hidden="true" />
            <span className="sr-only">{option.label}</span>
          </label>
        ))}
        <code className="lp-te-hex">{accent}</code>
      </fieldset>
      <div className="lp-te-scale" role="img" aria-label="Skala akcentu, stopnie 1–12">
        {theme.accent.map((value, index) => (
          <span
            key={value + String(index)}
            className="lp-te-step"
            data-anchor={index === 8 ? "" : undefined}
          >
            <span style={{ background: value }} />
            <small>{index + 1}</small>
          </span>
        ))}
      </div>
      <ul className="lp-te-rows" aria-label="Kontrast par tekst i tło">
        {rows.map((row) => {
          const verdict = grade(row);
          return (
            <li key={`${row.foreground}-${row.background}`} className="lp-te-row">
              <span
                className="lp-te-swatch"
                style={{ background: roles[row.background], color: roles[row.foreground] }}
                aria-hidden="true"
              >
                Aa
              </span>
              <span className="lp-te-pair">
                <span className="lp-te-name">--ts-{row.foreground}</span>
                <span className="lp-te-on">na --ts-{row.background}</span>
              </span>
              <span className="lp-te-ratio">{ratioFormat.format(row.ratio)}:1</span>
              <Badge tone={verdict.tone}>{verdict.label}</Badge>
            </li>
          );
        })}
      </ul>
      <div className="lp-te-preview">
        <Button variant="primary">Zapisz</Button>
        <Button variant="outline">Anuluj</Button>
        <Badge tone="info">Zaplanowane</Badge>
      </div>
    </div>
  );
}
