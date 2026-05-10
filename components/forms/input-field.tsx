import { FieldError, UseFormRegisterReturn } from "react-hook-form";

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  registration: UseFormRegisterReturn;
  error?: FieldError;
}

export default function InputField({
  label,
  registration,
  error,
  ...props
}: InputFieldProps) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={registration.name}
        style={{
          fontSize: "var(--text-sm)",
          fontWeight: 500,
          color: "var(--color-text-default)",
        }}
      >
        {label}
      </label>
      <input
        id={registration.name}
        {...registration}
        {...props}
        className="notion-input"
      />
      {error?.message && (
        <p
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--color-no-asistio-text)",
          }}
          role="alert"
        >
          {error.message}
        </p>
      )}
    </div>
  );
}
