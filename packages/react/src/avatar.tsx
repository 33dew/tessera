"use client";

import { useIsomorphicLayoutEffect } from "@tesseraui/core";
import {
  Children,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  useState,
} from "react";
import { cx } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { Popover } from "./popover.tsx";

export type AvatarSize = "2xs" | "xs" | "sm" | "md" | "lg" | "xl";
export type AvatarStatus = "online" | "away" | "busy" | "offline";

/** Texts of `Avatar` and `AvatarGroup`, for translation. */
export interface AvatarLabels {
  status: Record<AvatarStatus, string>;
  unknown: string;
  /** Name of the “+N” button. */
  more: (count: number) => string;
}

const defaultLabels: AvatarLabels = {
  status: { online: "Online", away: "Away", busy: "Do not disturb", offline: "Offline" },
  unknown: "Unknown user",
  more: (count) => `Show ${count} more ${count === 1 ? "person" : "people"}`,
};

/** Initials of a name: the first letters of the first and last word, such as `MK`. */
export function getInitials(name: string, max = 2): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "";
  const letters =
    words.length === 1 || max === 1 ? [words[0]] : [words[0], words[words.length - 1]];
  return letters
    .map((word) => Array.from(word ?? "")[0] ?? "")
    .join("")
    .slice(0, max)
    .toLocaleUpperCase();
}

/** A stable colour slot 1–8 (`--ts-data-1` … `--ts-data-8`) for an ID, from a string hash. */
export function getAvatarColor(key: string): number {
  let hash = 0;
  for (const character of key) hash = (Math.imul(hash, 31) + (character.codePointAt(0) ?? 0)) | 0;
  return (Math.abs(hash) % 8) + 1;
}

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Image URL. Initials, then a person icon, show while it loads or when it fails. */
  src?: string;
  /** The person's name: the accessible name, the initials and the colour key. */
  name?: string;
  /** Stable ID for the initials colour, so it does not change when the name is edited. */
  colorKey?: string;
  size?: AvatarSize;
  /** Presence dot. Each status has its own shape, and its name is added to the accessible name. */
  status?: AvatarStatus;
  /** Hide from assistive technology when the name is already next to the avatar. */
  decorative?: boolean;
  labels?: Partial<AvatarLabels>;
  ref?: Ref<HTMLSpanElement>;
}

type ImageState = "idle" | "loading" | "loaded" | "error";

function useImageState(src: string | undefined): ImageState {
  const [state, setState] = useState<ImageState>(src ? "loading" : "idle");
  useIsomorphicLayoutEffect(() => {
    if (!src) {
      setState("idle");
      return;
    }
    let active = true;
    setState("loading");
    const image = new Image();
    image.onload = () => {
      if (active) setState("loaded");
    };
    image.onerror = () => {
      if (active) setState("error");
    };
    image.src = src;
    if (image.complete && image.naturalWidth > 0) setState("loaded");
    return () => {
      active = false;
    };
  }, [src]);
  return state;
}

/**
 * A person: their photo, else initials on a colour picked by a hash of their ID, else a person
 * icon. An optional presence dot differs in shape as well as colour and is announced in words.
 *
 * @example
 * <Avatar name="Ola Nowak" src="/ola.jpg" status="online" />
 */
export function Avatar({
  src,
  name,
  colorKey,
  size = "md",
  status,
  decorative = false,
  labels: labelsProp,
  className,
  ...props
}: AvatarProps): ReactElement {
  const labels = { ...defaultLabels, ...labelsProp };
  const image = useImageState(src);
  const initials = name ? getInitials(name, size === "2xs" ? 1 : 2) : "";
  const fallback = initials === "" ? "icon" : "initials";
  const shown = image === "loaded" ? "image" : fallback;
  const label = [name ?? labels.unknown, status ? labels.status[status] : null]
    .filter(Boolean)
    .join(", ");
  return (
    <span
      role="img"
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      className={cx("ts-avatar", className)}
      data-size={size}
      data-fallback={shown}
      data-color={shown === "initials" ? getAvatarColor(colorKey ?? name ?? "") : undefined}
      data-status={status}
      {...props}
    >
      <span className="ts-avatar-inner">
        {shown === "image" ? (
          <img className="ts-avatar-image" src={src} alt="" />
        ) : shown === "initials" ? (
          <span className="ts-avatar-initials" aria-hidden="true">
            {initials}
          </span>
        ) : (
          <Icon name="user" className="ts-avatar-icon" strokeWidth={2} />
        )}
      </span>
      {status === undefined ? null : <span className="ts-avatar-status" aria-hidden="true" />}
    </span>
  );
}

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** `Avatar` elements. Each needs a `name`, which the overflow popover lists. */
  children: ReactNode;
  /** Faces shown before “+N”. Defaults to 4. */
  max?: number;
  /** Size of every avatar in the group. */
  size?: AvatarSize;
  /** Name of the group, such as “Project members: 9 people”. */
  "aria-label": string;
  labels?: Partial<AvatarLabels>;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Overlapping avatars with a 2px surface ring. After `max` faces a “+N” button opens a popover
 * that lists everyone who is hidden.
 *
 * @example
 * <AvatarGroup aria-label="Reviewers: 9 people" size="sm">
 *   {people.map((person) => <Avatar key={person.id} name={person.name} colorKey={person.id} />)}
 * </AvatarGroup>
 */
export function AvatarGroup({
  children,
  max = 4,
  size = "md",
  labels: labelsProp,
  className,
  ...props
}: AvatarGroupProps): ReactElement {
  const labels = { ...defaultLabels, ...labelsProp };
  const items = Children.toArray(children).filter(isValidElement<AvatarProps>);
  const visible = items.length > max ? items.slice(0, max) : items;
  const hidden = items.slice(visible.length);
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset adds form semantics the group does not need
    <div role="group" className={cx("ts-avatar-group", className)} data-size={size} {...props}>
      {visible.map((item) => (
        <Avatar key={item.key} {...item.props} size={size} />
      ))}
      {hidden.length === 0 ? null : (
        <Popover.Root>
          <Popover.Trigger
            className="ts-avatar ts-avatar-more"
            data-size={size}
            aria-label={labels.more(hidden.length)}
          >
            <span className="ts-avatar-inner">+{hidden.length}</span>
          </Popover.Trigger>
          <Popover.Content
            side="bottom"
            align="start"
            className="ts-avatar-list"
            aria-label={props["aria-label"]}
          >
            <ul>
              {hidden.map((item) => (
                <li key={item.key}>
                  <Avatar {...item.props} size="xs" decorative />
                  <span>{item.props.name ?? labels.unknown}</span>
                </li>
              ))}
            </ul>
          </Popover.Content>
        </Popover.Root>
      )}
    </div>
  );
}
