"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import InstitucionEditForm from "./institucion-edit-form";
import {
  getInstitutionForEdit,
  updateInstitutionAction,
  type InstitutionForEdit,
} from "../actions/update-institution";
import Skeleton from "@/components/ui/skeleton";
import { Check } from "lucide-react";

type DialogState =
  | {
      phase: "form";
      serverError?: string;
      fieldErrors?: Record<string, string[]>;
    }
  | { phase: "success" };

export default function InstitucionEditDialog() {
  const dialog = useDialogParam("editar");
  const institutionId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [institution, setInstitution] = useState<InstitutionForEdit | null>(
    null,
  );
  const [state, setState] = useState<DialogState>({ phase: "form" });

  useEffect(() => {
    if (!dialog.isOpen || !institutionId) return;

    let cancelled = false;
    setLoading(true);
    setState({ phase: "form" });
    setInstitution(null);

    getInstitutionForEdit(institutionId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        setInstitution(res.institution);
      } else {
        setState({ phase: "form", serverError: res.error });
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [dialog.isOpen, institutionId]);

  async function handleSubmit(data: {
    name: string;
    email?: string | "";
    phone?: string | "";
    active: boolean;
  }) {
    if (!institutionId) return;

    setIsSubmitting(true);
    const result = await updateInstitutionAction(institutionId, data);

    if (result.success) {
      setState({ phase: "success" });

      toast.success("Institución actualizada", {
        description: `Los cambios en ${data.name} se guardaron.`,
      });

      setTimeout(() => {
        dialog.close();
        setIsSubmitting(false);
      }, 1000);
    } else {
      setState({
        phase: "form",
        serverError: result.error,
        fieldErrors: result.fieldErrors,
      });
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
          form="institucion-edit-form"
          className="btn-primary"
          disabled={isSubmitting || loading}
        >
          {isSubmitting ? "Guardando..." : "Guardar cambios"}
        </button>
      </>
    ) : (
      <button
        type="button"
        className="btn-primary"
        style={{
          backgroundColor: "var(--color-asistio-solid)",
          border: "none",
        }}
        disabled
      >
        ✓ Actualizado
      </button>
    );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Editar institución"
      description={
        state.phase === "success"
          ? "Cambios aplicados"
          : "Ajusta los datos de la institución"
      }
      footer={footer}
    >
      {state.phase === "success" ? (
        <div className="flex flex-col items-center justify-center py-12 animate-in fade-in zoom-in duration-300">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-full"
            style={{
              backgroundColor: "var(--color-asistio-bg)",
              color: "var(--color-asistio-text)",
            }}
          >
            <Check className="h-6 w-6" strokeWidth={3} />
          </div>
          <p className="text-[14px] font-medium text-(--color-text-default)">
            ¡Actualización exitosa!
          </p>
          <p className="text-[12px] text-text-muted mt-1">
            Cerrando ventana...
          </p>
        </div>
      ) : loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
          <Skeleton className="h-9 w-full" />
        </div>
      ) : (
        <>
          {state.phase === "form" && state.serverError && (
            <div
              className="mb-4 rounded-md border px-3 py-2 text-[13px]"
              style={{
                backgroundColor: "var(--color-no-asistio-bg)",
                color: "var(--color-no-asistio-text)",
                borderColor: "var(--color-no-asistio-border)",
              }}
            >
              {state.serverError}
            </div>
          )}

          {institution && (
            <InstitucionEditForm
              institution={institution}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              serverFieldErrors={
                state.phase === "form" ? state.fieldErrors : undefined
              }
            />
          )}
        </>
      )}
    </FormDialog>
  );
}
