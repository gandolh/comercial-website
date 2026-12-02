import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "@core/lib/router";
import { AuthCardShell } from "../components/AuthCardShell";
import { Input, Button } from "@core/components/ui";
import { loginSchema, type LoginInput } from "../schemas";
import { useLoginMutation } from "../hooks/useLoginMutation";
import { tooManyTriesMessage } from "../services/too-many-tries";
import { fetchWardStatus, wardErrorMessage, wardStartUrl } from "../services/ward";

export function LoginPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useLoginMutation();
  const [searchParams] = useSearchParams();
  const wardError = searchParams.get("ward_error");
  const ward = useQuery({ queryKey: ["ward-status"], queryFn: fetchWardStatus, staleTime: 60_000 });

  const onSubmit = (data: LoginInput) => {
    loginMutation.mutate(data);
  };

  return (
    <AuthCardShell title="Autentifică-te" description="Mercatus este o demonstrație: doar proprietarul are cont.">
      {wardError && (
        <div role="alert" className="mb-4 rounded-lg bg-error-container p-3 text-sm text-on-error-container">
          {wardErrorMessage(wardError)}
        </div>
      )}
      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
        <Input
          label="Email"
          type="email"
          {...register("email")}
          error={errors.email?.message}
          autoComplete="email"
          fullWidth
        />

        <Input
          label="Parolă"
          type="password"
          {...register("password")}
          error={errors.password?.message}
          autoComplete="current-password"
          fullWidth
        />

        {loginMutation.isError && (
          <div role="alert" className="rounded-lg bg-error-container p-3 text-sm text-on-error-container">
            {tooManyTriesMessage(loginMutation.error) ?? "Email sau parolă incorectă. Încearcă din nou."}
          </div>
        )}

        <Button type="submit" loading={loginMutation.isPending} className="w-full">
          Autentifică-te
        </Button>

        {ward.data?.enabled && (
          <a
            href={wardStartUrl()}
            className="inline-flex h-12 w-full items-center justify-center rounded-control border border-outline px-5 text-center font-semibold text-on-surface no-underline transition-colors hover:bg-surface-container-low"
          >
            Intră cu Ward
          </a>
        )}
      </form>
    </AuthCardShell>
  );
}
