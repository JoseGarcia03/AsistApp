"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import Field from "@/components/forms/field";
import FilterSelect, { type FilterOption } from "@/components/forms/filter-select";
import {
  matriculaUpdateSchema,
  type MatriculaUpdateInput,
} from "@/lib/schemas/matricula-form-schema";
import type { MatriculaConRelaciones } from "@/features/matriculas/types";

interface MatriculaTransferFormProps {
  matricula: MatriculaConRelaciones;
  grupos: { id: string; name: string; institutionId: string }[];
  onSubmit: (data: MatriculaUpdateInput) => Promise<void>;
  serverFieldErrors?: Record<string, string[]>;
}

export default function MatriculaTransferForm({
  matricula,
  grupos,
  onSubmit,
  serverFieldErrors,
}: MatriculaTransferFormProps) {
  const {
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(matriculaUpdateSchema),
    defaultValues: { groupId: "" },
  });

  useEffect(() => {
    reset({ groupId: "" });
  }, [matricula.id, reset]);

  useEffect(() => {
    if (!serverFieldErrors) return;
    for (const [field, messages] of Object.entries(serverFieldErrors)) {
      setError(field as keyof MatriculaUpdateInput, {
        type: "server",
        message: messages[0],
      });
    }
  }, [serverFieldErrors, setError]);

  const opcionesGrupo: FilterOption[] = grupos
    .filter(
      (item) =>
        item.institutionId === matricula.institutionId && item.id !== matricula.groupId,
    )
    .map((item) => ({ value: item.id, label: item.name }));

  const getError = (field: string) =>
    (errors as Record<string, { message?: string }>)[field]?.message ??
    serverFieldErrors?.[field]?.[0];

  const submit = handleSubmit(async (rawValues) => {
    await onSubmit(rawValues as MatriculaUpdateInput);
  });

  return (
    <form id="matricula-transfer-form" onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Grupo actual" htmlFor="grupo-actual">
        <input
          id="grupo-actual"
          value={matricula.group.name}
          className="notion-input opacity-60"
          disabled
        />
      </Field>

      <Field label="Nuevo grupo" htmlFor="groupId" error={getError("groupId")} required>
        <Controller
          name="groupId"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={String(field.value ?? "")}
              onChange={field.onChange}
              options={opcionesGrupo}
              placeholder="Selecciona el nuevo grupo"
              ariaLabel="Nuevo grupo"
            />
          )}
        />
      </Field>
    </form>
  );
}
