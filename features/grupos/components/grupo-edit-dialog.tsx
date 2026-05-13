"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import GrupoEditForm from "./grupo-edit-form";
import type { GrupoUpdateInput } from "@/lib/schemas/grupo-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { updateGrupoAction } from "../actions/update-grupo";
import { feedback } from "@/lib/helpers/feedback-toast";
import type { GrupoConRelaciones } from "../types";
import GrupoFormSkeleton from "./grupo-form-skeleton";

interface GrupoEditDialogProps {
  grupos: GrupoConRelaciones[];
  profesores: { id: string; name: string; lastname: string }[];
}

type DialogState = {
  serverError?: string;
  fieldErrors?: Record<string, string[]>;
};

export default function GrupoEditDialog({
  grupos,
  profesores,
}: GrupoEditDialogProps) {
  const dialog = useDialogParam("editar");
  const grupoId = dialog.value;
  const grupo = grupos.find((g) => g.id === grupoId) ?? null;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({});

  useEffect(() => {
    if (dialog.isOpen) setState({});
  }, [dialog.isOpen]);

  async function handleSubmit(data: GrupoUpdateInput) {
    if (!grupoId) return;
    setIsSubmitting(true);
    try {
      const result = await updateGrupoAction(grupoId, data);
      if (result.success) {
        feedback.success("Grupo actualizado");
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
        form="grupo-edit-form"
        className="btn-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Guardando..." : "Guardar cambios"}
      </button>
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Editar grupo"
      description="Modifica los datos del grupo"
      footer={grupo ? footer : undefined}
    >
      {!grupo ? (
        <GrupoFormSkeleton />
      ) : (
        <>
          {state.serverError && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text"
            >
              {state.serverError}
            </div>
          )}
          <GrupoEditForm
            grupo={grupo}
            profesores={profesores}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            serverFieldErrors={state.fieldErrors}
          />
        </>
      )}
    </FormDialog>
  );
}
