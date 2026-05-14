"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Field from "@/components/forms/field";
import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import {
  asignacionUpdateSchema,
  type AsignacionUpdateInput,
} from "@/lib/schemas/asignacion-form-schema";
import type { AsignacionConRelaciones } from "../types";
import type { AsignacionFormOptions } from "./asignacion-create-form";

interface Props {
  asignacion: AsignacionConRelaciones;
  options: AsignacionFormOptions;
  onSubmit: (data: AsignacionUpdateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

export default function AsignacionEditForm({
  asignacion,
  options,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: Props) {
  const {
    handleSubmit,
    control,
    setError,
    watch,
    reset,
    register,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(asignacionUpdateSchema),
    defaultValues: {
      schoolYearId: asignacion.schoolYearId,
      groupId: asignacion.groupId,
      subjectId: asignacion.subjectId,
      teacherId: asignacion.teacherId,
      isSubstitute: asignacion.isSubstitute,
      substitutingFor: asignacion.substitutingFor ?? "",
      substituteFrom: asignacion.substituteFrom ?? undefined,
      substituteTo: asignacion.substituteTo ?? undefined,
    },
  });

  const isSubstitute = watch("isSubstitute");

  useEffect(() => {
    reset({
      schoolYearId: asignacion.schoolYearId,
      groupId: asignacion.groupId,
      subjectId: asignacion.subjectId,
      teacherId: asignacion.teacherId,
      isSubstitute: asignacion.isSubstitute,
      substitutingFor: asignacion.substitutingFor ?? "",
      substituteFrom: asignacion.substituteFrom ?? undefined,
      substituteTo: asignacion.substituteTo ?? undefined,
    });
  }, [asignacion, reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof AsignacionUpdateInput, {
        type: "server",
        message: messages[0],
      });
    }
  }, [serverFieldErrors, setError]);

  const getError = (field: string) =>
    (errors as Record<string, { message?: string }>)[field]?.message ??
    serverFieldErrors?.[field]?.[0];

  const toOptions = (items: { id: string; name: string }[]): FilterOption[] =>
    items.map((i) => ({ value: i.id, label: i.name }));

  const profesoresOptions: FilterOption[] = options.profesores.map((p) => ({
    value: p.id,
    label: `${p.name} ${p.lastname}`,
  }));

  const titularesOptions: FilterOption[] = options.titulares.map((t) => ({
    value: t.id,
    label: t.label,
  }));

  return (
    <form id="asignacion-edit-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <Field label="Año escolar" htmlFor="schoolYearId" error={getError("schoolYearId")} required>
        <Controller name="schoolYearId" control={control} render={({ field }) => <FilterSelect value={String(field.value ?? "")} onChange={field.onChange} options={toOptions(options.anios)} />} />
      </Field>

      <Field label="Grupo" htmlFor="groupId" error={getError("groupId")} required>
        <Controller name="groupId" control={control} render={({ field }) => <FilterSelect value={String(field.value ?? "")} onChange={field.onChange} options={toOptions(options.grupos)} />} />
      </Field>

      <Field label="Materia" htmlFor="subjectId" error={getError("subjectId")} required>
        <Controller name="subjectId" control={control} render={({ field }) => <FilterSelect value={String(field.value ?? "")} onChange={field.onChange} options={toOptions(options.materias)} />} />
      </Field>

      <Field label="Profesor" htmlFor="teacherId" error={getError("teacherId")} required>
        <Controller name="teacherId" control={control} render={({ field }) => <FilterSelect value={String(field.value ?? "")} onChange={field.onChange} options={profesoresOptions} />} />
      </Field>

      <label className="inline-flex items-center gap-2 text-sm text-text-default">
        <input type="checkbox" {...register("isSubstitute")} disabled={isSubmitting} />
        Es suplencia
      </label>

      {isSubstitute && (
        <>
          <Field label="Asignación titular" htmlFor="substitutingFor" error={getError("substitutingFor")} required>
            <Controller name="substitutingFor" control={control} render={({ field }) => <FilterSelect value={String(field.value ?? "")} onChange={field.onChange} options={titularesOptions} />} />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Inicio" htmlFor="substituteFrom" error={getError("substituteFrom")} required>
              <input id="substituteFrom" type="date" {...register("substituteFrom")} className="notion-input" />
            </Field>
            <Field label="Fin" htmlFor="substituteTo" error={getError("substituteTo")} required>
              <input id="substituteTo" type="date" {...register("substituteTo")} className="notion-input" />
            </Field>
          </div>
        </>
      )}
    </form>
  );
}
