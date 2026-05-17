"use client";

import { useForm, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import {
  grupoUpdateSchema,
  type GrupoUpdateInput,
} from "@/lib/schemas/grupo-form-schema";
import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import Field from "@/components/forms/field";
import type { GrupoConRelaciones } from "../types";

interface GrupoEditFormProps {
  grupo: GrupoConRelaciones;
  profesores: { id: string; name: string; lastname: string }[];
  onSubmit: (data: GrupoUpdateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

export default function GrupoEditForm({
  grupo,
  profesores,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: GrupoEditFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors },
  } = useForm<GrupoUpdateInput>({
    resolver: zodResolver(grupoUpdateSchema) as Resolver<GrupoUpdateInput>,
    defaultValues: {
      name: grupo.name,
      description: grupo.description ?? "",
      directorId: grupo.directorId ?? "",
    },
  });

  // Reset cuando cambia el grupo (al abrir el dialog con otro id)
  useEffect(() => {
    reset({
      name: grupo.name,
      description: grupo.description ?? "",
      directorId: grupo.directorId ?? "",
    });
  }, [grupo.id, reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof GrupoUpdateInput, {
        type: "server",
        message: messages[0],
      });
    }
  }, [serverFieldErrors, setError]);

  const getError = (field: keyof GrupoUpdateInput) =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  const profesorOptions: FilterOption[] = profesores.map((p) => ({
    value: p.id,
    label: `${p.name} ${p.lastname}`,
  }));

  return (
    <form
      id="grupo-edit-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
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
