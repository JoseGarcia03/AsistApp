"use client";

import { useMemo, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import { feedback } from "@/lib/helpers/feedback-toast";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import type { MatriculaCreateInput } from "@/lib/schemas/matricula-form-schema";
import { createMatriculaAction } from "@/features/matriculas/actions/create-matricula";
import type { MatriculaCreateDialogOptions } from "@/features/matriculas/types";
import MatriculaCreateForm from "./matricula-create-form";

interface MatriculaCreateDialogProps {
  isSuperAdmin: boolean;
  options: MatriculaCreateDialogOptions;
  lockedInstitutionId?: string;
  lockedGroupId?: string;
}

type DialogState = {
  serverError?: string;
  fieldErrors?: Record<string, string[]>;
};

export default function MatriculaCreateDialog({
  isSuperAdmin,
  options,
  lockedInstitutionId,
  lockedGroupId,
}: MatriculaCreateDialogProps) {
  const dialog = useDialogParam("matricular");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({});

  const title = lockedGroupId ? "Matricular alumnos en el grupo" : "Matricular alumnos";

  const description = useMemo(
    () =>
      "Selecciona grupo, ano y los alumnos disponibles para registrar la matricula masiva",
    [],
  );

  function handleOpenChange(open: boolean) {
    if (!open) setState({});
    dialog.setOpen(open);
  }

  async function handleSubmit(data: MatriculaCreateInput) {
    setIsSubmitting(true);
    try {
      const result = await createMatriculaAction(data);

      if (!result.success) {
        setState({ serverError: result.error, fieldErrors: result.fieldErrors });
        return;
      }

      if (result.successCount === 0) {
        const summary =
          result.errors.length > 0
            ? result.errors.slice(0, 3).map((item) => `- ${item.reason}`).join("\n")
            : "No se pudo crear ninguna matricula";

        setState({
          serverError: `No se creo ninguna matricula.\n${summary}`,
        });
        return;
      }

      if (result.errors.length === 0) {
        feedback.success(`Se crearon ${result.successCount} matricula(s)`);
      } else {
        feedback.warning(
          `Matriculacion parcial: ${result.successCount} creada(s), ${result.errors.length} con error`,
        );
      }

      dialog.close();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
      <FormDialog
      open={dialog.isOpen}
      onOpenChange={handleOpenChange}
      title={title}
      description={description}
      footer={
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
            form="matricula-create-form"
            className="btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Procesando..." : "Matricular"}
          </button>
        </>
      }
    >
      {state.serverError && (
        <div
          role="alert"
          className="mb-4 whitespace-pre-line rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text"
        >
          {state.serverError}
        </div>
      )}

      <MatriculaCreateForm
        key={dialog.isOpen ? "open" : "closed"}
        isSuperAdmin={isSuperAdmin}
        options={options}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit}
        serverFieldErrors={state.fieldErrors}
        lockedInstitutionId={lockedInstitutionId}
        lockedGroupId={lockedGroupId}
      />
    </FormDialog>
  );
}
