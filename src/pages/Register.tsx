import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80, "Name is too long"),
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(6, "Use at least 6 characters"),
  height_cm: z
    .string()
    .optional()
    .refine(
      (value) => !value || value.trim() === "" || (!Number.isNaN(Number(value)) && Number(value) > 0 && Number(value) < 300),
      "Enter a height between 1 and 299 cm",
    ),
});

type RegisterValues = z.infer<typeof registerSchema>;

export default function Register() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", height_cm: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const height = values.height_cm?.trim() ? Number(values.height_cm) : undefined;
      const user = await registerUser({
        email: values.email,
        password: values.password,
        name: values.name.trim(),
        ...(height !== undefined ? { height_cm: height } : {}),
      });
      toast.success(`Account created — welcome, ${user.name.split(" ")[0] || "friend"}`);
      navigate("/", { replace: true });
    } catch (error) {
      const message = getErrorMessage(error, "Unable to create your account. Please try again.");
      setError("root", { message });
    }
  });

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start with a few details — you can refine everything later."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary hover:text-primary-dark">
            Sign in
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

        <Field label="Name" htmlFor="name" error={errors.name?.message}>
          <Input
            id="name"
            autoComplete="name"
            placeholder="Alex Morgan"
            invalid={Boolean(errors.name)}
            {...register("name")}
          />
        </Field>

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

        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <Field label="Password" htmlFor="password" error={errors.password?.message} hint="At least 6 characters.">
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Create a password"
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

          <Field label="Height (optional)" htmlFor="height_cm" error={errors.height_cm?.message}>
            <Input
              id="height_cm"
              type="number"
              inputMode="decimal"
              min={1}
              max={299}
              step="0.1"
              placeholder="175"
              suffix="cm"
              invalid={Boolean(errors.height_cm)}
              {...register("height_cm")}
            />
          </Field>
        </div>

        <Button type="submit" fullWidth loading={isSubmitting} loadingText="Creating account…" className="mt-1">
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
