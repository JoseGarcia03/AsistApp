"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Field from "@/components/forms/field";
import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import {
  asignacionCreateSchema,
  type AsignacionCreateInput,
} from "@/lib/schemas/asignacion-form-schema";

export interface AsignacionFormOptions {
  instituciones: { id: string; name: string }[];
  anios: { id: string; name: string }[];
  grupos: { id: string; name: string }[];
  materias: { id: string; name: string }[];
  profesores: { id: string; name: string; lastname: string }[];
  titulares: { id: string; label: string }[];
}

interface Props {
  isSuperAdmin: boolean;
  options: AsignacionFormOptions;
  onSubmit: (data: AsignacionCreateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

const DEFAULT_VALUES: AsignacionCreateInput = {
  schoolYearId: "",
  groupId: "",
  subjectId: "",
  teacherId: "",
  institutionId: "",
  isSubstitute: false,
  substitutingFor: "",
  substituteFrom: undefined,
  substituteTo: undefined,
};

export default function AsignacionCreateForm({
  isSuperAdmin,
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
    resolver: zodResolver(asignacionCreateSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const isSubstitute = watch("isSubstitute");

  useEffect(() => {
    reset(DEFAULT_VALUES);
  }, [reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof AsignacionCreateInput, {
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
    <form id="asignacion-create-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {isSuperAdmin && (
        <Field label="Institución" htmlFor="institutionId" error={getError("institutionId")} required>
          <Controller
            name="institutionId"
            control={control}
            render={({ field }) => (
              <FilterSelect
                value={String(field.value ?? "")}
                onChange={field.onChange}
                options={toOptions(options.instituciones)}
                placeholder="Selecciona una institución"
                ariaLabel="Institución"
              />
            )}
          />
        </Field>
      )}

      <Field label="Año escolar" htmlFor="schoolYearId" error={getError("schoolYearId")} required>
        <Controller
          name="schoolYearId"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={field.value ?? ""}
              onChange={field.onChange}
              options={toOptions(options.anios)}
              placeholder="Selecciona un año"
              ariaLabel="Año escolar"
            />
          )}
        />
      </Field>

      <Field label="Grupo" htmlFor="groupId" error={getError("groupId")} required>
        <Controller
          name="groupId"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={field.value ?? ""}
              onChange={field.onChange}
              options={toOptions(options.grupos)}
              placeholder="Selecciona un grupo"
              ariaLabel="Grupo"
            />
          )}
        />
      </Field>

      <Field label="Materia" htmlFor="subjectId" error={getError("subjectId")} required>
        <Controller
          name="subjectId"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={field.value ?? ""}
              onChange={field.onChange}
              options={toOptions(options.materias)}
              placeholder="Selecciona una materia"
              ariaLabel="Materia"
            />
          )}
        />
      </Field>

      <Field label="Profesor" htmlFor="teacherId" error={getError("teacherId")} required>
        <Controller
          name="teacherId"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={field.value ?? ""}
              onChange={field.onChange}
              options={profesoresOptions}
              placeholder="Selecciona un profesor"
              ariaLabel="Profesor"
            />
          )}
        />
      </Field>

      <label className="inline-flex items-center gap-2 text-sm text-text-default">
        <input type="checkbox" {...register("isSubstitute")} disabled={isSubmitting} />
        Es suplencia
      </label>

      {isSubstitute && (
        <>
          <Field label="Asignación titular" htmlFor="substitutingFor" error={getError("substitutingFor")} required>
            <Controller
              name="substitutingFor"
              control={control}
              render={({ field }) => (
                <FilterSelect
                  value={String(field.value ?? "")}
                  onChange={field.onChange}
                  options={titularesOptions}
                  placeholder="Selecciona titular"
                  ariaLabel="Asignación titular"
                />
              )}
            />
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
