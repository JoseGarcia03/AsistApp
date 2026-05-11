"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import Field from "@/components/forms/field";
import type { InstitutionForEdit } from "../actions/update-institution";
import {
  InstitutionUpdateInput,
  institutionUpdateSchema,
} from "@/lib/schemas/institution-form-schema";

type InstitutionEditInput = z.infer<typeof institutionUpdateSchema>;

const ESTADO_OPTIONS: FilterOption[] = [
  { value: "true", label: "Activo" },
  { value: "false", label: "Inactivo" },
];

interface Props {
  institution: InstitutionForEdit;
  onSubmit: (data: InstitutionUpdateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

export default function InstitucionEditForm({
  institution,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: Props) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<InstitutionUpdateInput>({
    resolver: zodResolver(institutionUpdateSchema),
    defaultValues: {
      name: institution.name,
      email: institution.email ?? "",
      phone: institution.phone ?? "",
      active: institution.active,
    },
  });

  const getError = (field: keyof InstitutionEditInput) =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  return (
    <form
      id="institucion-edit-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      <Field
        label="Nombre"
        htmlFor="edit-name"
        error={getError("name")}
        required
      >
        <input
          id="edit-name"
          {...register("name")}
          className="notion-input"
          disabled={isSubmitting}
        />
      </Field>

      <Field label="Slug" htmlFor="edit-slug">
        <input
          id="edit-slug"
          value={institution.slug}
          className="notion-input"
          disabled
          readOnly
        />
        <p className="mt-0.5 text-xs text-text-muted">
          El slug no se puede modificar.
        </p>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Correo electrónico"
          htmlFor="edit-email"
          error={getError("email")}
        >
          <input
            id="edit-email"
            type="email"
            {...register("email")}
            className="notion-input"
            disabled={isSubmitting}
          />
        </Field>

        <Field label="Teléfono" htmlFor="edit-phone" error={getError("phone")}>
          <input
            id="edit-phone"
            type="tel"
            {...register("phone")}
            className="notion-input"
            disabled={isSubmitting}
          />
        </Field>
      </div>

      <Field
        label="Estado"
        htmlFor="edit-active"
        error={getError("active")}
        required
      >
        <Controller
          name="active"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={String(field.value)}
              onChange={(val) => field.onChange(val === "true")}
              options={ESTADO_OPTIONS}
              ariaLabel="Filtrar por estado"
            />
          )}
        />
      </Field>
    </form>
  );
}
