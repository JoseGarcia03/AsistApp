import LoginFooter from "./login-footer";
import LoginForm from "./login-form";
import LoginHeader from "./login-header";
import LoginLogo from "./login-logo";

export default function LoginContainer() {
  return (
    <div className="w-full max-w-md rounded-2xl border border-[#e8e8e5] bg-white p-6 shadow-sm sm:p-8">
      <LoginLogo />

      <LoginHeader />

      <LoginForm />

      <LoginFooter />
    </div>
  );
}
