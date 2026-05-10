"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import FormDialog from "@/components/ui/form-dialog";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import UsuarioEditForm from "./usuario-edit-form";
import type { UsuarioUpdateInput } from "@/lib/schemas/usuario-form-schema";
import {
  getUsuarioForEdit,
  updateUsuarioAction,
  type UsuarioForEdit,
} from "../services/update-usuario";
import UsuarioFormSkeleton from "./usuario-form-skeleton";
import { Check } from "lucide-react";

type DialogState =
  | {
      phase: "form";
      serverError?: string;
      fieldErrors?: Record<string, string[]>;
    }
  | { phase: "success" };

interface Props {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
}

export default function UsuarioEditDialog({
  isSuperAdmin,
  instituciones,
}: Props) {
  const dialog = useDialogParam("editar");
  const usuarioId = dialog.value;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [usuario, setUsuario] = useState<UsuarioForEdit | null>(null);
  const [state, setState] = useState<DialogState>({ phase: "form" });

  useEffect(() => {
    if (!dialog.isOpen || !usuarioId) return;

    let cancelled = false;
    setLoading(true);
    setState({ phase: "form" });
    setUsuario(null);

    getUsuarioForEdit(usuarioId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        setUsuario(res.usuario);
      } else {
        setState({ phase: "form", serverError: res.error });
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [dialog.isOpen, usuarioId]);

  async function handleSubmit(data: UsuarioUpdateInput) {
    if (!usuarioId) return;

    setIsSubmitting(true);
    const result = await updateUsuarioAction(usuarioId, data);

    if (result.success) {
      setState({ phase: "success" });

      toast.success("Usuario actualizado", {
        description: `Los cambios en ${data.name} se guardaron.`,
      });

      setTimeout(() => {
        dialog.close();
        setIsSubmitting(false);
      }, 1000);
    } else {
      setState({
        phase: "form",
        serverError: result.error,
        fieldErrors: result.fieldErrors,
      });
      setIsSubmitting(false);
    }
  }

  // Footer con clases de tu globals.css
  const footer =
    state.phase === "form" ? (
      <>
        <button
          type="button"
          onClick={dialog.close}
          className="btn-secondary"
          disabled={isSubmitting}
        >
          Cancelar
        </button>
        <button
          type="submit"
          form="usuario-edit-form"
          className="btn-primary"
          disabled={isSubmitting || loading}
        >
          {isSubmitting ? "Guardando..." : "Guardar cambios"}
        </button>
      </>
    ) : (
      // Botón de éxito usando tu color 'asistio'
      <button
        type="button"
        className="btn-primary"
        style={{
          backgroundColor: "var(--color-asistio-solid)",
          border: "none",
        }}
        disabled
      >
        ✓ Actualizado
      </button>
    );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Editar usuario"
      description={
        state.phase === "success"
          ? "Cambios aplicados"
          : "Ajusta los detalles del perfil"
      }
      footer={footer}
    >
      {state.phase === "success" ? (
        <div className="flex flex-col items-center justify-center py-12 animate-in fade-in zoom-in duration-300">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-full"
            style={{
              backgroundColor: "var(--color-asistio-bg)",
              color: "var(--color-asistio-text)",
            }}
          >
            <Check className="h-6 w-6" strokeWidth={3} />
          </div>
          <p className="text-[14px] font-medium text-(--color-text-default)">
            ¡Actualización exitosa!
          </p>
          <p className="text-[12px] text-text-muted mt-1">
            Cerrando ventana...
          </p>
        </div>
      ) : loading ? (
        <UsuarioFormSkeleton />
      ) : (
        <>
          {/* ALERTAS DE ERROR CON TUS VARIABLES */}
          {state.phase === "form" && state.serverError && (
            <div
              className="mb-4 rounded-md border px-3 py-2 text-[13px]"
              style={{
                backgroundColor: "var(--color-no-asistio-bg)",
                color: "var(--color-no-asistio-text)",
                borderColor: "var(--color-no-asistio-border)",
              }}
            >
              {state.serverError}
            </div>
          )}

          {usuario && (
            <UsuarioEditForm
              usuario={usuario}
              isSuperAdmin={isSuperAdmin}
              instituciones={instituciones}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              serverFieldErrors={
                state.phase === "form" ? state.fieldErrors : undefined
              }
            />
          )}
        </>
      )}
    </FormDialog>
  );
}
