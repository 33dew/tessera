import {
  Button,
  Checkbox,
  CheckboxGroup,
  ColorPicker,
  Field,
  FileDrop,
  NumberField,
  RadioCards,
  Slider,
  Switch,
  Textarea,
  TextField,
} from "@tesseraui/react";
import {
  type FormEvent,
  type ReactElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon } from "../components/Icon.tsx";

interface Values {
  name: string;
  slug: string;
  description: string;
  plan: string | null;
  budget: number | null;
  alertAt: number[];
  email: string;
  color: string;
  isPrivate: boolean;
  invite: string[];
}

type FieldName = "name" | "slug" | "plan" | "budget" | "email";

const initial: Values = {
  name: "",
  slug: "",
  description: "",
  plan: null,
  budget: null,
  alertAt: [80],
  email: "",
  color: "#2F7FD8",
  isPrivate: true,
  invite: ["design"],
};

const labels: Record<FieldName, string> = {
  name: "Project name",
  slug: "Project URL",
  plan: "Plan",
  budget: "Monthly budget",
  email: "Billing email",
};

const order: readonly FieldName[] = ["name", "slug", "plan", "budget", "email"];

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function validate(values: Values): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  if (values.name.trim().length < 2) errors.name = "Enter a name of at least 2 characters.";
  else if (values.name.length > 60) errors.name = "Keep the name under 60 characters.";
  if (values.slug === "") errors.slug = "Choose an address for the project.";
  else if (values.slug !== slugify(values.slug))
    errors.slug = "Use lowercase letters, numbers and hyphens only.";
  if (values.plan === null) errors.plan = "Pick a plan.";
  if (values.budget === null) errors.budget = "Set a monthly budget, or 0 for none.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
    errors.email = "Enter a full address, like name@company.com.";
  return errors;
}

const swatches = [
  { value: "#2F7FD8", name: "Blue" },
  { value: "#1F9D74", name: "Green" },
  { value: "#C9861A", name: "Amber" },
  { value: "#D6455D", name: "Red" },
  { value: "#7B5CD6", name: "Violet" },
  { value: "#5C6B7A", name: "Slate" },
] as const;

/** Example form for section 08 of the "Actions and forms" page. */
export function CreateProject(): ReactElement {
  const [values, setValues] = useState<Values>(initial);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [slugEdited, setSlugEdited] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [logo, setLogo] = useState<File | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const idBase = useId();
  const fieldId = (name: FieldName) => `${idBase}-${name}`;

  const errors = useMemo(() => validate(values), [values]);
  const visible = (name: FieldName) => (submitted || touched[name] ? errors[name] : undefined);
  const visibleCount = order.filter((name) => visible(name)).length;

  const set =
    <K extends keyof Values>(key: K) =>
    (value: Values[K]) =>
      setValues((current) => ({ ...current, [key]: value }));
  const touch = (name: FieldName) => () => setTouched((current) => ({ ...current, [name]: true }));

  const suggestedSlug = slugify(values.slug);
  const showSlugFix =
    values.slug !== "" && suggestedSlug !== "" && suggestedSlug !== values.slug && visible("slug");

  useEffect(() => {
    if (status !== "saving") return;
    const timer = window.setTimeout(() => setStatus("saved"), 900);
    return () => window.clearTimeout(timer);
  }, [status]);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) {
      setStatus("idle");
      window.requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setStatus("saving");
  };

  const reset = () => {
    setValues(initial);
    setTouched({});
    setSubmitted(false);
    setSlugEdited(false);
    setStatus("idle");
    setLogo(null);
    setLogoError(null);
  };

  const errorList = order.filter((name) => errors[name]);

  return (
    <form
      ref={formRef}
      className="pg-card pg-flush cp-form"
      aria-labelledby={`${idBase}-title`}
      noValidate
      onSubmit={submit}
      onReset={reset}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          event.preventDefault();
          formRef.current?.requestSubmit();
        }
      }}
    >
      <div className="cp-head">
        <h3 id={`${idBase}-title`} className="pg-text-lg">
          Create project
        </h3>
        <p className="pg-muted pg-text-xs">
          Fields marked with an asterisk are required. Errors appear when you leave a field.
        </p>
      </div>
      <div className="cp-body">
        {submitted && errorList.length > 0 ? (
          <div ref={summaryRef} className="cp-summary" role="alert" tabIndex={-1}>
            <span className="pg-inline pg-strong">
              <Icon name="alert" stroke={2.25} />
              {errorList.length === 1
                ? "1 field needs attention"
                : `${errorList.length} fields need attention`}
            </span>
            <ul>
              {errorList.map((name) => (
                <li key={name}>
                  <a
                    href={`#${fieldId(name)}`}
                    onClick={(event) => {
                      event.preventDefault();
                      const target = document.getElementById(fieldId(name));
                      const focusable =
                        target instanceof HTMLInputElement
                          ? target
                          : target?.querySelector<HTMLElement>("input:not([type=hidden])");
                      focusable?.focus();
                    }}
                  >
                    {labels[name]}: {errors[name]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {status === "saved" ? (
          <div className="cp-success" role="status">
            <Icon name="check" stroke={2.5} />
            Project “{values.name}” created at tessera.app/{values.slug}.
          </div>
        ) : null}

        <fieldset className="cp-group">
          <legend>Basics</legend>
          <Field
            label="Project name"
            required
            maxLength={60}
            error={visible("name")}
            controlId={fieldId("name")}
          >
            <TextField
              name="name"
              value={values.name}
              autoComplete="off"
              placeholder="Q4 revenue dashboard"
              onValueChange={(name) => {
                setValues((current) => ({
                  ...current,
                  name,
                  slug: slugEdited ? current.slug : slugify(name),
                }));
              }}
              onBlur={touch("name")}
            />
          </Field>
          <Field
            label="Project URL"
            required
            description="Lowercase letters, numbers and hyphens."
            error={visible("slug")}
            controlId={fieldId("slug")}
          >
            <TextField
              name="slug"
              value={values.slug}
              startAddon={<span className="pg-mono">tessera.app/</span>}
              inputClassName="pg-mono"
              onValueChange={(slug) => {
                setSlugEdited(true);
                set("slug")(slug);
              }}
              onBlur={touch("slug")}
            />
          </Field>
          {showSlugFix ? (
            <div className="cp-fix">
              <span className="pg-text-xs pg-muted">
                Did you mean <span className="pg-mono">{suggestedSlug}</span>?
              </span>
              <Button size="sm" variant="link" onClick={() => set("slug")(suggestedSlug)}>
                Use “{suggestedSlug}”
              </Button>
            </div>
          ) : null}
          <Field label="Description" optional maxLength={280} counter>
            <Textarea
              name="description"
              value={values.description}
              onValueChange={set("description")}
              placeholder="What will the team track here?"
            />
          </Field>
        </fieldset>

        <fieldset className="cp-group">
          <legend>Plan and billing</legend>
          <RadioCards
            id={fieldId("plan")}
            label="Plan"
            required
            name="plan"
            columns={3}
            value={values.plan}
            onValueChange={(plan) => {
              set("plan")(plan);
              touch("plan")();
            }}
            error={visible("plan")}
            invalid={Boolean(visible("plan"))}
          >
            <RadioCards.Item value="starter" label="Starter" description="3 members, 1 project">
              <span className="af-num">€0</span>
            </RadioCards.Item>
            <RadioCards.Item value="team" label="Team" description="Unlimited projects, audit log">
              <span className="af-num">€12 / seat</span>
            </RadioCards.Item>
            <RadioCards.Item value="business" label="Business" description="SAML SSO, approvals">
              <span className="af-num">€29 / seat</span>
            </RadioCards.Item>
          </RadioCards>
          <div className="pg-grid-2 pg-align-start">
            <Field
              label="Monthly budget"
              required
              description="Formatted in złoty when you leave the field."
              error={visible("budget")}
              controlId={fieldId("budget")}
            >
              <NumberField
                name="budget"
                value={values.budget}
                onValueChange={set("budget")}
                onBlur={touch("budget")}
                min={0}
                max={500000}
                step={100}
                locale="pl-PL"
                formatOptions={{ style: "currency", currency: "PLN", useGrouping: "always" }}
                decrementLabel="Decrease by 100"
                incrementLabel="Increase by 100"
              />
            </Field>
            <Field
              label="Billing email"
              required
              error={visible("email")}
              controlId={fieldId("email")}
            >
              <TextField
                name="email"
                type="email"
                autoComplete="email"
                value={values.email}
                prefix={<Icon name="mail" />}
                onValueChange={set("email")}
                onBlur={touch("email")}
              />
            </Field>
          </div>
          <Field
            label="Alert at"
            description={`Email the billing contact at ${values.alertAt[0]}% of the budget.`}
          >
            <Slider
              name="alertAt"
              min={50}
              max={100}
              step={5}
              value={values.alertAt}
              onValueChange={set("alertAt")}
              getValueText={(value) => `${value}%`}
              marks={[50, 75, 100].map((value) => ({ value, label: `${value}%` }))}
            />
          </Field>
        </fieldset>

        <fieldset className="cp-group">
          <legend>Appearance and access</legend>
          <div className="pg-grid-2 pg-align-start">
            <div className="pg-stack-sm">
              <span className="ts-field-label" id={`${idBase}-color`}>
                Project colour
              </span>
              <ColorPicker.Root
                aria-labelledby={`${idBase}-color`}
                name="color"
                value={values.color}
                onValueChange={set("color")}
                className="cp-color"
              >
                <ColorPicker.Swatches swatches={swatches} />
                <ColorPicker.HexInput />
              </ColorPicker.Root>
            </div>
            <FileDrop.Root
              accept="image/png,image/svg+xml"
              maxSize={1_000_000}
              name="logo"
              onFilesAdded={(accepted, rejected) => {
                setLogo(accepted[0] ?? null);
                setLogoError(rejected.length > 0 ? "Use a PNG or SVG file up to 1 MB." : null);
              }}
              invalid={logoError !== null}
            >
              <span className="ts-field-label">
                Logo <span className="ts-field-hint">Optional</span>
              </span>
              <FileDrop.Zone className="cp-logo">
                {({ dragging }) => (
                  <>
                    <Icon name="upload" />
                    <span className="pg-text-xs">
                      {dragging ? "Release to upload" : "Drop a PNG or SVG, or browse"}
                    </span>
                  </>
                )}
              </FileDrop.Zone>
              {logo ? (
                <FileDrop.List>
                  <FileDrop.Item
                    name={logo.name}
                    size={logo.size}
                    status="done"
                    locale="en-GB"
                    onRemove={() => setLogo(null)}
                  />
                </FileDrop.List>
              ) : null}
              {logoError ? (
                <span className="cp-inline-error" role="alert">
                  {logoError}
                </span>
              ) : null}
            </FileDrop.Root>
          </div>
          <Switch
            name="private"
            label="Private project"
            description="Only invited members can see it."
            checked={values.isPrivate}
            onCheckedChange={set("isPrivate")}
          />
          <CheckboxGroup
            label="Invite teams"
            name="invite"
            orientation="horizontal"
            value={values.invite}
            onValueChange={set("invite")}
          >
            <Checkbox value="design" label="Design" />
            <Checkbox value="engineering" label="Engineering" />
            <Checkbox value="finance" label="Finance" />
            <Checkbox value="support" label="Support" />
          </CheckboxGroup>
        </fieldset>
      </div>
      <div className="cp-footer">
        <span className="pg-text-xs pg-muted" aria-live="polite">
          {visibleCount > 0 ? (
            <span className="cp-footer-errors">
              <Icon name="alert" size="14px" />
              {visibleCount === 1 ? "1 error" : `${visibleCount} errors`}
            </span>
          ) : (
            <>
              <kbd className="ts-kbd">⌘</kbd> <kbd className="ts-kbd">↵</kbd> to create
            </>
          )}
        </span>
        <div className="pg-inline">
          <Button type="reset" variant="ghost">
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={status === "saving"}>
            Create project
          </Button>
        </div>
      </div>
    </form>
  );
}
