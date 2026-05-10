"use client";

import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import UsuarioCreateForm from "./usuario-create-form";
import type { UsuarioCreateInput } from "@/lib/schemas/usuario-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { createUsuarioAction } from "../services/create-usuario";

interface UsuarioCreateDialogProps {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
}

type DialogState =
  | {
      phase: "form";
      serverError?: string;
      fieldErrors?: Record<string, string[]>;
    }
  | { phase: "success"; password: string };

export default function UsuarioCreateDialog({
  isSuperAdmin,
  instituciones,
}: UsuarioCreateDialogProps) {
  const dialog = useDialogParam("nuevo");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({ phase: "form" });
  const [copied, setCopied] = useState(false);

  // Reset al abrir/cerrar
  function handleOpenChange(open: boolean) {
    if (!open) {
      // Al cerrar, esperamos antes de resetear para que la animación de cierre se vea bien
      setTimeout(() => {
        setState({ phase: "form" });
        setCopied(false);
      }, 200);
    }
    dialog.setOpen(open);
  }

  async function handleSubmit(data: UsuarioCreateInput) {
    setIsSubmitting(true);

    try {
      const result = await createUsuarioAction(data);

      if (result.success) {
        setState({ phase: "success", password: result.password });
      } else {
        setState({
          phase: "form",
          serverError: result.error,
          fieldErrors: result.fieldErrors,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopy(password: string) {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API no disponible (raro pero puede pasar)
    }
  }

  // Footer cambia según el phase
  const footer =
    state.phase === "form" ? (
      <>
        <button
          type="button"
          onClick={dialog.close}
          className="btn-secondary"
          disabled={isSubmitting}
        >
          Cancelar
        </button>
        <button
          type="submit"
          form="usuario-create-form"
          className="btn-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Guardando..." : "Crear usuario"}
        </button>
      </>
    ) : (
      <button type="button" onClick={dialog.close} className="btn-primary">
        Entendido
      </button>
    );

  useEffect(() => {
    if (dialog.isOpen) {
      setState({ phase: "form" });
      setCopied(false);
    }
  }, [dialog.isOpen]);

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={handleOpenChange}
      title={state.phase === "form" ? "Nuevo usuario" : "Usuario creado"}
      description={
        state.phase === "form"
          ? "Completa los datos para crear el usuario"
          : "Comparte la contraseña temporal con el nuevo usuario"
      }
      footer={footer}
    >
      {state.phase === "form" ? (
        <>
          {state.serverError && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text"
            >
              {state.serverError}
            </div>
          )}
          <UsuarioCreateForm
            isSuperAdmin={isSuperAdmin}
            instituciones={instituciones}
            onSubmit={handleSubmit}
            onCancel={dialog.close}
            isSubmitting={isSubmitting}
            serverFieldErrors={state.fieldErrors}
          />
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <div
            role="alert"
            className="rounded-md border border-asistio-border bg-asistio-bg px-3 py-2 text-sm text-asistio-text"
          >
            Usuario creado exitosamente
          </div>

          <div>
            <p className="mb-2 text-sm text-text-secondary">
              Contraseña temporal:
            </p>
            <div className="flex items-center gap-2 rounded-md border border-border-default bg-bg-subtle px-3 py-2">
              <code className="selectable flex-1 font-mono text-sm text-text-default">
                {state.password}
              </code>
              <button
                type="button"
                onClick={() => handleCopy(state.password)}
                className="btn-ghost"
                aria-label="Copiar contraseña"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? "Copiado" : "Copiar"}</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-text-muted">
            Esta contraseña solo se muestra una vez. El usuario podrá cambiarla
            después de iniciar sesión.
          </p>
        </div>
      )}
    </FormDialog>
  );
}
