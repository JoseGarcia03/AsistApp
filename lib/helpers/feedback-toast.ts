import { toast, ExternalToast } from "sonner";

export const feedback = {
  loading: (msg: string, options?: ExternalToast) =>
    toast.loading(msg, options),

  success: (msg: string, options?: ExternalToast) =>
    toast.success(msg, {
      duration: 3000,
      ...options,
    }),

  error: (msg: string, options?: ExternalToast) =>
    toast.error(msg, {
      duration: 5000, // más tiempo para que el usuario lo lea
      ...options,
    }),

  warning: (msg: string, options?: ExternalToast) =>
    toast.warning(msg, {
      duration: 4000,
      ...options,
    }),

  info: (msg: string, options?: ExternalToast) =>
    toast.info(msg, {
      duration: 3000,
      ...options,
    }),

  dismiss: (id?: string | number) => toast.dismiss(id),

  promise: <T>(
    promise: Promise<T>,
    msgs: {
      loading: string;
      success: string;
      error: string;
    },
  ) =>
    toast.promise(promise, {
      loading: msgs.loading,
      success: msgs.success,
      error: msgs.error,
    }),
};
