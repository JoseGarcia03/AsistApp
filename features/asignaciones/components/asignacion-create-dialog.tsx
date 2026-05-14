"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import AsignacionCreateForm, { type AsignacionFormOptions } from "./asignacion-create-form";
import type { AsignacionCreateInput } from "@/lib/schemas/asignacion-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { createAsignacionAction } from "../actions/create-asignacion";
import { feedback } from "@/lib/helpers/feedback-toast";

interface Props {
  isSuperAdmin: boolean;
  options: AsignacionFormOptions;
}

type DialogState = { serverError?: string; fieldErrors?: Record<string, string[]> };

export default function AsignacionCreateDialog({ isSuperAdmin, options }: Props) {
  const dialog = useDialogParam("nuevo");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({});

  useEffect(() => {
    if (dialog.isOpen) setState({});
  }, [dialog.isOpen]);

  async function handleSubmit(data: AsignacionCreateInput) {
    setIsSubmitting(true);
    try {
      const result = await createAsignacionAction(data);
      if (result.success) {
        feedback.success("Asignación creada");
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
      title="Nueva asignación"
      description="Define el profesor, materia, grupo y año escolar"
      footer={
        <>
          <button type="button" onClick={dialog.close} className="btn-secondary" disabled={isSubmitting}>
            Cancelar
          </button>
          <button type="submit" form="asignacion-create-form" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? "Guardando..." : "Crear asignación"}
          </button>
        </>
      }
    >
      {state.serverError && (
        <div role="alert" className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text">
          {state.serverError}
        </div>
      )}
      <AsignacionCreateForm
        isSuperAdmin={isSuperAdmin}
        options={options}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        serverFieldErrors={state.fieldErrors}
      />
    </FormDialog>
  );
}
