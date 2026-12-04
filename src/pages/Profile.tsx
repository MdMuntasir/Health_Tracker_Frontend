import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Mail, Ruler, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { authApi, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80, "Name is too long"),
  avatar_url: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^https?:\/\/.+/i.test(value),
      "Enter a valid http(s) image URL",
    ),
  height_cm: z
    .string()
    .optional()
    .refine(
      (value) => !value || value.trim() === "" || (!Number.isNaN(Number(value)) && Number(value) > 0 && Number(value) < 300),
      "Enter a height between 1 and 299 cm",
    ),
});

type ProfileValues = z.infer<typeof profileSchema>;

export default function Profile() {
  const { user, refreshMe } = useAuth();
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar_url ?? "");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? "",
      avatar_url: user?.avatar_url ?? "",
      height_cm: user?.height_cm != null ? String(user.height_cm) : "",
    },
  });

  const watchedName = watch("name");
  const watchedAvatar = watch("avatar_url");

  useEffect(() => {
    if (!user) return;
    reset({
      name: user.name,
      avatar_url: user.avatar_url ?? "",
      height_cm: user.height_cm != null ? String(user.height_cm) : "",
    });
    setAvatarPreview(user.avatar_url ?? "");
  }, [user, reset]);

  useEffect(() => {
    setAvatarPreview(watchedAvatar ?? "");
  }, [watchedAvatar]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const height = values.height_cm?.trim() ? Number(values.height_cm) : undefined;
      await authApi.updateProfile({
        name: values.name.trim(),
        avatar_url: values.avatar_url.trim(),
        ...(height !== undefined ? { height_cm: height } : {}),
      });
      // Refresh the canonical profile from GET /auth/me.
      await refreshMe();
      toast.success("Profile updated");
    } catch (error) {
      setError("root", { message: getErrorMessage(error, "Unable to update your profile.") });
    }
  });

  const displayName = watchedName?.trim() || user?.name || "Health Tracker";

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[20px] font-semibold leading-tight text-ink">Your profile</h2>
        <p className="mt-1 text-[13px] text-muted">Manage the details that personalise your health snapshot.</p>
      </div>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="h-fit min-w-0">
          <CardContent className="flex flex-col items-center pb-5 pt-7 text-center">
            <Avatar
              name={displayName}
              src={avatarPreview || null}
              className="h-[72px] w-[72px] text-xl"
              variant="soft"
            />
            <h3 className="mt-4 text-[18px] font-semibold text-ink">{displayName}</h3>
            <p className="mt-0.5 text-[13px] text-muted">{user?.email}</p>
            <Badge tone="green" dot className="mt-3">
              Active account
            </Badge>

            <div className="mt-6 w-full space-y-1 border-t border-line pt-5 text-left">
              <div className="flex items-center gap-3 rounded-xl px-2 py-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                  <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Email</p>
                  <p className="truncate text-[13px] font-medium text-ink">{user?.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl px-2 py-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent-blue-soft text-accent-blue">
                  <Ruler className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Height</p>
                  <p className="text-[13px] font-medium text-ink">
                    {user?.height_cm != null ? `${user.height_cm} cm` : "Not set"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl px-2 py-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent-green-soft text-accent-green">
                  <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Account</p>
                  <p className="text-[13px] font-medium text-ink">Session active</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <div>
              <CardTitle>Personal details</CardTitle>
              <CardDescription>Your name and avatar appear across the app.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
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

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" htmlFor="name" error={errors.name?.message}>
                  <Input id="name" autoComplete="name" invalid={Boolean(errors.name)} {...register("name")} />
                </Field>
                <Field
                  label="Height"
                  htmlFor="height_cm"
                  error={errors.height_cm?.message}
                  hint="Leave blank to keep your current height."
                >
                  <Input
                    id="height_cm"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    max={299}
                    step="0.1"
                    suffix="cm"
                    placeholder="175"
                    invalid={Boolean(errors.height_cm)}
                    {...register("height_cm")}
                  />
                </Field>
              </div>

              <Field
                label="Avatar URL"
                htmlFor="avatar_url"
                error={errors.avatar_url?.message}
                hint="Paste a link to an image. Leave blank to use your initials."
              >
                <Input
                  id="avatar_url"
                  type="url"
                  inputMode="url"
                  placeholder="https://example.com/avatar.jpg"
                  invalid={Boolean(errors.avatar_url)}
                  {...register("avatar_url")}
                />
              </Field>

              <Field label="Email" htmlFor="profile-email" hint="Email and password can't be changed here.">
                <Input id="profile-email" value={user?.email ?? ""} disabled readOnly />
              </Field>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    reset({
                      name: user?.name ?? "",
                      avatar_url: user?.avatar_url ?? "",
                      height_cm: user?.height_cm != null ? String(user.height_cm) : "",
                    })
                  }
                  disabled={isSubmitting}
                >
                  Reset
                </Button>
                <Button type="submit" loading={isSubmitting} loadingText="Saving…">
                  Save changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
