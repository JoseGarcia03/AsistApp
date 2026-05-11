"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import InputField from "@/components/forms/input-field";
import {
  institutionRegisterSchema,
  type InstitutionRegisterInput,
} from "@/lib/schemas/institution-form-schema";
import { registerInstitutionAction } from "../actions/register-institution";
import { feedback } from "@/lib/helpers/feedback-toast";

interface Props {
  onSuccess: () => void;
}

export default function InstitutionRegisterForm({ onSuccess }: Props) {
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<InstitutionRegisterInput>({
    resolver: zodResolver(institutionRegisterSchema),
    defaultValues: {
      name: "",
      slug: "",
      email: "",
      phone: "",
      adminName: "",
      adminLastname: "",
      adminEmail: "",
      adminDocument: "",
      adminPassword: "",
      adminPasswordConfirmation: "",
    },
  });

  const onSubmit = (data: InstitutionRegisterInput) => {
    startTransition(async () => {
      const loadingToast = feedback.loading("Creando institución...");

      const result = await registerInstitutionAction(data);

      feedback.dismiss(loadingToast);

      if (result.success) {
        feedback.success("Institución y cuenta de administrador creadas");
        onSuccess();
      } else {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            if (messages && messages.length > 0) {
              setError(field as keyof InstitutionRegisterInput, {
                type: "manual",
                message: messages[0],
              });
            }
          }
          feedback.error("Revisa los campos marcados e inténtalo de nuevo.");
        } else {
          feedback.error(
            result.error ?? "Error desconocido al crear la institución.",
          );
        }
      }
    });
  };

  return (
    <form
      id="institucion-register-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
    >
      {/* ── Institución ── */}
      <fieldset className="flex flex-col gap-5">
        <legend className="text-md font-semibold text-text-default mb-2">
          Datos de la institución
        </legend>

        <InputField
          label="Nombre de la institución *"
          type="text"
          placeholder="Colegio San José"
          autoComplete="organization"
          disabled={isPending}
          registration={register("name")}
          error={errors.name}
        />

        <InputField
          label="Slug"
          type="text"
          placeholder="colegio-san-jose (opcional, se genera solo)"
          autoComplete="off"
          disabled={isPending}
          registration={register("slug")}
          error={errors.slug}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            label="Correo electrónico"
            type="email"
            placeholder="colegio@sanjose.edu.co"
            autoComplete="email"
            disabled={isPending}
            registration={register("email")}
            error={errors.email}
          />
          <InputField
            label="Teléfono"
            type="tel"
            placeholder="+57 601 123 4567"
            autoComplete="tel"
            disabled={isPending}
            registration={register("phone")}
            error={errors.phone}
          />
        </div>
      </fieldset>

      {/* ── Administrador ── */}
      <fieldset className="flex flex-col gap-4">
        <legend className="text-md font-semibold text-text-default mb-2">
          Datos del administrador
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            label="Nombre *"
            type="text"
            placeholder="María"
            autoComplete="given-name"
            disabled={isPending}
            registration={register("adminName")}
            error={errors.adminName}
          />
          <InputField
            label="Apellido *"
            type="text"
            placeholder="González"
            autoComplete="family-name"
            disabled={isPending}
            registration={register("adminLastname")}
            error={errors.adminLastname}
          />
        </div>

        <InputField
          label="Correo electrónico *"
          type="email"
          placeholder="maria.gonzalez@sanjose.edu.co"
          autoComplete="email"
          disabled={isPending}
          registration={register("adminEmail")}
          error={errors.adminEmail}
        />

        <InputField
          label="Documento *"
          type="text"
          inputMode="numeric"
          placeholder="1234567890"
          autoComplete="off"
          disabled={isPending}
          registration={register("adminDocument")}
          error={errors.adminDocument}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            label="Contraseña *"
            type="password"
            placeholder="Mínimo 8 caracteres"
            autoComplete="new-password"
            disabled={isPending}
            registration={register("adminPassword")}
            error={errors.adminPassword}
          />
          <InputField
            label="Confirmar contraseña *"
            type="password"
            placeholder="Repite la contraseña"
            autoComplete="new-password"
            disabled={isPending}
            registration={register("adminPasswordConfirmation")}
            error={errors.adminPasswordConfirmation}
          />
        </div>
        <InputField
          label="Código de registro *"
          type="text"
          placeholder="Código provisto por la administración"
          autoComplete="off"
          disabled={isPending}
          registration={register("registrationCode")}
          error={errors.registrationCode}
        />
      </fieldset>

      <button
        type="submit"
        disabled={isPending}
        className="btn-primary mt-2 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
        style={{ height: "38px" }}
      >
        {isPending ? "Creando..." : "Crear institución"}
      </button>
    </form>
  );
}
