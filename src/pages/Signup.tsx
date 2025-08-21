import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { SignupForm } from "@/components/auth/SignupForm";
import { useNavigate } from "react-router-dom";
import { register } from "@/lib/api";

const Signup = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string>("");

  const handleSignup = async (name: string, email: string, password: string) => {
    try {
      setError("");
      await register({ name, email, password });
      navigate("/chat");
    } catch (err: any) {
      setError(err.message || "Registration failed. Please try again.");
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join thousands of developers who are mastering technical interviews with AI guidance."
    >
      <SignupForm onSignup={handleSignup} error={error} />
    </AuthLayout>
  );
};

export default Signup;