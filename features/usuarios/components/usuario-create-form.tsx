"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Role } from "@prisma/client";
import {
  usuarioCreateSchema,
  type UsuarioCreateInput,
} from "@/lib/schemas/usuario-form-schema";
import FilterSelect, { FilterOption } from "@/components/inputs/filter-select";
import Field from "@/components/inputs/field";

interface UsuarioCreateFormProps {
  /** Si el creador es SUPER_ADMIN — controla si se muestra el select de institución */
  isSuperAdmin: boolean;
  /** Lista de instituciones (solo se usa si isSuperAdmin) */
  instituciones: { id: string; name: string }[];
  /** Llamado al hacer submit con datos válidos */
  onSubmit: (data: UsuarioCreateInput) => Promise<void>;
  /** Llamado al cancelar */
  onCancel: () => void;
  /** Indica que el submit está en progreso (deshabilita botones) */
  isSubmitting: boolean;
  /** Errores que vienen del servidor (no de Zod cliente) */
  serverFieldErrors?: Record<string, string[]>;
}

const ROLE_OPTIONS_SUPER_ADMIN: FilterOption[] = [
  { value: "ADMIN", label: "Admin" },
  { value: "COORDINADOR", label: "Coordinador" },
  { value: "PROFESOR", label: "Profesor" },
];

const ROLE_OPTIONS_ADMIN: FilterOption[] = [
  { value: "COORDINADOR", label: "Coordinador" },
  { value: "PROFESOR", label: "Profesor" },
];

type FormRole = UsuarioCreateInput["role"];

export default function UsuarioCreateForm({
  isSuperAdmin,
  instituciones,
  onSubmit,
  onCancel,
  isSubmitting,
  serverFieldErrors,
}: UsuarioCreateFormProps) {
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<UsuarioCreateInput>({
    resolver: zodResolver(usuarioCreateSchema),
    defaultValues: {
      name: "",
      lastname: "",
      email: "",
      document: "",
      role: undefined as unknown as FormRole,
      institutionId: undefined,
    },
  });

  const selectedRole = watch("role");
  const showInstitutionField =
    isSuperAdmin && selectedRole && selectedRole !== "SUPER_ADMIN";

  // Las opciones de rol dependen de quién está creando
  const roleOptions = isSuperAdmin
    ? ROLE_OPTIONS_SUPER_ADMIN
    : ROLE_OPTIONS_ADMIN;

  const institucionOptions: FilterOption[] = instituciones.map((i) => ({
    value: i.id,
    label: i.name,
  }));

  // Helper para obtener el primer error de cliente o servidor por campo
  const getError = (field: keyof UsuarioCreateInput): string | undefined => {
    return errors[field]?.message ?? serverFieldErrors?.[field]?.[0];
  };

  return (
    <form
      id="usuario-create-form"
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

        <Field
          label="Apellido"
          htmlFor="lastname"
          error={getError("lastname")}
          required
        >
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

      <Field
        label="Documento"
        htmlFor="document"
        error={getError("document")}
        required
      >
        <input
          id="document"
          type="text"
          inputMode="numeric"
          {...register("document")}
          className="notion-input"
          disabled={isSubmitting}
        />
      </Field>

      <Field label="Rol" htmlFor="role" error={getError("role")} required>
        <Controller
          name="role"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={field.value ?? ""}
              onChange={field.onChange}
              options={roleOptions}
              placeholder="Selecciona un rol"
              ariaLabel="Rol del usuario"
            />
          )}
        />
      </Field>

      {showInstitutionField && (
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
                ariaLabel="Institución del usuario"
              />
            )}
          />
        </Field>
      )}
    </form>
  );
}
