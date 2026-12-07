"use client";

import {
  composeEventHandlers,
  useCallbackRef,
  useComposedRefs,
  useControllableState,
  useIsomorphicLayoutEffect,
} from "@tesseraui/core";
import { dataCategoryNames, parseHex, themes, toHex } from "@tesseraui/tokens";
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  createContext,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type Ref,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type FormControlProps, useFieldControl } from "./field.tsx";
import { cx, flag } from "./internal/cx.ts";
import { isRtl } from "./internal/direction.ts";
import type { FloatingContentProps } from "./internal/floating.ts";
import { Icon } from "./internal/icons.tsx";
import { clamp } from "./internal/number.ts";
import { useFormReset } from "./internal/use-form-reset.ts";
import { Popover } from "./popover.tsx";

/** Hue 0–360, saturation and value (brightness) 0–100. */
export interface Hsv {
  h: number;
  s: number;
  v: number;
}

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Normalises `#abc`, `abc`, `#aabbcc` or `aabbcc` to `#AABBCC`, or returns `null`. */
export function normalizeHex(input: string): string | null {
  const trimmed = input.trim();
  if (!HEX.test(trimmed)) return null;
  return toHex(parseHex(trimmed));
}

export function hexToHsv(hex: string): Hsv {
  const { r, g, b } = parseHex(hex);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
  }
  return {
    h: (h * 60 + 360) % 360,
    s: max === 0 ? 0 : (delta / max) * 100,
    v: max * 100,
  };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const saturation = s / 100;
  const value = v / 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return value - value * saturation * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return toHex({ r: f(5), g: f(3), b: f(1) });
}

export interface ColorSwatch {
  value: string;
  name: string;
}

/** The categorical data palette (`data-1` … `data-8`) of the light theme, used as default swatches. */
export const defaultSwatches: readonly ColorSwatch[] = themes.light.data.categorical.map(
  (value, index) => ({ value, name: dataCategoryNames[index] ?? value }),
);

interface ColorPickerContextValue {
  hex: string;
  hsv: Hsv;
  setHsv: (hsv: Hsv) => void;
  setHex: (hex: string) => void;
  commit: () => void;
  disabled: boolean;
  readOnly: boolean;
}

const ColorPickerContext = createContext<ColorPickerContextValue | null>(null);

function useColorPicker(part: string): ColorPickerContextValue {
  const context = useContext(ColorPickerContext);
  if (context === null)
    throw new Error(`ColorPicker.${part} must be rendered inside ColorPicker.Root`);
  return context;
}

export interface ColorPickerRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue">,
    Pick<FormControlProps, "disabled" | "readOnly"> {
  /** Controlled colour as `#RRGGBB`. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called when a change is finished: pointer release, key press, hex entry or swatch. */
  onValueCommit?: (value: string) => void;
  /** Name of the hidden input that submits the hex value. */
  name?: string;
  ref?: Ref<HTMLDivElement>;
}

function ColorPickerRoot({
  value: valueProp,
  defaultValue = "#5B43D6",
  onValueChange,
  onValueCommit,
  name,
  disabled = false,
  readOnly = false,
  className,
  style,
  children,
  ref,
  ...props
}: ColorPickerRootProps): ReactElement {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(ref, rootRef);
  const [hex, setHexState] = useControllableState({
    value: valueProp === undefined ? undefined : (normalizeHex(valueProp) ?? valueProp),
    defaultValue: normalizeHex(defaultValue) ?? "#000000",
    onChange: onValueChange,
  });
  const [hsv, setHsvState] = useState<Hsv>(() => hexToHsv(hex));
  const hsvRef = useRef(hsv);
  hsvRef.current = hsv;
  const hexRef = useRef(hex);
  const onCommit = useCallbackRef(onValueCommit);

  useIsomorphicLayoutEffect(() => {
    if (hsvToHex(hsvRef.current) !== hex && normalizeHex(hex)) {
      const next = hexToHsv(hex);
      setHsvState((current) => ({
        h: next.s === 0 || next.v === 0 ? current.h : next.h,
        s: next.v === 0 ? current.s : next.s,
        v: next.v,
      }));
    }
    hexRef.current = hex;
  }, [hex]);

  useFormReset(rootRef, () => {
    const initial = normalizeHex(defaultValue) ?? "#000000";
    setHsvState(hexToHsv(initial));
    setHexState(initial);
  });

  const context = useMemo<ColorPickerContextValue>(
    () => ({
      hex,
      hsv,
      setHsv: (next) => {
        const bounded = {
          h: clamp(next.h, 0, 360),
          s: clamp(next.s, 0, 100),
          v: clamp(next.v, 0, 100),
        };
        setHsvState(bounded);
        const nextHex = hsvToHex(bounded);
        hexRef.current = nextHex;
        setHexState(nextHex);
      },
      setHex: (next) => {
        const normalized = normalizeHex(next);
        if (normalized === null) return;
        setHsvState(hexToHsv(normalized));
        hexRef.current = normalized;
        setHexState(normalized);
      },
      commit: () => onCommit(hexRef.current),
      disabled,
      readOnly,
    }),
    [hex, hsv, setHexState, onCommit, disabled, readOnly],
  );

  return (
    <ColorPickerContext.Provider value={context}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset adds form semantics this group does not need */}
      <div
        role="group"
        className={cx("ts-color-picker", className)}
        data-disabled={flag(disabled)}
        data-readonly={flag(readOnly)}
        style={
          {
            ...style,
            "--ts-color-picker-value": hex,
            "--ts-color-picker-hue": hsvToHex({ h: hsv.h, s: 100, v: 100 }),
          } as CSSProperties
        }
        {...props}
        ref={composedRef}
      >
        {children}
        {name !== undefined ? (
          <input type="hidden" name={name} value={hex} disabled={disabled} />
        ) : null}
      </div>
    </ColorPickerContext.Provider>
  );
}

function usePointerDrag(
  onMove: (x: number, y: number) => void,
  onEnd: () => void,
  enabled: boolean,
) {
  const [dragging, setDragging] = useState(false);
  const update = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.width === 0 ? 0 : clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const y = rect.height === 0 ? 0 : clamp((event.clientY - rect.top) / rect.height, 0, 1);
    onMove(x, y);
  };
  return {
    dragging,
    handlers: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (!enabled || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        event.currentTarget.focus();
        setDragging(true);
        update(event);
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (dragging) update(event);
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        if (!dragging) return;
        event.currentTarget.releasePointerCapture?.(event.pointerId);
        setDragging(false);
        onEnd();
      },
      onPointerCancel: () => setDragging(false),
    },
  };
}

export interface ColorPickerAreaProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/**
 * Saturation (horizontal) and brightness (vertical) as one 2D slider. Left/Right change
 * saturation, Up/Down brightness, by 1% or 10% with Shift; Page Up/Down change brightness by 10%.
 */
function ColorPickerArea({
  className,
  style,
  onKeyDown,
  "aria-label": label = "Saturation and brightness",
  ...props
}: ColorPickerAreaProps): ReactElement {
  const context = useColorPicker("Area");
  const { hsv } = context;
  const interactive = !context.disabled && !context.readOnly;
  const { dragging, handlers } = usePointerDrag(
    (x, y) => context.setHsv({ ...hsv, s: x * 100, v: (1 - y) * 100 }),
    context.commit,
    interactive,
  );
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const amount = event.shiftKey ? 10 : 1;
    const rtl = isRtl(event.currentTarget);
    const right = rtl ? -amount : amount;
    const changes: Record<string, Partial<Hsv>> = {
      ArrowRight: { s: hsv.s + right },
      ArrowLeft: { s: hsv.s - right },
      ArrowUp: { v: hsv.v + amount },
      ArrowDown: { v: hsv.v - amount },
      PageUp: { v: hsv.v + 10 },
      PageDown: { v: hsv.v - 10 },
      Home: { s: 0 },
      End: { s: 100 },
    };
    const change = changes[event.key];
    if (!change) return;
    event.preventDefault();
    context.setHsv({ ...hsv, ...change });
    context.commit();
  };
  return (
    <div
      role="slider"
      tabIndex={context.disabled ? undefined : 0}
      aria-label={label}
      aria-roledescription="2D slider"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(hsv.s)}
      aria-valuetext={`Saturation ${Math.round(hsv.s)}%, brightness ${Math.round(hsv.v)}%`}
      aria-disabled={context.disabled || undefined}
      aria-readonly={context.readOnly || undefined}
      className={cx("ts-color-area", className)}
      data-dragging={flag(dragging)}
      style={
        {
          ...style,
          "--ts-color-area-x": `${hsv.s}%`,
          "--ts-color-area-y": `${100 - hsv.v}%`,
        } as CSSProperties
      }
      {...props}
      {...handlers}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
    >
      <span className="ts-color-area-thumb" aria-hidden="true" />
    </div>
  );
}

/** Hue strip, 0–360°, as a slider: arrows by 1°, Shift by 10°, Home/End to the ends. */
function ColorPickerHue({
  className,
  style,
  onKeyDown,
  "aria-label": label = "Hue",
  ...props
}: ColorPickerAreaProps): ReactElement {
  const context = useColorPicker("Hue");
  const { hsv } = context;
  const interactive = !context.disabled && !context.readOnly;
  const { dragging, handlers } = usePointerDrag(
    (x) => context.setHsv({ ...hsv, h: x * 360 }),
    context.commit,
    interactive,
  );
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const amount = event.shiftKey ? 10 : 1;
    const next: Record<string, number> = {
      ArrowRight: hsv.h + amount,
      ArrowUp: hsv.h + amount,
      ArrowLeft: hsv.h - amount,
      ArrowDown: hsv.h - amount,
      PageUp: hsv.h + 30,
      PageDown: hsv.h - 30,
      Home: 0,
      End: 360,
    };
    const h = next[event.key];
    if (h === undefined) return;
    event.preventDefault();
    context.setHsv({ ...hsv, h });
    context.commit();
  };
  return (
    <div
      role="slider"
      tabIndex={context.disabled ? undefined : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(hsv.h)}
      aria-valuetext={`${Math.round(hsv.h)}°`}
      aria-orientation="horizontal"
      aria-disabled={context.disabled || undefined}
      aria-readonly={context.readOnly || undefined}
      className={cx("ts-color-hue", className)}
      data-dragging={flag(dragging)}
      style={{ ...style, "--ts-color-hue-x": `${(hsv.h / 360) * 100}%` } as CSSProperties}
      {...props}
      {...handlers}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
    >
      <span className="ts-color-hue-thumb" aria-hidden="true" />
    </div>
  );
}

export interface ColorPickerHexInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue"> {
  ref?: Ref<HTMLInputElement>;
}

/** Hex entry: accepts 3 or 6 digits with or without `#`, applies on Enter or blur, reverts if invalid. */
function ColorPickerHexInput({
  className,
  onBlur,
  onKeyDown,
  onChange,
  "aria-label": label = "Hex colour",
  ...props
}: ColorPickerHexInputProps): ReactElement {
  const context = useColorPicker("HexInput");
  const [draft, setDraft] = useState<string | null>(null);
  const apply = () => {
    if (draft === null) return;
    if (normalizeHex(draft) !== null) {
      context.setHex(draft);
      context.commit();
    }
    setDraft(null);
  };
  return (
    <span
      className="ts-input ts-color-hex"
      data-disabled={flag(context.disabled)}
      data-readonly={flag(context.readOnly)}
    >
      <span className="ts-input-slot ts-color-hex-prefix" aria-hidden="true">
        HEX
      </span>
      <input
        className={cx("ts-input-control", "ts-input-mono", className)}
        aria-label={label}
        spellCheck={false}
        autoComplete="off"
        maxLength={7}
        disabled={context.disabled}
        readOnly={context.readOnly}
        value={draft ?? context.hex.slice(1)}
        aria-invalid={draft !== null && normalizeHex(draft) === null ? true : undefined}
        {...props}
        onChange={composeEventHandlers(onChange, (event) => setDraft(event.target.value))}
        onBlur={composeEventHandlers(onBlur, apply)}
        onKeyDown={composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLInputElement>) => {
          if (event.key === "Enter") apply();
          if (event.key === "Escape" && draft !== null) {
            event.preventDefault();
            setDraft(null);
          }
        })}
      />
    </span>
  );
}

/** A square showing the current colour. */
function ColorPickerPreview({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>): ReactElement {
  return <span className={cx("ts-color-preview", className)} aria-hidden="true" {...props} />;
}

export interface ColorPickerSwatchesProps extends HTMLAttributes<HTMLDivElement> {
  /** Preset colours. Defaults to the data palette. */
  swatches?: readonly ColorSwatch[];
  ref?: Ref<HTMLDivElement>;
}

/** Preset colours as toggle buttons; the current one has `aria-pressed` and a ring. */
function ColorPickerSwatches({
  swatches = defaultSwatches,
  className,
  "aria-label": label = "Swatches",
  ...props
}: ColorPickerSwatchesProps): ReactElement {
  const context = useColorPicker("Swatches");
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset brings form semantics and default styles this group does not need
    <div role="group" aria-label={label} className={cx("ts-color-swatches", className)} {...props}>
      {swatches.map((swatch) => {
        const normalized = normalizeHex(swatch.value);
        const pressed = normalized === context.hex;
        return (
          <button
            key={swatch.value}
            type="button"
            className="ts-color-swatch"
            aria-label={swatch.name}
            aria-pressed={pressed}
            disabled={context.disabled}
            data-state={pressed ? "on" : "off"}
            style={{ "--ts-color-swatch": swatch.value } as CSSProperties}
            onClick={() => {
              if (context.readOnly || normalized === null) return;
              context.setHex(normalized);
              context.commit();
            }}
          />
        );
      })}
    </div>
  );
}

interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperConstructor {
  new (): { open: () => Promise<EyeDropperResult> };
}

export interface ColorPickerEyeDropperProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
}

/** Picks a colour from the screen with the EyeDropper API. Renders nothing where it is unsupported. */
function ColorPickerEyeDropper({
  className,
  onClick,
  "aria-label": label = "Pick colour from screen",
  ...props
}: ColorPickerEyeDropperProps): ReactElement | null {
  const context = useColorPicker("EyeDropper");
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported("EyeDropper" in window);
  }, []);
  if (!supported) return null;
  return (
    <button
      type="button"
      className={cx("ts-button", "ts-icon-button", className)}
      data-variant="outline"
      data-size="sm"
      aria-label={label}
      disabled={context.disabled || context.readOnly}
      {...props}
      onClick={composeEventHandlers(onClick, async () => {
        const EyeDropper = (window as unknown as { EyeDropper: EyeDropperConstructor }).EyeDropper;
        try {
          const result = await new EyeDropper().open();
          context.setHex(result.sRGBHex);
          context.commit();
        } catch {
          return;
        }
      })}
    >
      <span className="ts-button-icon" aria-hidden="true">
        <Icon name="pipette" />
      </span>
    </button>
  );
}

export interface ColorPickerProps extends Omit<ColorPickerRootProps, "children"> {
  /** Preset colours. Defaults to the data palette; pass `[]` to hide them. */
  swatches?: readonly ColorSwatch[];
}

function ColorPickerComposed({
  swatches = defaultSwatches,
  "aria-label": label = "Colour",
  ...props
}: ColorPickerProps): ReactElement {
  return (
    <ColorPickerRoot aria-label={label} {...props}>
      <ColorPickerArea />
      <div className="ts-color-picker-row">
        <ColorPickerEyeDropper />
        <ColorPickerHue />
      </div>
      <div className="ts-color-picker-row">
        <ColorPickerPreview />
        <ColorPickerHexInput />
      </div>
      {swatches.length > 0 ? <ColorPickerSwatches swatches={swatches} /> : null}
    </ColorPickerRoot>
  );
}

/**
 * A colour picker with a saturation/brightness area, a hue strip, hex entry, an eyedropper where
 * supported and swatches. Every part works with the keyboard.
 *
 * @example
 * <ColorPicker aria-label="Project colour" name="color" defaultValue="#2F7FD8" />
 */
export const ColorPicker: typeof ColorPickerComposed & {
  Root: typeof ColorPickerRoot;
  Area: typeof ColorPickerArea;
  Hue: typeof ColorPickerHue;
  HexInput: typeof ColorPickerHexInput;
  Preview: typeof ColorPickerPreview;
  Swatches: typeof ColorPickerSwatches;
  EyeDropper: typeof ColorPickerEyeDropper;
} = Object.assign(ColorPickerComposed, {
  Root: ColorPickerRoot,
  Area: ColorPickerArea,
  Hue: ColorPickerHue,
  HexInput: ColorPickerHexInput,
  Preview: ColorPickerPreview,
  Swatches: ColorPickerSwatches,
  EyeDropper: ColorPickerEyeDropper,
});

export interface ColorPickerPopoverProps
  extends Omit<ColorPickerProps, "aria-labelledby" | "id">,
    Pick<FloatingContentProps, "side" | "align"> {
  /** Id of the trigger button. Taken from the surrounding `Field` when omitted. */
  id?: string;
  /** Controlled open state of the popover. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Accessible name of the popover dialog. */
  dialogLabel?: string;
  /** Class of the trigger button. */
  triggerClassName?: string;
  invalid?: boolean;
  required?: boolean;
}

/**
 * A trigger showing a swatch and the hex value that opens the colour picker in a popover. The
 * value is submitted with `name` even while the popover is closed.
 *
 * @example
 * <Field label="Project colour">
 *   <ColorPickerPopover name="color" defaultValue="#2F7FD8" />
 * </Field>
 */
export function ColorPickerPopover({
  value: valueProp,
  defaultValue = "#5B43D6",
  onValueChange,
  onValueCommit,
  name,
  id,
  disabled,
  readOnly,
  invalid,
  required,
  open,
  defaultOpen,
  onOpenChange,
  side = "bottom",
  align = "start",
  dialogLabel = "Choose colour",
  triggerClassName,
  "aria-label": label = "Colour",
  "aria-describedby": describedBy,
  swatches,
  className,
  ...props
}: ColorPickerPopoverProps): ReactElement {
  const field = useFieldControl(
    { id, disabled, readOnly, invalid, required, "aria-describedby": describedBy },
    "ts-color",
  );
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [hex, setHex] = useControllableState({
    value: valueProp === undefined ? undefined : (normalizeHex(valueProp) ?? valueProp),
    defaultValue: normalizeHex(defaultValue) ?? "#000000",
    onChange: onValueChange,
  });
  useFormReset(triggerRef, () => setHex(normalizeHex(defaultValue) ?? "#000000"));
  const valueId = `${field.id}-value`;
  return (
    <Popover.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <Popover.Trigger
        ref={triggerRef}
        id={field.id}
        className={cx("ts-color-trigger", triggerClassName)}
        disabled={field.disabled}
        aria-label={field.labelledBy ? undefined : `${label}, ${hex}`}
        aria-labelledby={field.labelledBy ? `${field.labelledBy} ${valueId}` : undefined}
        aria-describedby={field.describedBy}
        aria-invalid={field.invalid || undefined}
        aria-required={field.required || undefined}
        data-invalid={flag(field.invalid)}
        data-readonly={flag(field.readOnly)}
      >
        <span
          className="ts-color-trigger-swatch"
          style={{ "--ts-color-swatch": hex } as CSSProperties}
          aria-hidden="true"
        />
        <span id={valueId} className="ts-color-trigger-value">
          {hex}
        </span>
        <Icon name="chevronDown" className="ts-color-trigger-chevron" />
      </Popover.Trigger>
      {name !== undefined ? (
        <input type="hidden" name={name} value={hex} disabled={field.disabled} />
      ) : null}
      <Popover.Content
        side={side}
        align={align}
        aria-label={dialogLabel}
        className={cx("ts-color-popover", className)}
      >
        <ColorPickerComposed
          aria-label={label}
          value={hex}
          onValueChange={setHex}
          onValueCommit={onValueCommit}
          readOnly={field.readOnly}
          swatches={swatches}
          {...props}
        />
      </Popover.Content>
    </Popover.Root>
  );
}
