"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  alumnoCreateSchema,
  type AlumnoCreateInput,
} from "@/lib/schemas/alumno-form-schema";
import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import Field from "@/components/forms/field";

interface Props {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
  onSubmit: (data: AlumnoCreateInput) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
  serverFieldErrors?: Record<string, string[]>;
}

export default function AlumnoCreateForm({
  isSuperAdmin,
  instituciones,
  onSubmit,
  onCancel,
  isSubmitting,
  serverFieldErrors,
}: Props) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<AlumnoCreateInput>({
    resolver: zodResolver(alumnoCreateSchema),
    defaultValues: {
      name: "",
      lastname: "",
      email: "",
      document: "",
      institutionId: undefined,
    },
  });

  const institucionOptions: FilterOption[] = instituciones.map((i) => ({
    value: i.id,
    label: i.name,
  }));

  const getError = (field: keyof AlumnoCreateInput): string | undefined =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  return (
    <form
      id="alumno-create-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Nombre" htmlFor="name" error={getError("name")} required>
          <input
            id="name"
            type="text"
            {...register("name")}
            className="notion-input"
            disabled={isSubmitting}
            autoComplete="given-name"
          />
        </Field>

        <Field label="Apellido" htmlFor="lastname" error={getError("lastname")} required>
          <input
            id="lastname"
            type="text"
            {...register("lastname")}
            className="notion-input"
            disabled={isSubmitting}
            autoComplete="family-name"
          />
        </Field>
      </div>

      <Field label="Email" htmlFor="email" error={getError("email")} required>
        <input
          id="email"
          type="email"
          {...register("email")}
          className="notion-input"
          disabled={isSubmitting}
          autoComplete="email"
        />
      </Field>

      <Field label="Documento" htmlFor="document" error={getError("document")} required>
        <input
          id="document"
          type="text"
          inputMode="numeric"
          {...register("document")}
          className="notion-input"
          disabled={isSubmitting}
        />
      </Field>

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
                ariaLabel="Institución del alumno"
              />
            )}
          />
        </Field>
      )}
    </form>
  );
}
