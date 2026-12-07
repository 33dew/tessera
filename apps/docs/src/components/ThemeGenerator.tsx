import { generateTheme, type ThemeName } from "@tesseraui/tokens";
import { type ReactElement, useId, useState } from "react";

const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export function ThemeGenerator(): ReactElement {
  const [accent, setAccent] = useState("#0E7C66");
  const [appearance, setAppearance] = useState<ThemeName>("light");
  const inputId = useId();
  const theme = generateTheme({ accent, appearance });
  const failing = theme.contrast.filter((result) => !result.passes);
  return (
    <div className="theme-generator not-content">
      <div className="theme-generator-controls">
        <label htmlFor={inputId}>Akcent</label>
        <input
          id={inputId}
          type="color"
          value={accent}
          onChange={(event) => setAccent(event.target.value)}
        />
        <code>{accent}</code>
        <select
          aria-label="Motyw"
          value={appearance}
          onChange={(event) => setAppearance(event.target.value as ThemeName)}
        >
          <option value="light">Jasny</option>
          <option value="dark">Ciemny</option>
        </select>
      </div>
      {(["accent", "gray"] as const).map((scale) => (
        <div
          key={scale}
          className="theme-generator-scale"
          role="img"
          aria-label={`Skala ${scale} 1–12`}
        >
          {steps.map((step) => (
            <span key={step} style={{ background: theme[scale][step - 1] }} />
          ))}
        </div>
      ))}
      <p role="status">
        {theme.passesAA
          ? "Wszystkie kluczowe pary ról mają kontrast WCAG AA."
          : `Bez kontrastu AA: ${failing.map((result) => `${result.foreground} na ${result.background}`).join(", ")}.`}
      </p>
    </div>
  );
}
