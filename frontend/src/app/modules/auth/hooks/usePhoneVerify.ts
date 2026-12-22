import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@core/lib/auth";
import { requestPhoneCode, verifyPhone } from "../services/phone";

export function usePhoneVerify() {
  const hydrate = useAuth((state) => state.hydrate);

  const request = useMutation({
    mutationFn: requestPhoneCode,
  });

  const verify = useMutation({
    mutationFn: verifyPhone,
    onSuccess: () => {
      void hydrate();
    },
  });

  return { request, verify };
}
