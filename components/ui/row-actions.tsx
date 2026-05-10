"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal, LucideIcon } from "lucide-react";
import { ReactNode } from "react";

interface RowActionsProps {
  children: ReactNode;
  ariaLabel?: string;
}

/**
 * Contenedor del menú contextual con botón "⋯".
 * Hijos esperados: <RowAction />.
 */
export function RowActions({
  children,
  ariaLabel = "Acciones",
}: RowActionsProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-muted hover:bg-bg-muted hover:text-text-default data-[state=open]:bg-bg-muted data-[state=open]:text-text-default"
          aria-label={ariaLabel}
        >
          <MoreHorizontal size={16} />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-40 overflow-hidden rounded-md border border-border-default bg-bg-default p-1 shadow-md"
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

interface RowActionProps {
  icon?: LucideIcon;
  onClick: () => void;
  children: ReactNode;
  variant?: "default" | "danger";
  disabled?: boolean;
}

/**
 * Item individual del menú contextual.
 */
export function RowAction({
  icon: Icon,
  onClick,
  children,
  variant = "default",
  disabled = false,
}: RowActionProps) {
  const variantClass =
    variant === "danger"
      ? "text-no-asistio-text data-[highlighted]:bg-no-asistio-bg"
      : "text-text-default data-[highlighted]:bg-bg-muted";

  return (
    <DropdownMenu.Item
      onSelect={() => {
        if (!disabled) onClick();
      }}
      disabled={disabled}
      className={`flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50 ${variantClass}`}
    >
      {Icon && <Icon size={14} aria-hidden="true" />}
      <span>{children}</span>
    </DropdownMenu.Item>
  );
}
