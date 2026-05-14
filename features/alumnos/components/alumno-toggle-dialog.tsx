"use client";

import { useEffect, useState } from "react";
import { Check, AlertTriangle } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import Skeleton from "@/components/ui/skeleton";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { feedback } from "@/lib/helpers/feedback-toast";
import { getAlumnoImpact, type AlumnoImpact } from "../actions/get-alumno-impact";
import { toggleAlumnoActive } from "../actions/toggle-alumno-active";

type DialogState =
  | { phase: "confirm"; impacto: AlumnoImpact }
  | { phase: "success"; active: boolean }
  | { phase: "error"; message: string };

export default function AlumnoToggleDialog() {
  const dialog = useDialogParam("toggle");
  const alumnoId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState | null>(null);

  useEffect(() => {
    if (!dialog.isOpen || !alumnoId) return;

    let cancelled = false;
    setLoading(true);
    setState(null);

    getAlumnoImpact(alumnoId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        setState({ phase: "confirm", impacto: res.impacto });
      } else {
        setState({ phase: "error", message: res.error });
      }
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [dialog.isOpen, alumnoId]);

  async function handleConfirm() {
    if (!alumnoId || state?.phase !== "confirm") return;

    setIsSubmitting(true);
    const result = await toggleAlumnoActive(alumnoId);

    if (result.success) {
      setState({ phase: "success", active: result.active });
      feedback.success(
        result.active ? "Alumno reactivado" : "Alumno desactivado",
        {
          description: result.active
            ? "El alumno vuelve a estar disponible."
            : "El alumno fue desactivado.",
        },
      );
      setTimeout(() => {
        dialog.close();
        setIsSubmitting(false);
      }, 1000);
    } else {
      feedback.error(result.error);
      setIsSubmitting(false);
    }
  }

  const footer = (
    <>
      {state?.phase === "confirm" && (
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
            type="button"
            onClick={handleConfirm}
            className="btn-primary"
            style={
              state.impacto.active
                ? { backgroundColor: "var(--color-no-asistio-solid)", border: "none" }
                : undefined
            }
            disabled={isSubmitting}
          >
            {isSubmitting ? "Procesando..." : state.impacto.active ? "Desactivar" : "Reactivar"}
          </button>
        </>
      )}
      {state?.phase === "success" && (
        <button
          type="button"
          className="btn-primary"
          style={{ backgroundColor: "var(--color-asistio-solid)", border: "none" }}
          disabled
        >
          <Check size={16} />
          <span>{state.active ? "Reactivado" : "Desactivado"}</span>
        </button>
      )}
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title={
        state?.phase === "confirm"
          ? state.impacto.active ? "Desactivar alumno" : "Reactivar alumno"
          : state?.phase === "success" ? "Operación completada" : "Cargando..."
      }
      description={
        state?.phase === "confirm"
          ? state.impacto.active
            ? `¿Estás seguro de que querés desactivar a ${state.impacto.name}?`
            : `¿Querés reactivar a ${state.impacto.name}?`
          : undefined
      }
      footer={footer}
    >
      {loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ) : state?.phase === "success" ? (
        <div className="flex flex-col items-center justify-center py-12 animate-in fade-in zoom-in duration-300">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: "var(--color-asistio-bg)", color: "var(--color-asistio-text)" }}
          >
            <Check className="h-6 w-6" strokeWidth={3} />
          </div>
          <p className="text-[14px] font-medium text-(--color-text-default)">¡Operación exitosa!</p>
          <p className="text-[12px] text-text-muted mt-1">Cerrando ventana...</p>
        </div>
      ) : state?.phase === "error" ? (
        <div
          className="rounded-md border px-3 py-2 text-[13px]"
          style={{
            backgroundColor: "var(--color-no-asistio-bg)",
            color: "var(--color-no-asistio-text)",
            borderColor: "var(--color-no-asistio-border)",
          }}
        >
          {state.message}
        </div>
      ) : state?.phase === "confirm" ? (
        <div className="flex flex-col gap-4">
          {state.impacto.active && state.impacto.matriculasActivas > 0 && (
            <div
              className="flex items-start gap-3 rounded-md border px-3 py-2 text-[13px]"
              style={{
                backgroundColor: "var(--color-retardo-bg)",
                color: "var(--color-retardo-text)",
                borderColor: "var(--color-retardo-border)",
              }}
            >
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium mb-1">Este alumno tiene {state.impacto.matriculasActivas} matrícula{state.impacto.matriculasActivas !== 1 ? "s" : ""} activa{state.impacto.matriculasActivas !== 1 ? "s" : ""}.</p>
                <p className="text-text-muted">Al desactivarlo dejará de aparecer en los listados de asistencia.</p>
              </div>
            </div>
          )}
          <p className="text-sm text-text-secondary">
            {state.impacto.active
              ? "El alumno dejará de aparecer en los listados activos."
              : "El alumno volverá a estar disponible en el sistema."}
          </p>
        </div>
      ) : null}
    </FormDialog>
  );
}
