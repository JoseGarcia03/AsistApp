"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import AlumnoEditForm from "./alumno-edit-form";
import type { AlumnoUpdateInput } from "@/lib/schemas/alumno-form-schema";
import {
  getAlumnoForEdit,
  updateAlumnoAction,
  type AlumnoForEdit,
} from "../actions/update-alumno";
import AlumnoFormSkeleton from "./alumno-form-skeleton";

type DialogState =
  | { phase: "form"; serverError?: string; fieldErrors?: Record<string, string[]> }
  | { phase: "success" };

interface Props {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
}

export default function AlumnoEditDialog({ isSuperAdmin, instituciones }: Props) {
  const dialog = useDialogParam("editar");
  const alumnoId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alumno, setAlumno] = useState<AlumnoForEdit | null>(null);
  const [state, setState] = useState<DialogState>({ phase: "form" });

  useEffect(() => {
    if (!dialog.isOpen || !alumnoId) return;

    let cancelled = false;
    setLoading(true);
    setState({ phase: "form" });
    setAlumno(null);

    getAlumnoForEdit(alumnoId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        setAlumno(res.alumno);
      } else {
        setState({ phase: "form", serverError: res.error });
      }
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [dialog.isOpen, alumnoId]);

  async function handleSubmit(data: AlumnoUpdateInput) {
    if (!alumnoId) return;

    setIsSubmitting(true);
    const result = await updateAlumnoAction(alumnoId, data);

    if (result.success) {
      setState({ phase: "success" });
      toast.success("Alumno actualizado", {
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
          form="alumno-edit-form"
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
        style={{ backgroundColor: "var(--color-asistio-solid)", border: "none" }}
        disabled
      >
        ✓ Actualizado
      </button>
    );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Editar alumno"
      description={state.phase === "success" ? "Cambios aplicados" : "Ajusta los datos del alumno"}
      footer={footer}
    >
      {state.phase === "success" ? (
        <div className="flex flex-col items-center justify-center py-12 animate-in fade-in zoom-in duration-300">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: "var(--color-asistio-bg)", color: "var(--color-asistio-text)" }}
          >
            <Check className="h-6 w-6" strokeWidth={3} />
          </div>
          <p className="text-[14px] font-medium text-(--color-text-default)">¡Actualización exitosa!</p>
          <p className="text-[12px] text-text-muted mt-1">Cerrando ventana...</p>
        </div>
      ) : loading ? (
        <AlumnoFormSkeleton />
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
          {alumno && (
            <AlumnoEditForm
              alumno={alumno}
              isSuperAdmin={isSuperAdmin}
              instituciones={instituciones}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              serverFieldErrors={state.phase === "form" ? state.fieldErrors : undefined}
            />
          )}
        </>
      )}
    </FormDialog>
  );
}
