import { ReactNode } from "react";

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

export default function Field({
  label,
  htmlFor,
  error,
  required,
  children,
}: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium text-text-default"
      >
        {label}
        {required && <span className="ml-0.5 text-no-asistio-text">*</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs text-no-asistio-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
