"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import Skeleton from "@/components/ui/skeleton";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import {
  getInstitutionImpact,
  type InstitutionImpact,
} from "../actions/get-institution-impact";
import { deleteInstitutionAction } from "../actions/delete-institution";
import { feedback } from "@/lib/helpers/feedback-toast";

type DialogState =
  | { phase: "confirm"; impacto: InstitutionImpact; bloqueado: boolean }
  | { phase: "error"; message: string };

export default function InstitucionDeleteDialog() {
  const dialog = useDialogParam("eliminar");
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
        setState({
          phase: "confirm",
          impacto: res.impacto,
          bloqueado:
            res.impacto.usuarios > 0 ||
            res.impacto.grupos > 0 ||
            res.impacto.materias > 0 ||
            res.impacto.aniosEscolares > 0,
        });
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
    if (!institutionId || state?.phase !== "confirm" || state.bloqueado)
      return;

    setIsSubmitting(true);
    const result = await deleteInstitutionAction(institutionId);
    if (result.success) {
      feedback.success("Institución eliminada");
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
          <span>{isSubmitting ? "Eliminando..." : "Eliminar institución"}</span>
        </button>
      )}
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Eliminar institución"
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
              <p className="font-medium mb-1">
                No se puede eliminar esta institución
              </p>
              <ul className="list-disc list-inside space-y-0.5">
                {state.impacto.usuarios > 0 && (
                  <li>
                    {state.impacto.usuarios} usuario
                    {state.impacto.usuarios !== 1 ? "s" : ""} activo
                    {state.impacto.usuarios !== 1 ? "s" : ""}
                  </li>
                )}
                {state.impacto.grupos > 0 && (
                  <li>
                    {state.impacto.grupos} grupo
                    {state.impacto.grupos !== 1 ? "s" : ""} activo
                    {state.impacto.grupos !== 1 ? "s" : ""}
                  </li>
                )}
                {state.impacto.materias > 0 && (
                  <li>
                    {state.impacto.materias} materia
                    {state.impacto.materias !== 1 ? "s" : ""} activa
                    {state.impacto.materias !== 1 ? "s" : ""}
                  </li>
                )}
                {state.impacto.aniosEscolares > 0 && (
                  <li>
                    {state.impacto.aniosEscolares} año
                    {state.impacto.aniosEscolares !== 1 ? "s" : ""} escolar
                    {state.impacto.aniosEscolares !== 1 ? "es" : ""} activo
                    {state.impacto.aniosEscolares !== 1 ? "s" : ""}
                  </li>
                )}
              </ul>
              <p className="mt-2">
                Si la institución ya no está activa, podés desactivarla en lugar
                de eliminarla.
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
              Esta acción no se puede deshacer. La institución será eliminada
              permanentemente.
            </p>
          </div>
        )
      ) : null}
    </FormDialog>
  );
}
