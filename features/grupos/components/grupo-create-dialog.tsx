"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import GrupoCreateForm from "./grupo-create-form";
import type { GrupoCreateInput } from "@/lib/schemas/grupo-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { createGrupoAction } from "../actions/create-grupo";
import { feedback } from "@/lib/helpers/feedback-toast";

interface GrupoCreateDialogProps {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
  profesores: { id: string; name: string; lastname: string }[];
}

type DialogState = {
  serverError?: string;
  fieldErrors?: Record<string, string[]>;
};

export default function GrupoCreateDialog({
  isSuperAdmin,
  instituciones,
  profesores,
}: GrupoCreateDialogProps) {
  const dialog = useDialogParam("nuevo");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({});

  useEffect(() => {
    if (dialog.isOpen) setState({});
  }, [dialog.isOpen]);

  async function handleSubmit(data: GrupoCreateInput) {
    setIsSubmitting(true);
    try {
      const result = await createGrupoAction(data);
      if (result.success) {
        feedback.success("Grupo creado exitosamente");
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
        form="grupo-create-form"
        className="btn-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Guardando..." : "Crear grupo"}
      </button>
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Nuevo grupo"
      description="Completa los datos para crear el grupo"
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
      <GrupoCreateForm
        isSuperAdmin={isSuperAdmin}
        instituciones={instituciones}
        profesores={profesores}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        serverFieldErrors={state.fieldErrors}
      />
    </FormDialog>
  );
}
