"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import Skeleton from "@/components/ui/skeleton";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { getAlumnoImpact, type AlumnoImpact } from "../actions/get-alumno-impact";
import { deleteAlumnoAction } from "../actions/delete-alumno";
import { feedback } from "@/lib/helpers/feedback-toast";

type DialogState =
  | { phase: "confirm"; impacto: AlumnoImpact; bloqueado: boolean }
  | { phase: "error"; message: string };

export default function AlumnoDeleteDialog() {
  const dialog = useDialogParam("eliminar");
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
        setState({
          phase: "confirm",
          impacto: res.impacto,
          bloqueado: res.impacto.matriculas > 0 || res.impacto.asistencias > 0,
        });
      } else {
        setState({ phase: "error", message: res.error });
      }
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [dialog.isOpen, alumnoId]);

  async function handleConfirm() {
    if (!alumnoId || state?.phase !== "confirm" || state.bloqueado) return;
    setIsSubmitting(true);
    const result = await deleteAlumnoAction(alumnoId);
    if (result.success) {
      feedback.success("Alumno eliminado");
      dialog.close();
    } else {
      feedback.error(result.error);
    }
    setIsSubmitting(false);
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
      {state?.phase === "confirm" && !state.bloqueado && (
        <button
          type="button"
          onClick={handleConfirm}
          className="btn-primary"
          style={{ backgroundColor: "var(--color-no-asistio-solid)", border: "none" }}
          disabled={isSubmitting}
        >
          <Trash2 size={14} />
          <span>{isSubmitting ? "Eliminando..." : "Eliminar alumno"}</span>
        </button>
      )}
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Eliminar alumno"
      description={
        state?.phase === "confirm"
          ? `¿Estás seguro de que querés eliminar a "${state.impacto.name}"?`
          : undefined
      }
      footer={footer}
    >
      {loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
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
        state.bloqueado ? (
          <div
            className="flex items-start gap-3 rounded-md border px-3 py-2 text-[13px]"
            style={{
              backgroundColor: "var(--color-no-asistio-bg)",
              color: "var(--color-no-asistio-text)",
              borderColor: "var(--color-no-asistio-border)",
            }}
          >
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium mb-1">No se puede eliminar este alumno</p>
              <ul className="list-disc list-inside space-y-0.5">
                {state.impacto.matriculas > 0 && (
                  <li>{state.impacto.matriculas} matrícula{state.impacto.matriculas !== 1 ? "s" : ""} registrada{state.impacto.matriculas !== 1 ? "s" : ""}</li>
                )}
                {state.impacto.asistencias > 0 && (
                  <li>{state.impacto.asistencias} registro{state.impacto.asistencias !== 1 ? "s" : ""} de asistencia</li>
                )}
              </ul>
              <p className="mt-2">Si ya no está activo, podés desactivarlo en lugar de eliminarlo.</p>
            </div>
          </div>
        ) : (
          <div
            className="flex items-start gap-3 rounded-md border px-3 py-2 text-[13px]"
            style={{
              backgroundColor: "var(--color-retardo-bg)",
              color: "var(--color-retardo-text)",
              borderColor: "var(--color-retardo-border)",
            }}
          >
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <p>Esta acción no se puede deshacer. El alumno será eliminado permanentemente.</p>
          </div>
        )
      ) : null}
    </FormDialog>
  );
}
