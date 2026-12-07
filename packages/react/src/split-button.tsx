"use client";

import type { ReactElement, ReactNode } from "react";
import { Button, ButtonGroup, type ButtonProps, IconButton } from "./button.tsx";
import { cx } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { Menu, type MenuContentProps } from "./menu.tsx";

export interface SplitButtonProps extends Omit<ButtonProps, "endIcon" | "asChild" | "fullWidth"> {
  /** Accessible name of the menu button, such as “More deploy options”. */
  menuLabel: string;
  /** The menu: `Menu.Item`, `Menu.Separator` and the other menu parts. */
  menu: ReactNode;
  /** Props of the menu content, such as `align` or `className`. */
  menuProps?: Omit<MenuContentProps, "children">;
  /** Controlled open state of the menu. */
  menuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
}

/**
 * A main action joined with a menu button for related actions (Button + Menu).
 *
 * @example
 * <SplitButton
 *   variant="primary"
 *   onClick={deploy}
 *   menuLabel="More deploy options"
 *   menu={<Menu.Item onSelect={deployStaging}>Deploy to staging</Menu.Item>}
 * >
 *   Deploy to production
 * </SplitButton>
 */
export function SplitButton({
  variant = "secondary",
  size,
  disabled,
  menuLabel,
  menu,
  menuProps,
  menuOpen,
  onMenuOpenChange,
  className,
  ...props
}: SplitButtonProps): ReactElement {
  return (
    <ButtonGroup
      className={cx("ts-split-button", className)}
      variant={variant}
      size={size}
      disabled={disabled}
    >
      <Button {...props} />
      <Menu.Root open={menuOpen} onOpenChange={onMenuOpenChange}>
        <Menu.Trigger asChild>
          <IconButton variant={variant} className="ts-split-button-trigger" aria-label={menuLabel}>
            <Icon name="chevronDown" />
          </IconButton>
        </Menu.Trigger>
        <Menu.Content align="end" {...menuProps}>
          {menu}
        </Menu.Content>
      </Menu.Root>
    </ButtonGroup>
  );
}
