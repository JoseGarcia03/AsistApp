"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import AsignacionEditForm from "./asignacion-edit-form";
import type { AsignacionUpdateInput } from "@/lib/schemas/asignacion-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { updateAsignacionAction } from "../actions/update-asignacion";
import { feedback } from "@/lib/helpers/feedback-toast";
import type { AsignacionConRelaciones } from "../types";
import type { AsignacionFormOptions } from "./asignacion-create-form";

interface Props {
  asignaciones: AsignacionConRelaciones[];
  options: AsignacionFormOptions;
}

type DialogState = { serverError?: string; fieldErrors?: Record<string, string[]> };

export default function AsignacionEditDialog({ asignaciones, options }: Props) {
  const dialog = useDialogParam("editar");
  const asignacionId = dialog.value;
  const asignacion = asignaciones.find((m) => m.id === asignacionId) ?? null;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({});

  useEffect(() => {
    if (dialog.isOpen) setState({});
  }, [dialog.isOpen]);

  async function handleSubmit(data: AsignacionUpdateInput) {
    if (!asignacionId) return;
    setIsSubmitting(true);
    try {
      const result = await updateAsignacionAction(asignacionId, data);
      if (result.success) {
        feedback.success("Asignación actualizada");
        dialog.close();
      } else {
        setState({ serverError: result.error, fieldErrors: result.fieldErrors });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Editar asignación"
      description="Solo se pueden editar asignaciones activas"
      footer={
        asignacion ? (
          <>
            <button type="button" onClick={dialog.close} className="btn-secondary" disabled={isSubmitting}>
              Cancelar
            </button>
            <button type="submit" form="asignacion-edit-form" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? "Guardando..." : "Guardar cambios"}
            </button>
          </>
        ) : undefined
      }
    >
      {!asignacion ? (
        <p className="text-sm text-text-secondary">No se encontró la asignación en esta página.</p>
      ) : (
        <>
          {state.serverError && (
            <div role="alert" className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text">
              {state.serverError}
            </div>
          )}
          <AsignacionEditForm
            asignacion={asignacion}
            options={options}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            serverFieldErrors={state.fieldErrors}
          />
        </>
      )}
    </FormDialog>
  );
}
