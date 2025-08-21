import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { LoginForm } from "@/components/auth/LoginForm";
import { useNavigate } from "react-router-dom";
import { login } from "@/lib/api";

const Login = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string>("");

  const handleLogin = async (email: string, password: string) => {
    try {
      setError("");
      await login({ email, password });
      navigate("/chat");
    } catch (err: any) {
      setError(err.message || "Login failed. Please try again.");
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your account to continue your interview preparation journey."
    >
      <LoginForm onLogin={handleLogin} error={error} />
    </AuthLayout>
  );
};

export default Login;