"use client";

import { useEffect, useState } from "react";
import { Check, AlertTriangle } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { getAnioImpact, type AnioImpact } from "../actions/get-anio-impact";
import { toggleAnioActive } from "../actions/toggle-anio-active";
import { feedback } from "@/lib/helpers/feedback-toast";
import Skeleton from "@/components/ui/skeleton";

type DialogState =
  | { phase: "confirm"; impacto: AnioImpact }
  | { phase: "success"; active: boolean; replacedName: string | null }
  | { phase: "error"; message: string };

export default function AnioToggleDialog() {
  const dialog = useDialogParam("toggle");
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
        setState({ phase: "confirm", impacto: res.impacto });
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
    if (!anioId || state?.phase !== "confirm") return;

    setIsSubmitting(true);
    const result = await toggleAnioActive(anioId);

    if (result.success) {
      setState({
        phase: "success",
        active: result.active,
        replacedName: result.replaced?.name ?? null,
      });
      const baseMsg = result.active
        ? "Año escolar activado"
        : "Año escolar desactivado";
      const fullMsg = result.replaced
        ? `${baseMsg} (${result.replaced.name} desactivado)`
        : baseMsg;
      feedback.success(fullMsg);
      setTimeout(() => {
        dialog.close();
        setIsSubmitting(false);
      }, 1200);
    } else {
      feedback.error(result.error);
      setIsSubmitting(false);
    }
  }

  // Texto de confirmación según el escenario.
  const buildConfirmDescription = (impacto: AnioImpact) => {
    if (impacto.active) {
      return `¿Querés desactivar "${impacto.name}"?`;
    }
    return `¿Querés activar "${impacto.name}"?`;
  };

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
            ? "Desactivar año escolar"
            : "Activar año escolar"
          : state?.phase === "success"
            ? "Operación completada"
            : "Cargando..."
      }
      description={
        state?.phase === "confirm"
          ? buildConfirmDescription(state.impacto)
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
          {state.replacedName && (
            <p className="text-[12px] text-text-muted mt-1">
              Año "{state.replacedName}" desactivado automáticamente
            </p>
          )}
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
          {/* Activación con reemplazo de año activo */}
          {!state.impacto.active && state.impacto.currentActive && (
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
                  Esto desactivará el año activo actual
                </p>
                <p>
                  El año "{state.impacto.currentActive.name}" será desactivado y
                  "{state.impacto.name}" pasará a ser el vigente.
                </p>
              </div>
            </div>
          )}

          {/* Activación sin año activo previo */}
          {!state.impacto.active && !state.impacto.currentActive && (
            <p className="text-sm text-text-secondary">
              No hay otro año activo en esta institución. Este pasará a ser el
              vigente.
            </p>
          )}

          {/* Desactivación: queda la institución sin año vigente */}
          {state.impacto.active && (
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
                  La institución quedará sin año vigente
                </p>
                <p>
                  Después de esto, no habrá un año escolar activo. Activá otro
                  cuando estés listo.
                </p>
              </div>
            </div>
          )}

          {/* Dependencias asociadas */}
          {(state.impacto.assignments > 0 ||
            state.impacto.enrollments > 0) && (
            <div className="rounded-md border border-border-subtle bg-bg-muted px-3 py-2 text-[13px] text-text-secondary">
              <p className="font-medium mb-1 text-text-default">
                Datos asociados al año:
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
                Los datos históricos no se modifican al cambiar el estado.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </FormDialog>
  );
}
