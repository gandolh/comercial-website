import { axiosInstance } from "@core/lib/axios";
import { apiUrl } from "@core/lib/api-url";

export async function fetchWardStatus(): Promise<{ enabled: boolean }> {
  const res = await axiosInstance.get<{ enabled: boolean }>("/auth/ward/status");
  return res.data;
}

export function wardStartUrl(linkTicket?: string): string {
  return apiUrl(`/auth/ward/start${linkTicket ? `?link=${encodeURIComponent(linkTicket)}` : ""}`);
}

export async function fetchWardLinkTicket(currentPassword: string): Promise<string> {
  const res = await axiosInstance.post<{ ticket: string }>("/auth/ward/link-ticket", {
    current_password: currentPassword,
  });
  return res.data.ticket;
}

export function wardErrorMessage(code: string): string {
  switch (code) {
    case "not_linked":
      return "Acest cont Ward nu este legat de niciun cont Mercatus. Intră cu parola și leagă-l din Setări.";
    case "already_linked":
      return "Acest cont Ward este deja legat de alt cont Mercatus.";
    case "expired":
    case "expired_link":
      return "Autentificarea cu Ward a expirat. Încearcă din nou.";
    case "cancelled":
      return "Autentificarea cu Ward a fost anulată.";
    default:
      return "Autentificarea cu Ward nu a reușit. Încearcă din nou.";
  }
}
