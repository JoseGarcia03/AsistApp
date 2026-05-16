"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import {
  getInstitutionImpact,
  type InstitutionImpact,
} from "../actions/get-institution-impact";
import { toggleInstitutionActive } from "../actions/toggle-institution-active";
import Skeleton from "@/components/ui/skeleton";
import { Check, AlertTriangle } from "lucide-react";
import { feedback } from "@/lib/helpers/feedback-toast";

type DialogState =
  | { phase: "confirm"; impacto: InstitutionImpact }
  | { phase: "success"; active: boolean }
  | { phase: "error"; message: string };

export default function InstitucionToggleDialog() {
  const dialog = useDialogParam("toggle");
  const institutionId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState | null>(null);

  useEffect(() => {
    if (!dialog.isOpen || !institutionId) return;

    let cancelled = false;
    setLoading(true);
    setState(null);

    getInstitutionImpact(institutionId).then((res) => {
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
  }, [dialog.isOpen, institutionId]);

  async function handleConfirm() {
    if (!institutionId || state?.phase !== "confirm") return;

    setIsSubmitting(true);
    const result = await toggleInstitutionActive(institutionId);

    if (result.success) {
      setState({ phase: "success", active: result.active });
      feedback.success(
        result.active
          ? "Institución reactivada"
          : "Institución desactivada",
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
                : "Reactivar"}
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
          <span>{state.active ? "Reactivada" : "Desactivada"}</span>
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
            ? "Desactivar institución"
            : "Reactivar institución"
          : state?.phase === "success"
            ? "Operación completada"
            : "Cargando..."
      }
      description={
        state?.phase === "confirm"
          ? state.impacto.active
            ? `¿Estás seguro de que querés desactivar "${state.impacto.name}"?`
            : `¿Querés reactivar "${state.impacto.name}"?`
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
          {(state.impacto.usuarios > 0 ||
            state.impacto.grupos > 0 ||
            state.impacto.materias > 0 ||
            state.impacto.aniosEscolares > 0) && (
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
                  {state.impacto.active
                    ? "Esta institución tiene dependencias activas:"
                    : "La institución tenía estas dependencias activas:"}
                </p>
                <ul className="list-disc list-inside space-y-0.5">
                  {state.impacto.usuarios > 0 && (
                    <li>
                      {state.impacto.usuarios} usuario
                      {state.impacto.usuarios !== 1 ? "s" : ""}
                    </li>
                  )}
                  {state.impacto.grupos > 0 && (
                    <li>
                      {state.impacto.grupos} grupo
                      {state.impacto.grupos !== 1 ? "s" : ""}
                    </li>
                  )}
                  {state.impacto.materias > 0 && (
                    <li>
                      {state.impacto.materias} materia
                      {state.impacto.materias !== 1 ? "s" : ""}
                    </li>
                  )}
                  {state.impacto.aniosEscolares > 0 && (
                    <li>
                      {state.impacto.aniosEscolares} año
                      {state.impacto.aniosEscolares !== 1 ? "s" : ""} escolar
                      {state.impacto.aniosEscolares !== 1 ? "es" : ""}
                    </li>
                  )}
                </ul>
                <p className="mt-2 text-text-muted">
                  {state.impacto.active
                    ? "Al desactivar, estas dependencias quedarán inaccesibles para los usuarios de la institución."
                    : "La reactivación restaurará el acceso a estas dependencias."}
                </p>
              </div>
            </div>
          )}
          <p className="text-sm text-text-secondary">
            {state.impacto.active
              ? "La institución dejará de estar disponible. Los usuarios no podrán iniciar sesión."
              : "La institución volverá a estar disponible para todos sus usuarios."}
          </p>
        </div>
      ) : null}
    </FormDialog>
  );
}
