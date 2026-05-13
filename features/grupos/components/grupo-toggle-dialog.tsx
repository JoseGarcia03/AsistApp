"use client";

import { useEffect, useState } from "react";
import { Check, AlertTriangle } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { getGrupoImpact, type GrupoImpact } from "../actions/get-grupo-impact";
import { toggleGrupoActive } from "../actions/toggle-grupo-active";
import { feedback } from "@/lib/helpers/feedback-toast";
import Skeleton from "@/components/ui/skeleton";

type DialogState =
  | { phase: "confirm"; impacto: GrupoImpact }
  | { phase: "success"; active: boolean }
  | { phase: "error"; message: string };

export default function GrupoToggleDialog() {
  const dialog = useDialogParam("toggle");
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
        setState({ phase: "confirm", impacto: res.impacto });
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
    if (!grupoId || state?.phase !== "confirm") return;

    setIsSubmitting(true);
    const result = await toggleGrupoActive(grupoId);

    if (result.success) {
      setState({ phase: "success", active: result.active });
      feedback.success(result.active ? "Grupo activado" : "Grupo desactivado");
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
                ? {
                    backgroundColor: "var(--color-no-asistio-solid)",
                    border: "none",
                  }
                : undefined
            }
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Procesando..."
              : state.impacto.active
                ? "Desactivar"
                : "Activar"}
          </button>
        </>
      )}
      {state?.phase === "success" && (
        <button
          type="button"
          className="btn-primary"
          style={{
            backgroundColor: "var(--color-asistio-solid)",
            border: "none",
          }}
          disabled
        >
          <Check size={16} />
          <span>{state.active ? "Activado" : "Desactivado"}</span>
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
          ? state.impacto.active
            ? "Desactivar grupo"
            : "Activar grupo"
          : state?.phase === "success"
            ? "Operación completada"
            : "Cargando..."
      }
      description={
        state?.phase === "confirm"
          ? state.impacto.active
            ? `¿Estás seguro de que querés desactivar "${state.impacto.name}"?`
            : `¿Querés activar "${state.impacto.name}"?`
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
      ) : state?.phase === "success" ? (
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
            ¡Operación exitosa!
          </p>
          <p className="text-[12px] text-text-muted mt-1">
            Cerrando ventana...
          </p>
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
          {(state.impacto.asignaciones > 0 || state.impacto.matriculas > 0) && (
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
                <p className="font-medium mb-1">
                  Este grupo tiene dependencias activas:
                </p>
                <ul className="list-disc list-inside space-y-0.5">
                  {state.impacto.asignaciones > 0 && (
                    <li>{state.impacto.asignaciones} asignación(es)</li>
                  )}
                  {state.impacto.matriculas > 0 && (
                    <li>{state.impacto.matriculas} matrícula(s)</li>
                  )}
                </ul>
                <p className="mt-2 text-text-muted">
                  {state.impacto.active
                    ? "Al desactivar, las dependencias quedarán sin grupo activo. Deberán reasignarse manualmente."
                    : "La reactivación no afecta automáticamente estas dependencias."}
                </p>
              </div>
            </div>
          )}
          <p className="text-sm text-text-secondary">
            {state.impacto.active
              ? "El grupo no aparecerá en las listas activas."
              : "El grupo volverá a estar disponible en el sistema."}
          </p>
        </div>
      ) : null}
    </FormDialog>
  );
}
