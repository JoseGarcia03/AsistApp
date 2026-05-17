"use client";

import { useForm, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import {
  anioCreateSchema,
  type AnioCreateInput,
} from "@/lib/schemas/anio-form-schema";
import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import Field from "@/components/forms/field";

interface AnioCreateFormProps {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
  onSubmit: (data: AnioCreateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

// Los inputs <input type="date"> trabajan con strings "YYYY-MM-DD".
// El schema de Zod los convierte a Date al validar (z.preprocess).
const DEFAULT_VALUES = {
  name: "",
  startDate: "",
  endDate: "",
  institutionId: "",
} as unknown as AnioCreateInput;

export default function AnioCreateForm({
  isSuperAdmin,
  instituciones,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: AnioCreateFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors },
  } = useForm<AnioCreateInput>({
    resolver: zodResolver(anioCreateSchema) as Resolver<AnioCreateInput>,
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    reset(DEFAULT_VALUES);
  }, [reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof AnioCreateInput, {
        type: "server",
        message: messages[0],
      });
    }
  }, [serverFieldErrors, setError]);

  const getError = (field: keyof AnioCreateInput) =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  const institucionOptions: FilterOption[] = instituciones.map((i) => ({
    value: i.id,
    label: i.name,
  }));

  return (
    <form
      id="anio-create-form"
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
                value={(field.value as string | undefined) ?? ""}
                onChange={field.onChange}
                options={institucionOptions}
                placeholder="Selecciona una institución"
                ariaLabel="Institución del año escolar"
              />
            )}
          />
        </Field>
      )}

      <Field
        label="Nombre"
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
          placeholder="Ej: 2026 o 2026-2027"
        />
      </Field>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          label="Fecha de inicio"
          htmlFor="startDate"
          error={getError("startDate")}
          required
        >
          <input
            id="startDate"
            type="date"
            {...register("startDate")}
            className="notion-input"
            disabled={isSubmitting}
          />
        </Field>

        <Field
          label="Fecha de fin"
          htmlFor="endDate"
          error={getError("endDate")}
          required
        >
          <input
            id="endDate"
            type="date"
            {...register("endDate")}
            className="notion-input"
            disabled={isSubmitting}
          />
        </Field>
      </div>
    </form>
  );
}
