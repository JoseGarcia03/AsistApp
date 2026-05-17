"use client";

import { useForm, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import {
  grupoCreateSchema,
  type GrupoCreateInput,
} from "@/lib/schemas/grupo-form-schema";
import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import Field from "@/components/forms/field";

interface GrupoCreateFormProps {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
  profesores: { id: string; name: string; lastname: string }[];
  onSubmit: (data: GrupoCreateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

const DEFAULT_VALUES: GrupoCreateInput = {
  name: "",
  description: "",
  directorId: "",
  institutionId: "",
};

export default function GrupoCreateForm({
  isSuperAdmin,
  instituciones,
  profesores,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: GrupoCreateFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors },
  } = useForm<GrupoCreateInput>({
    resolver: zodResolver(grupoCreateSchema) as Resolver<GrupoCreateInput>,
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    reset(DEFAULT_VALUES);
  }, [reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof GrupoCreateInput, {
        type: "server",
        message: messages[0],
      });
    }
  }, [serverFieldErrors, setError]);

  const getError = (field: keyof GrupoCreateInput) =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  const institucionOptions: FilterOption[] = instituciones.map((i) => ({
    value: i.id,
    label: i.name,
  }));

  const profesorOptions: FilterOption[] = profesores.map((p) => ({
    value: p.id,
    label: `${p.name} ${p.lastname}`,
  }));

  return (
    <form
      id="grupo-create-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      {isSuperAdmin && (
        <Field
          label="Institución"
          htmlFor="institutionId"
          error={getError("institutionId")}
          required
        >
          <Controller
            name="institutionId"
            control={control}
            render={({ field }) => (
              <FilterSelect
                value={field.value ?? ""}
                onChange={field.onChange}
                options={institucionOptions}
                placeholder="Selecciona una institución"
                ariaLabel="Institución del grupo"
              />
            )}
          />
        </Field>
      )}

      <Field
        label="Nombre del grupo"
        htmlFor="name"
        error={getError("name")}
        required
      >
        <input
          id="name"
          type="text"
          {...register("name")}
          className="notion-input"
          disabled={isSubmitting}
          placeholder="Ej: Grado 10A"
        />
      </Field>

      <Field
        label="Descripción"
        htmlFor="description"
        error={getError("description")}
      >
        <input
          id="description"
          type="text"
          {...register("description")}
          className="notion-input"
          disabled={isSubmitting}
          placeholder="Ej: Grupo de bachillerato nocturno"
        />
      </Field>

      <Field
        label="Director de curso"
        htmlFor="directorId"
        error={getError("directorId")}
      >
        <Controller
          name="directorId"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={field.value ?? ""}
              onChange={field.onChange}
              options={profesorOptions}
              placeholder="Sin director asignado"
              ariaLabel="Director de curso"
            />
          )}
        />
      </Field>
    </form>
  );
}
