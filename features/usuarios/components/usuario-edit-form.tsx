"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  usuarioUpdateSchema,
  type UsuarioUpdateInput,
} from "@/lib/schemas/usuario-form-schema";
import FilterSelect, { FilterOption } from "@/components/inputs/filter-select";
import Field from "@/components/inputs/field";
import { UsuarioForEdit } from "../services/update-usuario";

interface UsuarioEditFormProps {
  usuario: UsuarioForEdit;
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
  onSubmit: (data: UsuarioUpdateInput) => Promise<void>;
  isSubmitting: boolean;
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

const ESTADO_OPTIONS: FilterOption[] = [
  { value: "true", label: "Activo" },
  { value: "false", label: "Inactivo" },
];

export default function UsuarioEditForm({
  usuario,
  isSuperAdmin,
  instituciones,
  onSubmit,
  isSubmitting,
  serverFieldErrors,
}: UsuarioEditFormProps) {
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<UsuarioUpdateInput>({
    resolver: zodResolver(usuarioUpdateSchema),
    defaultValues: {
      name: usuario.name,
      lastname: usuario.lastname,
      role: usuario.role,
      active: usuario.active,
      institutionId: usuario.institutionId ?? undefined,
    },
  });

  const selectedRole = watch("role");
  const showInstitutionField = isSuperAdmin && selectedRole !== "SUPER_ADMIN";

  const roleOptions = isSuperAdmin
    ? ROLE_OPTIONS_SUPER_ADMIN
    : ROLE_OPTIONS_ADMIN;
  const institucionOptions = instituciones.map((i) => ({
    value: i.id,
    label: i.name,
  }));

  const getError = (field: keyof UsuarioUpdateInput) =>
    errors[field]?.message ?? serverFieldErrors?.[field]?.[0];

  return (
    <form
      id="usuario-edit-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
        <Field
          label="Apellido"
          htmlFor="edit-lastname"
          error={getError("lastname")}
          required
        >
          <input
            id="edit-lastname"
            {...register("lastname")}
            className="notion-input"
            disabled={isSubmitting}
          />
        </Field>
      </div>

      <Field label="Rol" htmlFor="edit-role" error={getError("role")} required>
        <Controller
          name="role"
          control={control}
          render={({ field }) => (
            <FilterSelect
              value={field.value}
              onChange={field.onChange}
              options={roleOptions}
              placeholder="Selecciona un rol"
            />
          )}
        />
      </Field>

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
            />
          )}
        />
      </Field>

      {showInstitutionField && (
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
