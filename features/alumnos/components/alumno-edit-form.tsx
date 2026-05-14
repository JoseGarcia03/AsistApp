"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  alumnoUpdateSchema,
  type AlumnoUpdateInput,
} from "@/lib/schemas/alumno-form-schema";
import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import Field from "@/components/forms/field";
import type { AlumnoForEdit } from "../actions/update-alumno";

interface Props {
  alumno: AlumnoForEdit;
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
  onSubmit: (data: AlumnoUpdateInput) => Promise<void>;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

export default function AlumnoEditForm({
  alumno,
  isSuperAdmin,
  instituciones,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: Props) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<AlumnoUpdateInput>({
    resolver: zodResolver(alumnoUpdateSchema),
    defaultValues: {
      name: alumno.name,
      lastname: alumno.lastname,
      institutionId: alumno.institutionId ?? undefined,
    },
  });

  const institucionOptions: FilterOption[] = instituciones.map((i) => ({
    value: i.id,
    label: i.name,
  }));

  const getError = (field: keyof AlumnoUpdateInput): string | undefined =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  return (
    <form
      id="alumno-edit-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Nombre" htmlFor="edit-name" error={getError("name")} required>
          <input
            id="edit-name"
            {...register("name")}
            className="notion-input"
            disabled={isSubmitting}
          />
        </Field>
        <Field label="Apellido" htmlFor="edit-lastname" error={getError("lastname")} required>
          <input
            id="edit-lastname"
            {...register("lastname")}
            className="notion-input"
            disabled={isSubmitting}
          />
        </Field>
      </div>

      <Field label="Email" htmlFor="edit-email">
        <input
          id="edit-email"
          type="email"
          value={alumno.email}
          className="notion-input opacity-60"
          disabled
          title="El email no puede modificarse"
        />
      </Field>

      <Field label="Documento" htmlFor="edit-document">
        <input
          id="edit-document"
          value={alumno.document}
          className="notion-input opacity-60"
          disabled
          title="El documento no puede modificarse"
        />
      </Field>

      {isSuperAdmin && (
        <Field
          label="Institución"
          htmlFor="edit-institutionId"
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
              />
            )}
          />
        </Field>
      )}
    </form>
  );
}
