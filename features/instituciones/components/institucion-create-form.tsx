"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Field from "@/components/forms/field";
import {
  institutionCreateSchema,
  type InstitutionCreateInput,
} from "@/lib/schemas/institution-form-schema";

interface Props {
  onSubmit: (data: InstitutionCreateInput) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

export default function InstitucionCreateForm({
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InstitutionCreateInput>({
    resolver: zodResolver(institutionCreateSchema),
    defaultValues: { name: "", slug: "", email: "", phone: "" },
  });

  const getError = (field: keyof InstitutionCreateInput): string | undefined =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  return (
    <form
      id="institucion-create-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      <Field
        label="Nombre de la institución"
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
          placeholder="Colegio San José"
          autoComplete="organization"
        />
      </Field>

      <Field label="Slug" htmlFor="slug" error={getError("slug")}>
        <input
          id="slug"
          type="text"
          {...register("slug")}
          className="notion-input"
          disabled={isSubmitting}
          placeholder="colegio-san-jose (opcional, se genera solo)"
          autoComplete="off"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Correo electrónico"
          htmlFor="email"
          error={getError("email")}
        >
          <input
            id="email"
            type="email"
            {...register("email")}
            className="notion-input"
            disabled={isSubmitting}
            placeholder="colegio@sanjose.edu.co"
            autoComplete="email"
          />
        </Field>

        <Field label="Teléfono" htmlFor="phone" error={getError("phone")}>
          <input
            id="phone"
            type="tel"
            {...register("phone")}
            className="notion-input"
            disabled={isSubmitting}
            placeholder="+57 601 123 4567"
            autoComplete="tel"
          />
        </Field>
      </div>
    </form>
  );
}
