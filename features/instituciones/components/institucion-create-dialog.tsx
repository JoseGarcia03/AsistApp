"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import InstitucionCreateForm from "./institucion-create-form";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { createInstitutionAction } from "../actions/create-institution";
import type { InstitutionCreateInput } from "@/lib/schemas/institution-form-schema";

export default function InstitucionCreateDialog() {
  const dialog = useDialogParam("nuevo");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[]> | undefined
  >();

  // Reset al abrir
  useEffect(() => {
    if (dialog.isOpen) {
      setIsSubmitting(false);
      setServerError("");
      setFieldErrors(undefined);
    }
  }, [dialog.isOpen]);

  async function handleSubmit(data: InstitutionCreateInput) {
    setIsSubmitting(true);
    setServerError("");
    setFieldErrors(undefined);

    const result = await createInstitutionAction(data);

    if (result.success) {
      dialog.close();
    } else {
      setServerError(result.error ?? "Error desconocido");
      setFieldErrors(result.fieldErrors);
    }

    setIsSubmitting(false);
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      setTimeout(() => {
        setIsSubmitting(false);
        setServerError("");
        setFieldErrors(undefined);
      }, 200);
    }
    dialog.setOpen(open);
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
        form="institucion-create-form"
        className="btn-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Guardando..." : "Crear institución"}
      </button>
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={handleOpenChange}
      title="Nueva institución"
      description="Crea una institución vacía. Luego podrás asignarle un administrador desde la sección de usuarios."
      footer={footer}
    >
      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text"
        >
          {serverError}
        </div>
      )}
      <InstitucionCreateForm
        onSubmit={handleSubmit}
        onCancel={dialog.close}
        isSubmitting={isSubmitting}
        serverFieldErrors={fieldErrors}
      />
    </FormDialog>
  );
}
