"use client";

import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import {
  anioUpdateSchema,
  type AnioUpdateInput,
} from "@/lib/schemas/anio-form-schema";
import Field from "@/components/forms/field";
import type { AnioConRelaciones } from "../types";

interface AnioEditFormProps {
  anio: AnioConRelaciones;
  onSubmit: (data: AnioUpdateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

function toDateInput(d: Date | string): string {
  const date = d instanceof Date ? d : new Date(d);
  return date.toISOString().slice(0, 10);
}

export default function AnioEditForm({
  anio,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: AnioEditFormProps) {
  const buildDefaults = () =>
    ({
      name: anio.name,
      startDate: toDateInput(anio.startDate),
      endDate: toDateInput(anio.endDate),
    }) as unknown as AnioUpdateInput;

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<AnioUpdateInput>({
    resolver: zodResolver(anioUpdateSchema) as Resolver<AnioUpdateInput>,
    defaultValues: buildDefaults(),
  });

  useEffect(() => {
    reset(buildDefaults());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anio.id, reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof AnioUpdateInput, {
        type: "server",
        message: messages[0],
      });
    }
  }, [serverFieldErrors, setError]);

  const getError = (field: keyof AnioUpdateInput) =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  return (
    <form
      id="anio-edit-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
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
