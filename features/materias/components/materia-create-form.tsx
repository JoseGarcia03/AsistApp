"use client";

import { useForm, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import {
  materiaCreateSchema,
  type MateriaCreateInput,
} from "@/lib/schemas/materia-form-schema";
import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import Field from "@/components/forms/field";

interface MateriaCreateFormProps {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
  onSubmit: (data: MateriaCreateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

const DEFAULT_VALUES: MateriaCreateInput = {
  name: "",
  code: "",
  description: "",
  institutionId: "",
};

export default function MateriaCreateForm({
  isSuperAdmin,
  instituciones,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: MateriaCreateFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors },
  } = useForm<MateriaCreateInput>({
    resolver: zodResolver(materiaCreateSchema) as Resolver<MateriaCreateInput>,
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    reset(DEFAULT_VALUES);
  }, [reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof MateriaCreateInput, {
        type: "server",
        message: messages[0],
      });
    }
  }, [serverFieldErrors, setError]);

  const getError = (field: keyof MateriaCreateInput) =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  const institucionOptions: FilterOption[] = instituciones.map((i) => ({
    value: i.id,
    label: i.name,
  }));

  return (
    <form
      id="materia-create-form"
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
                ariaLabel="Institución de la materia"
              />
            )}
          />
        </Field>
      )}

      <Field
        label="Nombre de la materia"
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
          placeholder="Ej: Matemáticas"
        />
      </Field>

      <Field label="Código" htmlFor="code" error={getError("code")}>
        <input
          id="code"
          type="text"
          {...register("code")}
          className="notion-input uppercase"
          disabled={isSubmitting}
          placeholder="Ej: MAT"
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
          placeholder="Ej: Materia obligatoria de grado 10"
        />
      </Field>
    </form>
  );
}
