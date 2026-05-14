"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { getAsignacionImpact, type AsignacionImpact } from "../actions/get-asignacion-impact";
import { toggleAsignacionActive } from "../actions/toggle-asignacion-active";
import { feedback } from "@/lib/helpers/feedback-toast";

type DialogState =
  | { phase: "confirm"; impacto: AsignacionImpact }
  | { phase: "error"; message: string };

export default function AsignacionToggleDialog() {
  const dialog = useDialogParam("toggle");
  const asignacionId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState | null>(null);

  useEffect(() => {
    if (!dialog.isOpen || !asignacionId) return;
    let cancelled = false;
    setLoading(true);
    setState(null);

    getAsignacionImpact(asignacionId).then((res) => {
      if (cancelled) return;
      if (res.success) setState({ phase: "confirm", impacto: res.impacto });
      else setState({ phase: "error", message: res.error });
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [dialog.isOpen, asignacionId]);

  async function handleConfirm() {
    if (!asignacionId || state?.phase !== "confirm") return;
    setIsSubmitting(true);
    const result = await toggleAsignacionActive(asignacionId);
    if (result.success) {
      feedback.success(result.active ? "Asignación activada" : "Asignación desactivada");
      dialog.close();
    } else {
      feedback.error(result.error);
    }
    setIsSubmitting(false);
  }

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Cambiar estado"
      footer={
        state?.phase === "confirm" ? (
          <>
            <button type="button" onClick={dialog.close} className="btn-secondary" disabled={isSubmitting}>
              Cancelar
            </button>
            <button type="button" onClick={handleConfirm} className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? "Procesando..." : state.impacto.active ? "Desactivar" : "Activar"}
            </button>
          </>
        ) : undefined
      }
    >
      {loading && <p className="text-sm text-text-secondary">Cargando...</p>}
      {state?.phase === "error" && <p className="text-sm text-no-asistio-text">{state.message}</p>}
      {state?.phase === "confirm" && (
        <p className="text-sm text-text-secondary">
          {state.impacto.active
            ? `¿Desactivar ${state.impacto.name}? No podrá editarse mientras esté inactiva.`
            : `¿Activar ${state.impacto.name}?`}
        </p>
      )}
    </FormDialog>
  );
}
