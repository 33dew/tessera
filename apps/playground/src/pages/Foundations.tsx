import {
  breakpoint,
  contrast,
  type DensityName,
  dataCategoryNames,
  density,
  icon,
  motion,
  type RoleName,
  radius,
  resolveRoles,
  sequentialSteps,
  space,
  type TextStyleName,
  type ThemeName,
  text,
  themes,
  zIndex,
} from "@tesseraui/tokens";
import type { CSSProperties, ReactElement, ReactNode } from "react";
import { Icon } from "../components/Icon.tsx";
import {
  amounts,
  breakpointUses,
  densityUses,
  elevations,
  gridIcons,
  iconUses,
  motionUses,
  radiusUses,
  roleUses,
  sections,
  spaceUses,
  statusRows,
  stepRoles,
  team,
  themeLabels,
  typeSamples,
  zIndexUses,
} from "./foundations-data.ts";

const specimenInk = { light: "#FFFFFF", dark: "#000000" } as const;

function readableOn(hex: string): string {
  return contrast(specimenInk.light, hex) >= contrast(specimenInk.dark, hex)
    ? specimenInk.light
    : specimenInk.dark;
}

const pad = (n: number) => String(n).padStart(2, "0");
const ratio = (value: number) => value.toFixed(1);

function Section({
  index,
  description,
  children,
  className = "pg-section",
}: {
  index: number;
  description: ReactNode;
  children: ReactNode;
  className?: string;
}): ReactElement {
  const title = sections[index - 1];
  const id = `section-${index}`;
  return (
    <section className={className} aria-labelledby={id}>
      <div className="pg-section-head">
        <h2 id={id}>
          <span className="pg-section-index">{pad(index)}</span>
          {title}
        </h2>
        <p>{description}</p>
      </div>
      {children}
    </section>
  );
}

function ColourScales(): ReactElement {
  const names: ThemeName[] = ["light", "dark"];
  return (
    <Section
      index={1}
      description="Two 12-step scales per theme. Each step has one job, so swapping themes swaps values, never intent."
    >
      {names.map((name) => (
        <div key={name} data-theme={name} className="pg-scale-panel">
          <div className="pg-row-between">
            <span className="pg-text-md pg-strong">{themeLabels[name]}</span>
            <span className="pg-text-xs pg-muted">
              {name === "light"
                ? "Page bg gray-2 · surfaces white"
                : "Page bg gray-1 · surfaces gray-2 / gray-3"}
            </span>
          </div>
          {(["gray", "accent"] as const).map((scale) => (
            <div key={scale} className="pg-scale-row">
              <div className="pg-stack-tight">
                <span className="pg-strong">{scale === "gray" ? "Gray" : "Accent · Iris"}</span>
                <span className="pg-mono pg-text-2xs-plain pg-muted">{scale}-1…12</span>
              </div>
              {themes[name][scale].map((hex, i) => {
                const step = i + 1;
                return (
                  <div
                    key={hex}
                    className="pg-swatch"
                    style={{
                      background: `var(--ts-${scale}-${step})`,
                      color: readableOn(hex),
                    }}
                  >
                    <span className="pg-mono pg-strong">{step}</span>
                    <span className="pg-mono pg-text-2xs-plain">{hex}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}
      <div className="pg-scale-row">
        <span className="pg-text-xs pg-muted pg-strong">Step roles</span>
        {stepRoles.map((role) => (
          <div
            key={role.steps}
            className="pg-step-role"
            style={{ "--pg-span": role.span } as CSSProperties}
          >
            <span className="pg-text-xs pg-strong">
              {role.steps} · {role.title}
            </span>
            <span className="pg-text-xs pg-muted">{role.description}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}

function SemanticRoles({ theme }: { theme: ThemeName }): ReactElement {
  const tokens = themes[theme];
  const resolved = resolveRoles(tokens);
  const roles = Object.keys(roleUses) as RoleName[];
  return (
    <Section
      index={2}
      description={`What components actually reference. Values shown for the ${theme} theme; every pair is checked for WCAG AA.`}
    >
      <div className="pg-card pg-roles">
        {roles.map((role) => (
          <div key={role} className="pg-role">
            <div className="pg-role-swatch" style={{ background: `var(--ts-${role})` }} />
            <div className="pg-stack-tight">
              <span className="pg-mono pg-medium">{role}</span>
              <span className="pg-mono pg-text-2xs-plain pg-muted">
                {resolved[role]} · {tokens.roles[role]}
              </span>
              <span className="pg-text-xs pg-muted">{roleUses[role]}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="pg-card pg-flush">
        <table className="pg-table">
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Solid</th>
              <th scope="col">Soft</th>
              <th scope="col">In context</th>
              <th scope="col">Contrast</th>
            </tr>
          </thead>
          <tbody>
            {statusRows.map((status) => {
              const colors = tokens.status[status.key];
              return (
                <tr key={status.key}>
                  <th scope="row">
                    <span className="pg-stack-tight">
                      <span className="pg-strong">{status.label}</span>
                      <span className="pg-mono pg-text-2xs-plain pg-muted">
                        {status.key} · -soft · -text
                      </span>
                    </span>
                  </th>
                  <td>
                    <span
                      className="pg-badge"
                      style={{
                        background: `var(--ts-${status.key})`,
                        color: "var(--ts-on-accent)",
                      }}
                    >
                      <Icon name={status.icon} size="var(--ts-icon-sm)" />
                      {status.badge}
                    </span>
                  </td>
                  <td>
                    <span
                      className="pg-badge"
                      style={{
                        background: `var(--ts-${status.key}-soft)`,
                        color: `var(--ts-${status.key}-text)`,
                      }}
                    >
                      <Icon name={status.icon} size="var(--ts-icon-sm)" />
                      {status.badge}
                    </span>
                  </td>
                  <td>
                    <span className="pg-inline">
                      <span
                        style={{ color: `var(--ts-${status.key}-text)`, display: "inline-flex" }}
                      >
                        <Icon name={status.icon} size="var(--ts-icon-md)" />
                      </span>
                      <span>
                        <span className="pg-medium">{status.subject}</span>{" "}
                        <span className="pg-muted">{status.detail}</span>
                      </span>
                    </span>
                  </td>
                  <td className="pg-mono pg-num pg-text-xs pg-muted">
                    solid {ratio(contrast("#FFFFFF", colors.solid))} · soft{" "}
                    {ratio(contrast(colors.text, colors.soft))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="pg-table-note pg-inline">
          <Icon name="info" size="var(--ts-icon-sm)" />
          Status is never colour alone: every badge, toast, field and row state carries an icon and
          a word. Solid = white text; soft = -text on -soft.
        </p>
      </div>
    </Section>
  );
}

function DataVisualisation({ theme }: { theme: ThemeName }): ReactElement {
  const { categorical, diverging } = themes[theme].data;
  return (
    <Section
      index={3}
      description="For sparklines, KPI cards, meters and DataGrid aggregates. Categorical hues are assigned in fixed order and never reuse status colours."
    >
      <div className="pg-card pg-stack">
        <div className="pg-stack-sm">
          <span className="pg-strong">Categorical · data-1…8</span>
          <div className="pg-grid-8">
            {categorical.map((hex, i) => (
              <div key={hex} className="pg-stack-sm">
                <div className="pg-data-chip" style={{ background: `var(--ts-data-${i + 1})` }} />
                <span className="pg-mono pg-text-2xs-plain pg-muted">
                  {i + 1} {hex}
                </span>
                <span className="pg-text-xs">{dataCategoryNames[i]}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="pg-stack-sm">
          <span className="pg-strong">Sequential · accent 3→11</span>
          <div className="pg-ramp">
            {sequentialSteps.map((step, i) => (
              <div key={step} style={{ background: `var(--ts-data-seq-${i + 1})` }} />
            ))}
          </div>
        </div>
        <div className="pg-stack-sm">
          <span className="pg-strong">Diverging · orange ↔ blue, gray midpoint</span>
          <div className="pg-ramp">
            {diverging.map((hex, i) => (
              <div key={hex} style={{ background: `var(--ts-data-div-${i + 1})` }} />
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

function Typography(): ReactElement {
  const styles = Object.keys(text) as TextStyleName[];
  return (
    <Section
      index={4}
      description="Inter for the interface, JetBrains Mono for ids and code. Numbers use tabular figures so columns line up."
    >
      <div className="pg-card pg-flush">
        {styles.map((name) => {
          const style = text[name];
          return (
            <div key={name} className="pg-type-row">
              <div className="pg-stack-tight">
                <span className="pg-mono pg-medium">text-{name}</span>
                <span className="pg-mono pg-text-2xs-plain pg-muted">
                  {style.size} / {style.lineHeight} · {style.weight}
                </span>
              </div>
              <span
                className="pg-type-sample"
                style={{
                  fontSize: `var(--ts-text-${name})`,
                  lineHeight: `var(--ts-text-${name}-line-height)`,
                  fontWeight: `var(--ts-text-${name}-weight)`,
                  letterSpacing: `var(--ts-text-${name}-tracking)`,
                  textTransform: style.transform,
                }}
              >
                {typeSamples[name].sample}
              </span>
              <span className="pg-text-xs pg-muted">{typeSamples[name].use}</span>
            </div>
          );
        })}
        <div className="pg-type-numbers">
          {amounts.map((row) => (
            <div key={row.id} className="pg-row-between">
              <span className="pg-mono pg-muted">{row.id}</span>
              <span className="pg-num">{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

function SpacingAndRadius(): ReactElement {
  return (
    <div className="pg-split">
      <Section index={5} description="A 4px grid with two half steps for tight internals.">
        <div className="pg-card pg-flush">
          {Object.entries(space)
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([key, value]) => (
              <div key={key} className="pg-space-row">
                <span className="pg-mono">space-{key}</span>
                <span className="pg-mono pg-num pg-muted">{value}</span>
                <span
                  className="pg-space-bar"
                  style={{ width: `var(--ts-space-${key.replace(".", "-")})` }}
                />
                <span className="pg-text-xs pg-muted">{spaceUses[key]}</span>
              </div>
            ))}
        </div>
      </Section>
      <Section index={6} description="Small radii for controls, larger for containers that float.">
        <div className="pg-card pg-radii">
          {Object.entries(radius).map(([key, value]) => (
            <div key={key} className="pg-stack-sm">
              <div
                className="pg-radius-sample"
                style={{ borderRadius: `var(--ts-radius-${key})` }}
              />
              <span className="pg-mono pg-medium">radius-{key}</span>
              <span className="pg-mono pg-text-2xs-plain pg-muted">{value}</span>
              <span className="pg-text-xs pg-muted">{radiusUses[key]}</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

function Elevation({ theme }: { theme: ThemeName }): ReactElement {
  return (
    <Section
      index={7}
      description="Borders do most of the work; shadows mark things that float. Layers use a fixed z-index scale."
    >
      <div className="pg-grid-4">
        {elevations.map((level) => (
          <div
            key={level.level}
            className="pg-elevation"
            style={{
              background: level.raised ? "var(--ts-surface-raised)" : "var(--ts-surface)",
              borderRadius: `var(--ts-radius-${level.radius})`,
              boxShadow: level.level === "e0" ? "none" : `var(--ts-shadow-${level.level})`,
            }}
          >
            <span className="pg-mono pg-text-xs pg-accent-text">
              {level.level === "e0" ? "e0" : `shadow-${level.level}`}
            </span>
            <span className="pg-text-md pg-strong">{level.title}</span>
            <span className="pg-text-xs pg-muted">{level.use}</span>
            <span className="pg-mono pg-text-2xs-plain pg-muted">
              {level.level === "e0" ? "border only" : themes[theme].shadow[level.level]}
            </span>
          </div>
        ))}
      </div>
      <div className="pg-split">
        <div className="pg-card pg-flush">
          {Object.entries(zIndex).map(([key, value]) => (
            <div key={key} className="pg-kv-row">
              <span className="pg-mono pg-num">{value}</span>
              <span className="pg-mono">z-{key}</span>
              <span className="pg-text-xs pg-muted">{zIndexUses[key]}</span>
            </div>
          ))}
        </div>
        <div className="pg-card pg-flush">
          {Object.entries(breakpoint).map(([key, value]) => (
            <div key={key} className="pg-kv-row">
              <span className="pg-mono pg-num">{value}</span>
              <span className="pg-mono">bp-{key}</span>
              <span className="pg-text-xs pg-muted">{breakpointUses[key]}</span>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

function FocusAndMotion(): ReactElement {
  return (
    <div className="pg-split">
      <Section
        index={8}
        description="2px accent outline, 2px offset, on :focus-visible only. Inside grids it insets so it never clips."
      >
        <div className="pg-card pg-stack">
          <div className="pg-inline-wrap">
            <button type="button" className="pg-button pg-button-primary pg-focus-demo">
              Deploy
            </button>
            <button type="button" className="pg-button pg-focus-demo">
              Cancel
            </button>
          </div>
          <div className="pg-grid-2">
            <label className="pg-field">
              <span className="pg-label">Project name</span>
              <input className="pg-input pg-focus-demo" defaultValue="Northwind billing" />
            </label>
            <label className="pg-field">
              <span className="pg-label">Slug</span>
              <input
                className="pg-input pg-focus-demo"
                aria-invalid="true"
                defaultValue="northwind billing"
              />
              <span className="pg-inline pg-text-xs pg-danger-text">
                <Icon name="x-circle" size="var(--ts-icon-xs)" />
                Use lowercase letters, digits and dashes.
              </span>
            </label>
          </div>
          <div className="pg-cell-demo">
            <span className="pg-cell pg-mono">#10492</span>
            <span className="pg-cell">Shipped</span>
            <span className="pg-cell pg-num pg-cell-focus">€ 1,240.00</span>
          </div>
          <div className="pg-grid-3 pg-text-xs pg-muted">
            <span>
              <code className="pg-code">--ts-focus</code> accent-9, ≥ 3:1 on bg and surface
            </span>
            <span>
              Invalid fields swap the ring to <code className="pg-code">--ts-danger</code>
            </span>
            <span>
              Grid cells: <code className="pg-code">--ts-focus-ring-inset-offset</code>
            </span>
          </div>
        </div>
      </Section>
      <Section
        index={9}
        description="Three durations, one easing. Hover the demos. Reduced motion keeps the fade and drops all movement."
      >
        <div className="pg-card pg-stack">
          {Object.entries(motion.duration).map(([key, value]) => (
            <div key={key} className="pg-kv-row pg-kv-row-plain">
              <span className="pg-mono pg-num">{value}</span>
              <span className="pg-mono">duration-{key}</span>
              <span className="pg-text-xs pg-muted">{motionUses[key]}</span>
            </div>
          ))}
          <div className="pg-kv-row pg-kv-row-plain">
            <span className="pg-mono pg-num">≤{motion.reducedDuration}</span>
            <span className="pg-mono">reduced</span>
            <span className="pg-text-xs pg-muted">
              Opacity only: no translate, scale or collapse
            </span>
          </div>
          <div className="pg-motion-demos">
            <button type="button" className="pg-button pg-button-primary pg-motion-press">
              Press me
            </button>
            <div className="pg-motion-hover">
              <button type="button" className="pg-button pg-control">
                Hover or focus
              </button>
              <div className="pg-motion-pop" aria-hidden="true">
                Popover · duration-base
              </div>
            </div>
          </div>
          <span className="pg-mono pg-text-xs pg-muted">ease: {motion.ease}</span>
        </div>
      </Section>
    </div>
  );
}

function IconGrid(): ReactElement {
  return (
    <Section
      index={10}
      description="Stroke icons on a 24 grid. Stroke width is tuned per size so every icon renders the same 1–1.75px line."
    >
      <div className="pg-card pg-stack">
        {Object.entries(icon).map(([key, value]) => (
          <div key={key} className="pg-icon-row">
            <div className="pg-stack-tight">
              <span className="pg-mono pg-medium">icon-{key}</span>
              <span className="pg-mono pg-text-2xs-plain pg-muted">
                {value.size} · stroke {value.stroke}
              </span>
              <span className="pg-text-xs pg-muted">{iconUses[key]}</span>
            </div>
            <div className="pg-inline-wrap">
              {gridIcons.map((name) => (
                <Icon key={name} name={name} size={`var(--ts-icon-${key})`} stroke={value.stroke} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}

function DensityColumn({ name }: { name: DensityName }): ReactElement {
  const tokens = density[name];
  const label = name[0]?.toUpperCase() + name.slice(1);
  return (
    <div data-density={name} className="pg-stack-md">
      <div className="pg-row-between">
        <span className="pg-text-md pg-strong">{label}</span>
        <span className="pg-mono pg-text-xs pg-muted">
          controls {Number.parseInt(tokens["control-height"], 10)} · rows{" "}
          {Number.parseInt(tokens["row-height"], 10)}
        </span>
      </div>
      <form
        className="pg-density-form"
        aria-label={`Invite team member, ${name} density`}
        onSubmit={(event) => event.preventDefault()}
      >
        <span className="pg-text-md pg-strong">Invite team member</span>
        <label className="pg-field">
          <span className="pg-density-label">Full name</span>
          <input className="pg-input pg-control" defaultValue="Maja Kowalczyk" />
        </label>
        <label className="pg-field">
          <span className="pg-density-label">Work email</span>
          <span className="pg-input-icon">
            <Icon name="mail" />
            <input className="pg-input pg-control" type="email" defaultValue="maja@northwind.io" />
          </span>
          <span className="pg-text-xs pg-muted">The invite link expires in 7 days.</span>
        </label>
        <label className="pg-check">
          <input type="checkbox" defaultChecked />
          Send a welcome email
        </label>
        <div className="pg-form-actions">
          <button type="button" className="pg-button pg-control">
            Cancel
          </button>
          <button type="submit" className="pg-button pg-button-primary pg-control">
            <Icon name="send" />
            Send invite
          </button>
        </div>
      </form>
      <div className="pg-card pg-flush">
        <table className="pg-table pg-density-table">
          <thead>
            <tr>
              <th scope="col">Member</th>
              <th scope="col">Role</th>
              <th scope="col" className="pg-align-end">
                Last active
              </th>
            </tr>
          </thead>
          <tbody>
            {team.map((member) => (
              <tr key={member.name}>
                <td>
                  <span className="pg-inline">
                    <span className="pg-avatar" aria-hidden="true">
                      {member.initials}
                    </span>
                    {member.name}
                  </span>
                </td>
                <td className="pg-muted">{member.role}</td>
                <td className="pg-align-end pg-mono pg-num pg-muted">{member.last}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Densities(): ReactElement {
  const names: DensityName[] = ["compact", "default", "comfortable"];
  const tokenNames = Object.keys(density.default) as (keyof typeof density.default)[];
  return (
    <Section
      index={11}
      description={
        <>
          One form and one table in all three densities. Set on any container with{" "}
          <code className="pg-code">data-density</code>; components read the density tokens, never
          fixed heights.
        </>
      }
    >
      <div className="pg-grid-3 pg-align-start">
        {names.map((name) => (
          <DensityColumn key={name} name={name} />
        ))}
      </div>
      <div className="pg-card pg-flush">
        <table className="pg-table">
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Compact</th>
              <th scope="col">Default</th>
              <th scope="col">Comfortable</th>
              <th scope="col">Applies to</th>
            </tr>
          </thead>
          <tbody>
            {tokenNames.map((token) => (
              <tr key={token}>
                <th scope="row" className="pg-mono pg-text-xs">
                  {token}
                </th>
                {names.map((name) => (
                  <td
                    key={name}
                    className={`pg-mono pg-num pg-text-xs${name === "default" ? " pg-strong" : ""}`}
                  >
                    {density[name][token]}
                  </td>
                ))}
                <td className="pg-text-xs pg-muted">{densityUses[token]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

export function Foundations({ theme }: { theme: ThemeName }): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>Foundations</h1>
        <p className="pg-text-md pg-muted">
          The tokens every Tessera component is built from. Calm neutral surfaces, one iris accent,
          1px borders and tabular numbers, tuned for screens people work in all day. Components may
          only reference these tokens, never raw values.
        </p>
        <ol className="pg-toc">
          {sections.map((label, i) => (
            <li key={label}>
              <a
                className="pg-toc-link"
                href={`#section-${i + 1}`}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(`section-${i + 1}`)?.scrollIntoView();
                }}
              >
                <span className="pg-mono pg-num pg-muted">{pad(i + 1)}</span>
                {label}
              </a>
            </li>
          ))}
        </ol>
      </header>
      <ColourScales />
      <SemanticRoles theme={theme} />
      <DataVisualisation theme={theme} />
      <Typography />
      <SpacingAndRadius />
      <Elevation theme={theme} />
      <FocusAndMotion />
      <IconGrid />
      <Densities />
      <footer className="pg-footer">
        <span>Tessera · Foundations · tokens are the only source of values for boards 2–7</span>
        <span className="pg-mono">@tesseraui/tokens · css · ts</span>
      </footer>
    </div>
  );
}
