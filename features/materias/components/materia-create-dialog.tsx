"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import MateriaCreateForm from "./materia-create-form";
import type { MateriaCreateInput } from "@/lib/schemas/materia-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { createMateriaAction } from "../actions/create-materia";
import { feedback } from "@/lib/helpers/feedback-toast";

interface MateriaCreateDialogProps {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
}

type DialogState = {
  serverError?: string;
  fieldErrors?: Record<string, string[]>;
};

export default function MateriaCreateDialog({
  isSuperAdmin,
  instituciones,
}: MateriaCreateDialogProps) {
  const dialog = useDialogParam("nuevo");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({});

  useEffect(() => {
    if (dialog.isOpen) setState({});
  }, [dialog.isOpen]);

  async function handleSubmit(data: MateriaCreateInput) {
    setIsSubmitting(true);
    try {
      const result = await createMateriaAction(data);
      if (result.success) {
        feedback.success("Materia creada exitosamente");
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
        form="materia-create-form"
        className="btn-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Guardando..." : "Crear materia"}
      </button>
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Nueva materia"
      description="Completa los datos para crear la materia"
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
      <MateriaCreateForm
        isSuperAdmin={isSuperAdmin}
        instituciones={instituciones}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        serverFieldErrors={state.fieldErrors}
      />
    </FormDialog>
  );
}
