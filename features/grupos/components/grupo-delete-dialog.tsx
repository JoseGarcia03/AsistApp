"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { getGrupoImpact, type GrupoImpact } from "../actions/get-grupo-impact";
import { deleteGrupoAction } from "../actions/delete-grupo";
import { feedback } from "@/lib/helpers/feedback-toast";
import Skeleton from "@/components/ui/skeleton";

type DialogState =
  | { phase: "confirm"; impacto: GrupoImpact; bloqueado: boolean }
  | { phase: "error"; message: string };

export default function GrupoDeleteDialog() {
  const dialog = useDialogParam("eliminar");
  const grupoId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState | null>(null);

  useEffect(() => {
    if (!dialog.isOpen || !grupoId) return;

    let cancelled = false;
    setLoading(true);
    setState(null);

    getGrupoImpact(grupoId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        const bloqueado =
          res.impacto.asignaciones > 0 || res.impacto.matriculas > 0;
        setState({ phase: "confirm", impacto: res.impacto, bloqueado });
      } else {
        setState({ phase: "error", message: res.error });
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [dialog.isOpen, grupoId]);

  async function handleConfirm() {
    if (!grupoId || state?.phase !== "confirm" || state.bloqueado) return;

    setIsSubmitting(true);
    const result = await deleteGrupoAction(grupoId);

    if (result.success) {
      feedback.success("Grupo eliminado");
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
          <span>{isSubmitting ? "Eliminando..." : "Eliminar grupo"}</span>
        </button>
      )}
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Eliminar grupo"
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
                  No se puede eliminar este grupo
                </p>
                <ul className="list-disc list-inside space-y-0.5">
                  {state.impacto.asignaciones > 0 && (
                    <li>
                      {state.impacto.asignaciones} asignación(es) activa(s)
                    </li>
                  )}
                  {state.impacto.matriculas > 0 && (
                    <li>{state.impacto.matriculas} matrícula(s) activa(s)</li>
                  )}
                </ul>
                <p className="mt-2">
                  Resuelve estas dependencias antes de eliminar el grupo.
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
                Esta acción no se puede deshacer. El grupo será eliminado
                permanentemente.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </FormDialog>
  );
}
