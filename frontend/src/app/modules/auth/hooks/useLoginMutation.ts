import { useMutation } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "@core/lib/router";
import { login } from "../services/auth";
import { useAuth } from "@core/lib/auth";
import { safeNextPath } from "@core/lib/sign-in";

export function useLoginMutation() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const signIn = useAuth((state) => state.signIn);

  return useMutation({
    mutationFn: login,
    onSuccess: async (data) => {
      // The sign-in answers with part of the profile only; the store takes the whole of it from /users/me.
      await signIn(data.token);
      navigate(safeNextPath(searchParams.get("next")));
    },
  });
}
