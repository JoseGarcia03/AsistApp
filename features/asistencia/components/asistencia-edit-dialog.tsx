"use client";

import { useEffect, useState } from "react";
import type { AttendanceStatus } from "@prisma/client";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { editAttendanceAction } from "../actions/edit-attendance";
import { feedback } from "@/lib/helpers/feedback-toast";
import AsistenciaStatusChip from "./asistencia-status-chip";

interface AsistenciaEditDialogProps {
  currentStatus: AttendanceStatus;
  currentObservation: string | null;
}

const STATUSES: AttendanceStatus[] = [
  "PRESENT",
  "ABSENT",
  "LATE",
  "JUSTIFIED",
  "UNAUTHORIZED",
];

export default function AsistenciaEditDialog({
  currentStatus,
  currentObservation,
}: AsistenciaEditDialogProps) {
  const dialog = useDialogParam("editar");
  const recordId = dialog.value ?? "";

  const [selectedStatus, setSelectedStatus] =
    useState<AttendanceStatus>(currentStatus);
  const [editReason, setEditReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Reset state when dialog opens
  useEffect(() => {
    if (dialog.isOpen) {
      setSelectedStatus(currentStatus);
      setEditReason("");
      setServerError(null);
      setValidationError(null);
    }
  }, [dialog.isOpen, currentStatus]);

  async function handleSubmit() {
    // Client-side validation
    if (editReason.length < 10) {
      setValidationError("El motivo debe tener al menos 10 caracteres");
      return;
    }
    setValidationError(null);
    setServerError(null);

    setIsSubmitting(true);
    try {
      const result = await editAttendanceAction({
        recordId,
        status: selectedStatus,
        observation: currentObservation,
        editReason,
      });

      if (result.success) {
        feedback.success("Registro actualizado correctamente");
        dialog.close();
      } else {
        setServerError(result.error ?? "Error al editar el registro");
      }
    } catch {
      setServerError("Error al editar el registro");
    } finally {
      setIsSubmitting(false);
    }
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
      <button
        type="button"
        onClick={handleSubmit}
        className="btn-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Guardando..." : "Guardar cambios"}
      </button>
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Editar registro de asistencia"
      description="Modifica el estado de asistencia del estudiante"
      footer={footer}
    >
      {/* Server error */}
      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text"
        >
          {serverError}
        </div>
      )}

      {/* Current status display */}
      <div className="mb-4">
        <label className="mb-1.5 block text-sm font-medium text-text-default">
          Nuevo estado
        </label>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((status) => (
            <AsistenciaStatusChip
              key={status}
              status={status}
              selected={selectedStatus === status}
              onSelect={() => setSelectedStatus(status)}
            />
          ))}
        </div>
      </div>

      {/* Observation display (read-only) */}
      {currentObservation && (
        <div className="mb-4">
          <label className="mb-1.5 block text-sm font-medium text-text-default">
            Observación actual
          </label>
          <p className="rounded-md border border-border-default bg-bg-subtle px-3 py-2 text-sm text-text-secondary">
            {currentObservation}
          </p>
        </div>
      )}

      {/* Edit reason */}
      <div>
        <label
          htmlFor="edit-reason"
          className="mb-1.5 block text-sm font-medium text-text-default"
        >
          Motivo de la edición
        </label>
        <textarea
          id="edit-reason"
          value={editReason}
          onChange={(e) => {
            setEditReason(e.target.value);
            if (validationError) setValidationError(null);
          }}
          placeholder="Motivo de la edición (mín. 10 caracteres)"
          rows={3}
          maxLength={500}
          className="w-full rounded-md border border-border-default bg-bg-default px-3 py-2 text-sm text-text-default placeholder:text-text-muted focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        {validationError && (
          <p className="mt-1 text-xs text-no-asistio-text">
            {validationError}
          </p>
        )}
      </div>
    </FormDialog>
  );
}
