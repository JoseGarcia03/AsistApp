export default function LoginHeader() {
  return (
    <div className="mb-6 text-center">
      <h1
        style={{
          fontSize: "var(--text-xl)",
          fontWeight: 600,
          color: "var(--color-text-default)",
        }}
      >
        Bienvenido a AsistApp
      </h1>
      <p
        style={{
          fontSize: "var(--text-sm)",
          color: "var(--color-text-secondary)",
          marginTop: "var(--spacing-1)",
        }}
      >
        Inicia sesión en tu cuenta
      </p>
    </div>
  );
}
