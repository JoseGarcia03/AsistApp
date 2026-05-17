"use client";

import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import {
  materiaUpdateSchema,
  type MateriaUpdateInput,
} from "@/lib/schemas/materia-form-schema";
import Field from "@/components/forms/field";
import type { MateriaConRelaciones } from "../types";

interface MateriaEditFormProps {
  materia: MateriaConRelaciones;
  onSubmit: (data: MateriaUpdateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

export default function MateriaEditForm({
  materia,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: MateriaEditFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<MateriaUpdateInput>({
    resolver: zodResolver(materiaUpdateSchema) as Resolver<MateriaUpdateInput>,
    defaultValues: {
      name: materia.name,
      code: materia.code ?? "",
      description: materia.description ?? "",
    },
  });

  useEffect(() => {
    reset({
      name: materia.name,
      code: materia.code ?? "",
      description: materia.description ?? "",
    });
  }, [materia.id, reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof MateriaUpdateInput, {
        type: "server",
        message: messages[0],
      });
    }
  }, [serverFieldErrors, setError]);

  const getError = (field: keyof MateriaUpdateInput) =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  return (
    <form
      id="materia-edit-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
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
        />
      </Field>

      <Field label="Código" htmlFor="code" error={getError("code")}>
        <input
          id="code"
          type="text"
          {...register("code")}
          className="notion-input uppercase"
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
    </form>
  );
}
