"use client";

import { useEffect, useState } from "react";
import { Check, AlertTriangle } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import {
  getMateriaImpact,
  type MateriaImpact,
} from "../actions/get-materia-impact";
import { toggleMateriaActive } from "../actions/toggle-materia-active";
import { feedback } from "@/lib/helpers/feedback-toast";
import Skeleton from "@/components/ui/skeleton";

type DialogState =
  | { phase: "confirm"; impacto: MateriaImpact }
  | { phase: "success"; active: boolean }
  | { phase: "error"; message: string };

export default function MateriaToggleDialog() {
  const dialog = useDialogParam("toggle");
  const materiaId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState | null>(null);

  useEffect(() => {
    if (!dialog.isOpen || !materiaId) return;

    let cancelled = false;
    setLoading(true);
    setState(null);

    getMateriaImpact(materiaId).then((res) => {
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
  }, [dialog.isOpen, materiaId]);

  async function handleConfirm() {
    if (!materiaId || state?.phase !== "confirm") return;

    setIsSubmitting(true);
    const result = await toggleMateriaActive(materiaId);

    if (result.success) {
      setState({ phase: "success", active: result.active });
      feedback.success(
        result.active ? "Materia activada" : "Materia desactivada",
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
          <span>{state.active ? "Activada" : "Desactivada"}</span>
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
            ? "Desactivar materia"
            : "Activar materia"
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
          {state.impacto.asignaciones > 0 && (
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
                  Esta materia tiene dependencias activas:
                </p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>{state.impacto.asignaciones} asignación(es)</li>
                </ul>
                <p className="mt-2 text-text-muted">
                  {state.impacto.active
                    ? "Al desactivar, las asignaciones quedarán sin materia activa. Deberán reasignarse manualmente."
                    : "La reactivación no afecta automáticamente estas dependencias."}
                </p>
              </div>
            </div>
          )}
          <p className="text-sm text-text-secondary">
            {state.impacto.active
              ? "La materia no aparecerá en las listas activas."
              : "La materia volverá a estar disponible en el sistema."}
          </p>
        </div>
      ) : null}
    </FormDialog>
  );
}
