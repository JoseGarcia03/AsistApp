"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import Field from "@/components/forms/field";
import FilterSelect, { type FilterOption } from "@/components/forms/filter-select";
import {
  matriculaCreateSchema,
  type MatriculaCreateInput,
} from "@/lib/schemas/matricula-form-schema";
import type { MatriculaCreateDialogOptions } from "@/features/matriculas/types";

interface MatriculaCreateFormProps {
  isSuperAdmin: boolean;
  options: MatriculaCreateDialogOptions;
  isSubmitting: boolean;
  onSubmit: (data: MatriculaCreateInput) => Promise<void>;
  serverFieldErrors?: Record<string, string[]>;
  lockedInstitutionId?: string;
  lockedGroupId?: string;
}

const DEFAULT_VALUES: MatriculaCreateInput = {
  groupId: "",
  schoolYearId: "",
  studentIds: [],
  institutionId: "",
};

export default function MatriculaCreateForm({
  isSuperAdmin,
  options,
  isSubmitting,
  onSubmit,
  serverFieldErrors,
  lockedInstitutionId,
  lockedGroupId,
}: MatriculaCreateFormProps) {
  const {
    handleSubmit,
    control,
    setError,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(matriculaCreateSchema),
    defaultValues: {
      ...DEFAULT_VALUES,
      groupId: lockedGroupId ?? "",
      institutionId: lockedInstitutionId ?? options.actorInstitutionId ?? "",
    },
  });

  const [studentSearch, setStudentSearch] = useState("");

  useEffect(() => {
    reset({
      ...DEFAULT_VALUES,
      groupId: lockedGroupId ?? "",
      institutionId: lockedInstitutionId ?? options.actorInstitutionId ?? "",
    });
    setStudentSearch("");
  }, [lockedGroupId, lockedInstitutionId, options.actorInstitutionId, reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof MatriculaCreateInput, {
        type: "server",
        message: messages[0],
      });
    }
  }, [serverFieldErrors, setError]);

  const selectedInstitutionId = watch("institutionId") as string;
  const selectedSchoolYearId = watch("schoolYearId") as string;
  const selectedStudentIds = (watch("studentIds") as string[] | undefined) ?? [];

  const effectiveInstitutionId =
    lockedInstitutionId ||
    (isSuperAdmin ? selectedInstitutionId : options.actorInstitutionId || "");

  const aniosDisponibles = useMemo(
    () =>
      options.anios.filter(
        (item) => !effectiveInstitutionId || item.institutionId === effectiveInstitutionId,
      ),
    [options.anios, effectiveInstitutionId],
  );

  const gruposInstitucion = useMemo(
    () =>
      options.grupos.filter(
        (item) => !effectiveInstitutionId || item.institutionId === effectiveInstitutionId,
      ),
    [options.grupos, effectiveInstitutionId],
  );

  const gruposPorAnio = useMemo(() => {
    if (!selectedSchoolYearId) return gruposInstitucion;

    const ids = new Set(
      options.assignments
        .filter(
          (item) =>
            item.schoolYearId === selectedSchoolYearId &&
            (!effectiveInstitutionId || item.institutionId === effectiveInstitutionId),
        )
        .map((item) => item.groupId),
    );

    if (ids.size === 0) return gruposInstitucion;
    return gruposInstitucion.filter((grupo) => ids.has(grupo.id));
  }, [
    options.assignments,
    effectiveInstitutionId,
    gruposInstitucion,
    selectedSchoolYearId,
  ]);

  const alumnosDisponibles = useMemo(() => {
    const alumnosInstitucion = options.alumnos.filter(
      (item) => !effectiveInstitutionId || item.institutionId === effectiveInstitutionId,
    );

    if (!selectedSchoolYearId) return alumnosInstitucion;

    const ocupados = new Set(
      options.existingEnrollments
        .filter((item) => item.schoolYearId === selectedSchoolYearId)
        .map((item) => item.studentId),
    );

    return alumnosInstitucion.filter((item) => !ocupados.has(item.id));
  }, [
    options.alumnos,
    options.existingEnrollments,
    effectiveInstitutionId,
    selectedSchoolYearId,
  ]);

  const alumnosVisibles = useMemo(() => {
    const term = studentSearch.trim().toLowerCase();
    if (!term) return alumnosDisponibles;

    return alumnosDisponibles.filter((item) => {
      const fullName = `${item.name} ${item.lastname}`.toLowerCase();
      return fullName.includes(term) || item.document.includes(term);
    });
  }, [alumnosDisponibles, studentSearch]);

  const institucionOptions: FilterOption[] = options.instituciones.map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const anioOptions: FilterOption[] = aniosDisponibles.map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const grupoOptions: FilterOption[] = gruposPorAnio.map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const selectedVisibleCount = selectedStudentIds.filter((id) =>
    alumnosDisponibles.some((item) => item.id === id),
  ).length;

  const getError = (field: string) =>
    (errors as Record<string, { message?: string }>)[field]?.message ??
    serverFieldErrors?.[field]?.[0];

  function toggleStudent(studentId: string, checked: boolean) {
    const next = checked
      ? [...new Set([...selectedStudentIds, studentId])]
      : selectedStudentIds.filter((id) => id !== studentId);

    setValue("studentIds", next, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  const submit = handleSubmit(async (rawValues) => {
    const values = rawValues as MatriculaCreateInput;
    const availableIds = new Set(alumnosDisponibles.map((item) => item.id));
    const validStudents = values.studentIds.filter((id) => availableIds.has(id));

    if (validStudents.length === 0) {
      setError("studentIds", {
        type: "manual",
        message: "Debes seleccionar al menos un alumno disponible",
      });
      return;
    }

    await onSubmit({
      ...values,
      groupId: lockedGroupId ?? values.groupId,
      institutionId: effectiveInstitutionId || undefined,
      studentIds: validStudents,
    });
  });

  return (
    <form id="matricula-create-form" onSubmit={submit} className="flex flex-col gap-4">
      {isSuperAdmin && !lockedInstitutionId && (
        <Field
          label="Institucion"
          htmlFor="institutionId"
          error={getError("institutionId")}
          required
        >
          <Controller
            name="institutionId"
            control={control}
            render={({ field }) => (
              <FilterSelect
                value={String(field.value ?? "")}
                onChange={(value) => {
                  field.onChange(value);
                  setValue("schoolYearId", "", { shouldDirty: true });
                  if (!lockedGroupId) {
                    setValue("groupId", "", { shouldDirty: true });
                  }
                  setValue("studentIds", [], { shouldDirty: true });
                }}
                options={institucionOptions}
                placeholder="Selecciona una institucion"
                ariaLabel="Institucion"
              />
            )}
          />
        </Field>
      )}

      <Field
        label="Ano escolar"
        htmlFor="schoolYearId"
        error={getError("schoolYearId")}
        required
      >
        <Controller
          name="schoolYearId"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={String(field.value ?? "")}
              onChange={(value) => {
                field.onChange(value);
                if (!lockedGroupId) {
                  setValue("groupId", "", { shouldDirty: true });
                }
                setValue("studentIds", [], { shouldDirty: true });
              }}
              options={anioOptions}
              placeholder="Selecciona un ano"
              ariaLabel="Ano escolar"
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
              value={String(field.value ?? "")}
              onChange={field.onChange}
              options={grupoOptions}
              placeholder="Selecciona un grupo"
              ariaLabel="Grupo"
            />
          )}
        />
      </Field>

      <Field
        label="Alumnos disponibles"
        htmlFor="studentIds"
        error={getError("studentIds")}
        required
      >
        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={studentSearch}
            onChange={(event) => setStudentSearch(event.target.value)}
            placeholder="Buscar por nombre o documento"
            className="notion-input"
            disabled={isSubmitting}
            aria-label="Buscar alumnos"
          />

          <div className="rounded-md border border-border-default bg-bg-subtle px-3 py-2 text-xs text-text-secondary">
            {selectedVisibleCount} seleccionado(s) de {alumnosDisponibles.length} disponible(s)
          </div>

          <div className="max-h-52 overflow-auto rounded-md border border-border-default bg-bg-default p-2">
            {alumnosVisibles.length === 0 ? (
              <p className="px-2 py-3 text-xs text-text-muted">
                No hay alumnos disponibles para este ano.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {alumnosVisibles.map((item) => {
                  const checked = selectedStudentIds.includes(item.id);
                  return (
                    <li key={item.id}>
                      <label className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 hover:bg-bg-muted">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(event) => toggleStudent(item.id, event.target.checked)}
                          disabled={isSubmitting}
                        />
                        <span className="text-sm text-text-default">
                          {item.name} {item.lastname}
                          <span className="ml-1 text-xs text-text-muted">({item.document})</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </Field>
    </form>
  );
}
