"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { getAnioImpact, type AnioImpact } from "../actions/get-anio-impact";
import { deleteAnioAction } from "../actions/delete-anio";
import { feedback } from "@/lib/helpers/feedback-toast";
import Skeleton from "@/components/ui/skeleton";

type DialogState =
  | { phase: "confirm"; impacto: AnioImpact; bloqueado: boolean }
  | { phase: "error"; message: string };

export default function AnioDeleteDialog() {
  const dialog = useDialogParam("eliminar");
  const anioId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState | null>(null);

  useEffect(() => {
    if (!dialog.isOpen || !anioId) return;

    let cancelled = false;
    setLoading(true);
    setState(null);

    getAnioImpact(anioId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        // Bloqueado si tiene CUALQUIER dependencia (assignment o enrollment).
        const bloqueado =
          res.impacto.assignments > 0 || res.impacto.enrollments > 0;
        setState({ phase: "confirm", impacto: res.impacto, bloqueado });
      } else {
        setState({ phase: "error", message: res.error });
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [dialog.isOpen, anioId]);

  async function handleConfirm() {
    if (!anioId || state?.phase !== "confirm" || state.bloqueado) return;

    setIsSubmitting(true);
    const result = await deleteAnioAction(anioId);

    if (result.success) {
      feedback.success("Año escolar eliminado");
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
          style={{
            backgroundColor: "var(--color-no-asistio-solid)",
            border: "none",
          }}
          disabled={isSubmitting}
        >
          <Trash2 size={14} />
          <span>
            {isSubmitting ? "Eliminando..." : "Eliminar año escolar"}
          </span>
        </button>
      )}
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Eliminar año escolar"
      description={
        state?.phase === "confirm"
          ? `¿Estás seguro de que querés eliminar "${state.impacto.name}"?`
          : undefined
      }
      footer={footer}
    >
      {loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-9 w-full" />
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
          {state.bloqueado ? (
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
                <p className="font-medium mb-1">
                  No se puede eliminar este año escolar
                </p>
                <ul className="list-disc list-inside space-y-0.5">
                  {state.impacto.assignments > 0 && (
                    <li>{state.impacto.assignments} asignación(es)</li>
                  )}
                  {state.impacto.enrollments > 0 && (
                    <li>{state.impacto.enrollments} matrícula(s)</li>
                  )}
                </ul>
                <p className="mt-2">
                  El año escolar conserva el historial de matrículas y
                  asignaciones. Solo se pueden eliminar años sin datos
                  asociados.
                </p>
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
              <p>
                Esta acción no se puede deshacer. El año escolar será eliminado
                permanentemente.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </FormDialog>
  );
}
