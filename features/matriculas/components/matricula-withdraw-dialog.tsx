"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import FormDialog from "@/components/ui/form-dialog";
import Skeleton from "@/components/ui/skeleton";
import { feedback } from "@/lib/helpers/feedback-toast";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import {
  matriculaWithdrawSchema,
  type MatriculaWithdrawInput,
} from "@/lib/schemas/matricula-form-schema";
import {
  getMatriculaImpact,
  type MatriculaImpact,
} from "@/features/matriculas/actions/get-matricula-impact";
import { withdrawMatriculaAction } from "@/features/matriculas/actions/withdraw-matricula";
import type { MatriculaConRelaciones } from "@/features/matriculas/types";

interface MatriculaWithdrawDialogProps {
  matriculas: MatriculaConRelaciones[];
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

export default function MatriculaWithdrawDialog({
  matriculas,
}: MatriculaWithdrawDialogProps) {
  const dialog = useDialogParam("retirar");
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

  const {
    register,
    handleSubmit,
    reset,
    clearErrors,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(matriculaWithdrawSchema),
    defaultValues: { observations: "" },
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
  const errorMessage = submitError ?? impactError;

  useEffect(() => {
    if (!activeMatriculaId) return;

    let cancelled = false;
    reset({ observations: "" });
    clearErrors();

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
  }, [activeMatriculaId, clearErrors, reset]);

  function handleOpenChange(open: boolean) {
    if (!open) {
      reset({ observations: "" });
      clearErrors();
      setSubmitState({ matriculaId: null });
    }
    dialog.setOpen(open);
  }

  const submit = handleSubmit(async (rawValues) => {
    if (!matriculaId) return;

    setIsSubmitting(true);
    setSubmitState({ matriculaId });
    clearErrors();

    try {
      const result = await withdrawMatriculaAction(
        matriculaId,
        rawValues as MatriculaWithdrawInput,
      );

      if (result.success) {
        feedback.success("Matricula retirada");
        dialog.close();
      } else {
        setSubmitState({
          matriculaId,
          error: result.error,
          fieldErrors: result.fieldErrors,
        });
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            setError(field as keyof MatriculaWithdrawInput, {
              type: "server",
              message: messages[0],
            });
          }
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  });

  const observationsError =
    (errors as Record<string, { message?: string }>).observations?.message ??
    fieldErrors?.observations?.[0];

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={handleOpenChange}
      title="Retirar matricula"
      description={
        matricula
          ? `Alumno: ${matricula.student.name} ${matricula.student.lastname} (${matricula.schoolYear.name})`
          : "Confirma el retiro"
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
              form="matricula-withdraw-form"
              className="btn-primary"
              style={{
                backgroundColor: "var(--color-no-asistio-solid)",
                border: "none",
              }}
              disabled={isSubmitting || loading}
            >
              {isSubmitting ? "Procesando..." : "Retirar"}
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
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <>
          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text"
            >
              {errorMessage}
            </div>
          )}

          <div
            className="mb-4 flex items-start gap-3 rounded-md border px-3 py-2 text-[13px]"
            style={{
              backgroundColor: "var(--color-retardo-bg)",
              color: "var(--color-retardo-text)",
              borderColor: "var(--color-retardo-border)",
            }}
          >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">Esta accion retirara la matricula (WITHDRAWN)</p>
                <p className="mt-1">
                  {impacto
                    ? `Tiene ${impacto.asistencias} asistencias registradas y no se bloqueara el retiro.`
                    : "El retiro se conserva como historial academico."}
                </p>
              </div>
          </div>

          <form
            id="matricula-withdraw-form"
            onSubmit={submit}
            className="flex flex-col gap-2"
          >
            <label htmlFor="observations" className="text-xs font-medium text-text-default">
              Observacion (opcional)
            </label>
            <textarea
              id="observations"
              {...register("observations")}
              className="notion-input min-h-24 h-auto py-2"
              placeholder="Motivo del retiro"
              disabled={isSubmitting}
            />
            {observationsError && (
              <p className="text-xs text-no-asistio-text" role="alert">
                {observationsError}
              </p>
            )}
          </form>
        </>
      )}
    </FormDialog>
  );
}
