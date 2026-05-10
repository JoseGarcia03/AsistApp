"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { ReactNode } from "react";

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export default function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  footer,
  children,
}: FormDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* Overlay (fondo) */}
        <Dialog.Overlay
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm
                     data-[state=open]:animate-in data-[state=open]:fade-in-0
                     data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
        />

        {/* Content (modal en sí) */}
        <Dialog.Content
          className="fixed inset-0 z-50 flex flex-col bg-bg-default
                     sm:left-1/2 sm:top-1/2 sm:inset-auto sm:h-auto sm:max-h-[85vh]
                     sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2
                     sm:rounded-lg sm:border sm:border-border-default sm:shadow-lg
                     data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95
                     data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {/* Header */}
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle px-6 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-base font-semibold text-text-default">
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className="mt-0.5 text-sm text-text-secondary">
                  {description}
                </Dialog.Description>
              )}
            </div>

            <Dialog.Close
              className="shrink-0 rounded-md p-1.5 text-text-muted hover:bg-bg-muted hover:text-text-default"
              aria-label="Cerrar"
            >
              <X size={16} />
            </Dialog.Close>
          </header>

          {/* Body — scrollable si hace falta */}
          <div className="flex-1 min-h-0 overflow-auto px-6 py-4">
            {children}
          </div>

          {/* Footer — fijo abajo si hay */}
          {footer && (
            <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border-subtle px-6 py-3">
              {footer}
            </footer>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
