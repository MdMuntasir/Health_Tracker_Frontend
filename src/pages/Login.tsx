import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/providers/AuthProvider";
import { getErrorMessage } from "@/lib/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { IconButton } from "@/components/ui/IconButton";

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

interface LocationState {
  from?: string;
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name.split(" ")[0] || "there"}`);
      const from = (location.state as LocationState | null)?.from;
      navigate(from && from.startsWith("/") && from !== "/login" ? from : "/", { replace: true });
    } catch (error) {
      const message = getErrorMessage(error, "Unable to sign in. Please try again.");
      setError("root", { message });
    }
  });

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to pick up your routines, meals, and progress."
      footer={
        <>
          New to Health Tracker?{" "}
          <Link to="/register" className="font-semibold text-primary hover:text-primary-dark">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {errors.root?.message ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-accent-red/20 bg-accent-red-soft px-3.5 py-3 text-[13px] text-[#B23C3C]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errors.root.message}</span>
          </div>
        ) : null}

        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </Field>

        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              invalid={Boolean(errors.password)}
              className="pr-11"
              {...register("password")}
            />
            <IconButton
              label={showPassword ? "Hide password" : "Show password"}
              size="sm"
              onClick={() => setShowPassword((current) => !current)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2"
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </IconButton>
          </div>
        </Field>

        <Button type="submit" fullWidth loading={isSubmitting} loadingText="Signing in…" className="mt-1">
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
