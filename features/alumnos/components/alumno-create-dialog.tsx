"use client";

import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import AlumnoCreateForm from "./alumno-create-form";
import type { AlumnoCreateInput } from "@/lib/schemas/alumno-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { createAlumnoAction } from "../actions/create-alumno";

interface Props {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
}

type DialogState =
  | { phase: "form"; serverError?: string; fieldErrors?: Record<string, string[]> }
  | { phase: "success" };

export default function AlumnoCreateDialog({ isSuperAdmin, instituciones }: Props) {
  const dialog = useDialogParam("nuevo");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({ phase: "form" });

  // Reset al abrir/cerrar
  function handleOpenChange(open: boolean) {
    if (!open) {
      // Al cerrar, esperamos antes de resetear para que la animación se vea bien
      setTimeout(() => {
        setState({ phase: "form" });
      }, 200);
    }
    dialog.setOpen(open);
  }

  useEffect(() => {
    if (dialog.isOpen) {
      setState({ phase: "form" });
    }
  }, [dialog.isOpen]);

  async function handleSubmit(data: AlumnoCreateInput) {
    setIsSubmitting(true);
    try {
      const result = await createAlumnoAction(data);
      if (result.success) {
        setState({ phase: "success" });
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
          form="alumno-create-form"
          className="btn-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Guardando..." : "Crear alumno"}
        </button>
      </>
    ) : (
      <button type="button" onClick={dialog.close} className="btn-primary">
        Listo
      </button>
    );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={handleOpenChange}
      title={state.phase === "form" ? "Nuevo alumno" : "Alumno creado"}
      description={
        state.phase === "form"
          ? "Completa los datos para registrar el alumno"
          : undefined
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
          <AlumnoCreateForm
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
            Alumno registrado correctamente
          </div>
          <div
            className="flex items-start gap-3 rounded-md border border-border-subtle bg-bg-subtle px-3 py-2 text-[13px] text-text-secondary"
          >
            <Mail size={14} className="mt-0.5 shrink-0" />
            <p>
              El alumno quedó pendiente de invitación. Cuando implementemos el sistema de
              correos, podrás enviarle un enlace para que defina su contraseña.
            </p>
          </div>
        </div>
      )}
    </FormDialog>
  );
}
