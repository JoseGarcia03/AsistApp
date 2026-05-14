"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import AnioCreateForm from "./anio-create-form";
import type { AnioCreateInput } from "@/lib/schemas/anio-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { createAnioAction } from "../actions/create-anio";
import { feedback } from "@/lib/helpers/feedback-toast";

interface AnioCreateDialogProps {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
}

type DialogState = {
  serverError?: string;
  fieldErrors?: Record<string, string[]>;
};

export default function AnioCreateDialog({
  isSuperAdmin,
  instituciones,
}: AnioCreateDialogProps) {
  const dialog = useDialogParam("nuevo");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({});

  useEffect(() => {
    if (dialog.isOpen) setState({});
  }, [dialog.isOpen]);

  async function handleSubmit(data: AnioCreateInput) {
    setIsSubmitting(true);
    try {
      const result = await createAnioAction(data);
      if (result.success) {
        feedback.success("Año escolar creado exitosamente");
        dialog.close();
      } else {
        setState({
          serverError: result.error,
          fieldErrors: result.fieldErrors,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const footer = (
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
        form="anio-create-form"
        className="btn-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Guardando..." : "Crear año escolar"}
      </button>
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Nuevo año escolar"
      description="Completa los datos para crear el año escolar. Se crea inactivo; podés activarlo después."
      footer={footer}
    >
      {state.serverError && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text"
        >
          {state.serverError}
        </div>
      )}
      <AnioCreateForm
        isSuperAdmin={isSuperAdmin}
        instituciones={instituciones}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        serverFieldErrors={state.fieldErrors}
      />
    </FormDialog>
  );
}
