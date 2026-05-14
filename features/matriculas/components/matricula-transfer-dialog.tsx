"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import { feedback } from "@/lib/helpers/feedback-toast";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import type { MatriculaConRelaciones } from "@/features/matriculas/types";
import {
  getMatriculaImpact,
  type MatriculaImpact,
} from "@/features/matriculas/actions/get-matricula-impact";
import { updateMatriculaAction } from "@/features/matriculas/actions/update-matricula";
import type { MatriculaUpdateInput } from "@/lib/schemas/matricula-form-schema";
import MatriculaTransferForm from "./matricula-transfer-form";
import Skeleton from "@/components/ui/skeleton";

interface MatriculaTransferDialogProps {
  matriculas: MatriculaConRelaciones[];
  grupos: { id: string; name: string; institutionId: string }[];
}

type DialogState = {
  matriculaId: string | null;
  impacto: MatriculaImpact | null;
  error?: string;
};

type SubmitState = {
  matriculaId: string | null;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

export default function MatriculaTransferDialog({
  matriculas,
  grupos,
}: MatriculaTransferDialogProps) {
  const dialog = useDialogParam("transferir");
  const matriculaId = dialog.value;
  const activeMatriculaId = dialog.isOpen ? matriculaId : null;
  const matricula = matriculas.find((item) => item.id === matriculaId) ?? null;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [impactState, setImpactState] = useState<DialogState>({
    matriculaId: null,
    impacto: null,
  });
  const [submitState, setSubmitState] = useState<SubmitState>({
    matriculaId: null,
  });

  const loading =
    Boolean(activeMatriculaId) && impactState.matriculaId !== activeMatriculaId;
  const impacto =
    activeMatriculaId && impactState.matriculaId === activeMatriculaId
      ? impactState.impacto
      : null;
  const impactError =
    activeMatriculaId && impactState.matriculaId === activeMatriculaId
      ? impactState.error
      : undefined;
  const submitError =
    activeMatriculaId && submitState.matriculaId === activeMatriculaId
      ? submitState.error
      : undefined;
  const fieldErrors =
    activeMatriculaId && submitState.matriculaId === activeMatriculaId
      ? submitState.fieldErrors
      : undefined;
  const error = submitError ?? impactError;

  useEffect(() => {
    if (!activeMatriculaId) return;

    let cancelled = false;

    getMatriculaImpact(activeMatriculaId).then((result) => {
      if (cancelled) return;
      if (result.success) {
        setImpactState({
          matriculaId: activeMatriculaId,
          impacto: result.impacto,
        });
      } else {
        setImpactState({
          matriculaId: activeMatriculaId,
          impacto: null,
          error: result.error,
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeMatriculaId]);

  function handleOpenChange(open: boolean) {
    if (!open) {
      setSubmitState({ matriculaId: null });
    }
    dialog.setOpen(open);
  }

  async function handleSubmit(data: MatriculaUpdateInput) {
    if (!matriculaId) return;

    setIsSubmitting(true);
    setSubmitState({ matriculaId });

    try {
      const result = await updateMatriculaAction(matriculaId, data);

      if (result.success) {
        feedback.success("Transferencia aplicada");
        dialog.close();
      } else {
        setSubmitState({
          matriculaId,
          error: result.error,
          fieldErrors: result.fieldErrors,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={handleOpenChange}
      title="Transferir matricula"
      description={
        matricula
          ? `Alumno: ${matricula.student.name} ${matricula.student.lastname} (${matricula.schoolYear.name})`
          : "Selecciona el nuevo grupo"
      }
      footer={
        matricula ? (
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
              type="submit"
              form="matricula-transfer-form"
              className="btn-primary"
              disabled={isSubmitting || loading}
            >
              {isSubmitting ? "Guardando..." : "Transferir"}
            </button>
          </>
        ) : undefined
      }
    >
      {!matricula ? (
        <p className="text-sm text-text-secondary">No se encontro la matricula en esta pagina.</p>
      ) : loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : (
        <>
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text"
            >
              {error}
            </div>
          )}

          {impacto && impacto.asistencias > 0 && (
            <div
              className="mb-4 flex items-start gap-3 rounded-md border px-3 py-2 text-[13px]"
              style={{
                backgroundColor: "var(--color-retardo-bg)",
                color: "var(--color-retardo-text)",
                borderColor: "var(--color-retardo-border)",
              }}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Tiene {impacto.asistencias} asistencias registradas en {impacto.groupName}. Quedan asociadas a la matricula. La transferencia se registra en el audit log.
              </p>
            </div>
          )}

          <MatriculaTransferForm
            key={matricula.id}
            matricula={matricula}
            grupos={grupos}
            onSubmit={handleSubmit}
            serverFieldErrors={fieldErrors}
          />
        </>
      )}
    </FormDialog>
  );
}
