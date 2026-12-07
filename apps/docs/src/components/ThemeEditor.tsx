import {
  Badge,
  Button,
  ButtonGroup,
  Card,
  Checkbox,
  ColorPickerPopover,
  CopyButton,
  Field,
  Progress,
  RadioGroup,
  Select,
  Slider,
  Sparkline,
  Stat,
  Switch,
  Table,
  type TableColumn,
  Tabs,
  TextField,
} from "@tesseraui/react";
import {
  type ContrastResult,
  createThemeStylesheet,
  type DensityName,
  type GeneratedTheme,
  generateTheme,
  radiusScale,
  type ThemeName,
} from "@tesseraui/tokens";
import { type CSSProperties, type ReactElement, useId, useMemo, useState } from "react";

type Seeds = Record<ThemeName, string>;

const accents: Record<string, { label: string; seeds: Seeds }> = {
  iris: { label: "Iris", seeds: { light: "#5B43D6", dark: "#6E58E8" } },
  teal: { label: "Teal", seeds: { light: "#0B7A6A", dark: "#0F7F70" } },
  cobalt: { label: "Cobalt", seeds: { light: "#1F5FD1", dark: "#2F6FE0" } },
  rose: { label: "Rose", seeds: { light: "#C0306A", dark: "#D03B78" } },
};

const grays: Record<string, { label: string; description: string; seed?: string }> = {
  slate: { label: "Slate", description: "chłodna, domyślna" },
  neutral: { label: "Neutral", description: "czysta szarość", seed: "#8C8C8C" },
  stone: { label: "Stone", description: "ciepła", seed: "#8F897F" },
};

const fonts: Record<string, { label: string; value?: string }> = {
  inter: { label: "Inter (domyślna)" },
  system: { label: "Systemowa", value: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  grotesk: { label: "Neo-grotesk", value: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  serif: { label: "Szeryfowa", value: 'Georgia, "Times New Roman", serif' },
  mono: {
    label: "JetBrains Mono",
    value: '"JetBrains Mono", "JetBrains Mono Variable", ui-monospace, monospace',
  },
};

const densityLabels: Record<DensityName, string> = {
  compact: "Compact",
  default: "Default",
  comfortable: "Comfortable",
};

const appearanceLabels: Record<ThemeName, string> = { light: "Jasny", dark: "Ciemny" };

interface Settings {
  accent: string;
  customAccent: string;
  gray: string;
  customGray: string;
  radius: number;
  density: DensityName;
  font: string;
}

const defaults: Settings = {
  accent: "iris",
  customAccent: "#0E7C66",
  gray: "slate",
  customGray: "#7D8A86",
  radius: 6,
  density: "default",
  font: "inter",
};

function useThemes(settings: Settings): Record<ThemeName, GeneratedTheme> {
  return useMemo(() => {
    const gray = settings.gray === "custom" ? settings.customGray : grays[settings.gray]?.seed;
    const seed = (appearance: ThemeName): string =>
      settings.accent === "custom"
        ? settings.customAccent
        : (accents[settings.accent]?.seeds[appearance] ?? "#5B43D6");
    return {
      light: generateTheme({ accent: seed("light"), gray, appearance: "light" }),
      dark: generateTheme({ accent: seed("dark"), gray, appearance: "dark" }),
    };
  }, [settings.accent, settings.customAccent, settings.gray, settings.customGray]);
}

function previewStyle(theme: GeneratedTheme, settings: Settings): CSSProperties {
  const properties: Record<string, string> = {};
  theme.gray.forEach((value, index) => {
    properties[`--ts-gray-${index + 1}`] = value;
  });
  theme.accent.forEach((value, index) => {
    properties[`--ts-accent-${index + 1}`] = value;
  });
  for (const [role, value] of Object.entries(theme.roles)) properties[`--ts-${role}`] = value;
  for (const [name, value] of Object.entries(radiusScale(settings.radius))) {
    properties[`--ts-radius-${name}`] = value;
  }
  const font = fonts[settings.font]?.value;
  if (font) properties["--ts-font-ui"] = font;
  return properties as CSSProperties;
}

interface Invoice {
  id: string;
  customer: string;
  status: "Opłacona" | "Po terminie" | "Wysłana";
  amount: string;
}

const tone = { Opłacona: "success", "Po terminie": "warning", Wysłana: "info" } as const;

const invoices: Invoice[] = [
  { id: "INV-0412", customer: "Northwind Ltd.", status: "Opłacona", amount: "€ 4 120,00" },
  { id: "INV-0411", customer: "Majewski Transport", status: "Po terminie", amount: "€ 7 400,55" },
  { id: "INV-0410", customer: "Malmö Frakt AB", status: "Wysłana", amount: "€ 3 105,75" },
];

const columns: TableColumn<Invoice>[] = [
  { id: "id", header: "Faktura", accessor: (row) => row.id, rowHeader: true },
  { id: "customer", header: "Klient", accessor: (row) => row.customer },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    cell: (row) => <Badge tone={tone[row.status]}>{row.status}</Badge>,
  },
  { id: "amount", header: "Kwota", accessor: (row) => row.amount, numeric: true },
];

function ThemePreview({
  appearance,
  theme,
  settings,
}: {
  appearance: ThemeName;
  theme: GeneratedTheme;
  settings: Settings;
}): ReactElement {
  const titleId = useId();
  return (
    <section
      className="theme-editor-preview"
      data-theme={appearance}
      data-density={settings.density}
      style={previewStyle(theme, settings)}
      aria-labelledby={titleId}
    >
      <h3 id={titleId} className="theme-editor-preview-title">
        Podgląd · {appearanceLabels[appearance]}
      </h3>
      <div className="theme-editor-row">
        <Button variant="primary">Nowa faktura</Button>
        <Button>Eksport</Button>
        <Button variant="outline">Filtry</Button>
        <Button variant="ghost">Anuluj</Button>
        <Button variant="danger">Unieważnij</Button>
      </div>
      <div className="theme-editor-columns">
        <div className="theme-editor-stack">
          <Field label="Klient">
            <TextField defaultValue="Northwind Ltd." />
          </Field>
          <Field label="NIP UE" error="Polski NIP ma 10 cyfr.">
            <TextField defaultValue="PL 52523" />
          </Field>
          <Checkbox label="Wyślij kopię" defaultChecked />
          <Switch label="Automatyczne przypomnienia" defaultChecked />
          <RadioGroup label="Termin" orientation="horizontal" defaultValue="30">
            <RadioGroup.Item value="14" label="14 dni" />
            <RadioGroup.Item value="30" label="30 dni" />
          </RadioGroup>
        </div>
        <div className="theme-editor-stack">
          <Stat
            label="Do zapłaty"
            value="€ 152 318,75"
            trend={{ direction: "up", value: "+6", note: "po terminie", sentiment: "negative" }}
            chart={
              <Sparkline
                data={[12, 13, 12.5, 14, 15, 14.6, 16, 17.2, 18]}
                label="Należności rosną od 12 do 18 tysięcy"
                area
              />
            }
          />
          <Progress label="Synchronizacja z ERP" value={64} />
          <div className="theme-editor-row">
            <Badge tone="success">Opłacona</Badge>
            <Badge tone="warning">Po terminie</Badge>
            <Badge tone="danger">Błąd</Badge>
            <Badge tone="info">Zaplanowana</Badge>
            <Badge tone="accent" variant="solid">
              Nowa
            </Badge>
          </div>
        </div>
      </div>
      <Tabs
        aria-label={`Widok faktur, ${appearanceLabels[appearance].toLowerCase()} motyw`}
        variant="segmented"
        defaultValue="all"
        items={[
          { value: "all", label: "Wszystkie", count: 42 },
          { value: "overdue", label: "Po terminie", count: 6 },
          { value: "draft", label: "Szkice" },
        ]}
      />
      <Card.Root flush elevation={1}>
        <Table
          caption={`Faktury, ${appearanceLabels[appearance].toLowerCase()} motyw`}
          columns={columns}
          rows={invoices}
          getRowId={(row) => row.id}
        />
      </Card.Root>
    </section>
  );
}

function pairLabel(result: ContrastResult): string {
  return `${result.foreground} na ${result.background}`;
}

function ContrastTable({ themes }: { themes: Record<ThemeName, GeneratedTheme> }): ReactElement {
  const failing = [...themes.light.contrast, ...themes.dark.contrast].filter(
    (result) => !result.passes,
  ).length;
  const rows = themes.light.contrast.map((light, index) => ({
    id: pairLabel(light),
    light,
    dark: themes.dark.contrast[index] ?? light,
  }));
  const ratio = (result: ContrastResult) => (
    <span className="theme-editor-ratio">
      <span>{result.ratio.toFixed(2)}:1</span>
      <Badge tone={result.passes ? "success" : "danger"} icon size="sm">
        {result.passes ? "AA" : "Za mało"}
      </Badge>
    </span>
  );
  return (
    <div className="theme-editor-contrast">
      <p role="status" className="theme-editor-summary" data-failing={failing > 0 || undefined}>
        {failing === 0
          ? `Wszystkie ${rows.length * 2} par tekst/tło w obu motywach spełniają WCAG AA.`
          : `Par bez kontrastu WCAG AA: ${failing}. Zmień akcent albo szarość.`}
      </p>
      <Table
        caption="Kontrast par tekst/tło według WCAG 2.2"
        captionVisible
        maxHeight={360}
        columns={[
          { id: "pair", header: "Para", accessor: (row) => row.id, rowHeader: true },
          {
            id: "min",
            header: "Minimum",
            accessor: (row) => row.light.minimum,
            cell: (row) => `${row.light.minimum}:1`,
            numeric: true,
          },
          {
            id: "light",
            header: "Jasny",
            accessor: (row) => row.light.ratio,
            cell: (row) => ratio(row.light),
          },
          {
            id: "dark",
            header: "Ciemny",
            accessor: (row) => row.dark.ratio,
            cell: (row) => ratio(row.dark),
          },
        ]}
        rows={rows}
        getRowId={(row) => row.id}
      />
    </div>
  );
}

function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function ExportPanel({ css }: { css: string }): ReactElement {
  const tailwind4 = `@layer theme, base, tessera, components, utilities;

@import "tailwindcss";
@import "@tesseraui/react/styles.css";
@import "@tesseraui/tailwind/theme.css";

${css}`;
  const tailwind3 = `// tailwind.config.js
import tessera from "@tesseraui/tailwind";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  presets: [tessera],
};

/* tessera-theme.css, zaimportuj po "@tesseraui/react/styles.css" */
${css}`;
  const files = [
    { value: "css", label: "CSS", code: css, filename: "tessera-theme.css", type: "text/css" },
    {
      value: "tailwind4",
      label: "Tailwind v4",
      code: tailwind4,
      filename: "app.css",
      type: "text/css",
    },
    {
      value: "tailwind3",
      label: "Tailwind v3",
      code: tailwind3,
      filename: "tessera-tailwind-v3.txt",
      type: "text/plain",
    },
  ];
  return (
    <Tabs
      aria-label="Format eksportu"
      items={files.map((file) => ({
        value: file.value,
        label: file.label,
        content: (
          <div className="theme-editor-export">
            <div className="theme-editor-row">
              <CopyButton
                value={file.code}
                aria-label={`Kopiuj ${file.label}`}
                copiedLabel="Skopiowano"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => download(file.filename, file.code, file.type)}
              >
                Pobierz {file.filename}
              </Button>
            </div>
            <pre
              className="theme-editor-code"
              // biome-ignore lint/a11y/noNoninteractiveTabindex: the scrollable code block must be reachable with the keyboard
              tabIndex={0}
            >
              <code>{file.code}</code>
            </pre>
          </div>
        ),
      }))}
    />
  );
}

function Swatch({ color }: { color: string }): ReactElement {
  return <span className="theme-editor-swatch" style={{ background: color }} aria-hidden="true" />;
}

export function ThemeEditor(): ReactElement {
  const [settings, setSettings] = useState<Settings>(defaults);
  const themes = useThemes(settings);
  const set =
    <K extends keyof Settings>(key: K) =>
    (value: Settings[K]) =>
      setSettings((current) => ({ ...current, [key]: value }));
  const fontValue = fonts[settings.font]?.value;
  const css = createThemeStylesheet({
    light: themes.light,
    dark: themes.dark,
    radius: settings.radius === defaults.radius ? undefined : settings.radius,
    fontUi: fontValue,
    density: settings.density,
  });
  const radii = radiusScale(settings.radius);

  return (
    <div className="theme-editor not-content">
      <div className="theme-editor-layout">
        <form
          className="theme-editor-controls"
          aria-label="Ustawienia motywu"
          onSubmit={(event) => event.preventDefault()}
        >
          <Field label="Akcent">
            <ButtonGroup
              attached={false}
              value={settings.accent}
              onValueChange={(value) => value && set("accent")(value)}
            >
              {Object.entries(accents).map(([key, accent]) => (
                <ButtonGroup.Item
                  key={key}
                  value={key}
                  startIcon={<Swatch color={accent.seeds.light} />}
                >
                  {accent.label}
                </ButtonGroup.Item>
              ))}
              <ButtonGroup.Item value="custom" startIcon={<Swatch color={settings.customAccent} />}>
                Własny
              </ButtonGroup.Item>
            </ButtonGroup>
          </Field>
          {settings.accent === "custom" ? (
            <Field label="Własny akcent">
              <ColorPickerPopover
                value={settings.customAccent}
                onValueChange={set("customAccent")}
              />
            </Field>
          ) : null}
          <Field label="Szarość">
            <ButtonGroup
              attached={false}
              value={settings.gray}
              onValueChange={(value) => value && set("gray")(value)}
            >
              {Object.entries(grays).map(([key, gray]) => (
                <ButtonGroup.Item key={key} value={key} title={gray.description}>
                  {gray.label}
                </ButtonGroup.Item>
              ))}
              <ButtonGroup.Item value="custom">Własna</ButtonGroup.Item>
            </ButtonGroup>
          </Field>
          {settings.gray === "custom" ? (
            <Field
              label="Odcień szarości"
              description="Generator bierze z niego odcień i nasycenie."
            >
              <ColorPickerPopover value={settings.customGray} onValueChange={set("customGray")} />
            </Field>
          ) : null}
          <Field
            label="Promień"
            description={`Kontrolki ${radii.md}, karty ${radii.lg}, okna ${radii.xl}`}
          >
            <Slider
              value={[settings.radius]}
              onValueChange={(value) => set("radius")(value[0] ?? defaults.radius)}
              min={0}
              max={12}
              getValueText={(value) => `${value} px`}
            />
          </Field>
          <Field label="Gęstość">
            <ButtonGroup
              value={settings.density}
              onValueChange={(value) => value && set("density")(value as DensityName)}
            >
              {(Object.keys(densityLabels) as DensityName[]).map((name) => (
                <ButtonGroup.Item key={name} value={name}>
                  {densityLabels[name]}
                </ButtonGroup.Item>
              ))}
            </ButtonGroup>
          </Field>
          <Field label="Czcionka interfejsu">
            <Select
              value={settings.font}
              onValueChange={(value) => value && set("font")(value)}
              options={Object.entries(fonts).map(([value, font]) => ({ value, label: font.label }))}
            />
          </Field>
          <div>
            <Button variant="ghost" onClick={() => setSettings(defaults)}>
              Przywróć domyślne
            </Button>
          </div>
        </form>
        <div className="theme-editor-previews">
          <ThemePreview appearance="light" theme={themes.light} settings={settings} />
          <ThemePreview appearance="dark" theme={themes.dark} settings={settings} />
        </div>
      </div>
      <h2 id="kontrast">Kontrast WCAG</h2>
      <ContrastTable themes={themes} />
      <h2 id="eksport">Eksport</h2>
      <ExportPanel css={css} />
    </div>
  );
}
