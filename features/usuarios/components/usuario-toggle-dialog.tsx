"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { getUserImpact, type UserImpact } from "../actions/get-user-impact";
import { toggleUserActive } from "../actions/toggle-user-active";
import Skeleton from "@/components/ui/skeleton";
import { Check, AlertTriangle, Power, PowerOff } from "lucide-react";

type DialogState =
  | { phase: "confirm"; impacto: UserImpact }
  | { phase: "success"; active: boolean }
  | { phase: "error"; message: string };

export default function UsuarioToggleDialog() {
  const dialog = useDialogParam("toggle");
  const userId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState | null>(null);

  useEffect(() => {
    if (!dialog.isOpen || !userId) return;

    let cancelled = false;
    setLoading(true);
    setState(null);

    getUserImpact(userId).then((res) => {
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
  }, [dialog.isOpen, userId]);

  async function handleConfirm() {
    if (!userId || state?.phase !== "confirm") return;

    setIsSubmitting(true);
    const result = await toggleUserActive(userId);

    if (result.success) {
      setState({ phase: "success", active: result.active });
      toast.success(
        result.active ? "Usuario reactivado" : "Usuario desactivado",
        {
          description: result.active
            ? "El usuario ahora puede acceder al sistema."
            : "El usuario ya no podrá acceder al sistema.",
        },
      );

      setTimeout(() => {
        dialog.close();
        setIsSubmitting(false);
      }, 1000);
    } else {
      toast.error(result.error);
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
            className={state.impacto.active ? "btn-primary" : "btn-primary"}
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
          ? state.impacto.active
            ? "Desactivar usuario"
            : "Reactivar usuario"
          : state?.phase === "success"
            ? "Operación completada"
            : "Cargando..."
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
          {(state.impacto.asignaturas > 0 || state.impacto.grupos > 0) && (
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
                    ? "Este usuario tiene dependencias activas:"
                    : "El usuario tenía estas dependencias activas:"}
                </p>
                <ul className="list-disc list-inside space-y-0.5">
                  {state.impacto.asignaturas > 0 && (
                    <li>{state.impacto.asignaturas} asignatura(s)</li>
                  )}
                  {state.impacto.grupos > 0 && (
                    <li>{state.impacto.grupos} grupo(s) como director</li>
                  )}
                </ul>
                <p className="mt-2 text-text-muted">
                  {state.impacto.active
                    ? "Al desactivar, estas dependencias quedarán sin responsable. El coordinador deberá reasignarlas manualmente."
                    : "La reactivación no afecta automáticamente estas dependencias."}
                </p>
              </div>
            </div>
          )}
          <p className="text-sm text-text-secondary">
            {state.impacto.active
              ? "El usuario dejará de poder iniciar sesión y no aparecerá en las listas activas."
              : "El usuario podrá volver a iniciar sesión normalmente."}
          </p>
        </div>
      ) : null}
    </FormDialog>
  );
}
