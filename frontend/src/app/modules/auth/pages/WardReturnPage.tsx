import { useEffect } from "react";
import { useNavigate } from "@core/lib/router";
import { useAuth } from "@core/lib/auth";
import { AuthCardShell } from "../components/AuthCardShell";

export function WardReturnPage() {
  const navigate = useNavigate();
  const signIn = useAuth((s) => s.signIn);

  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      navigate("/autentificare", { replace: true, search: { ward_error: "invalid_response" } });
      return;
    }
    void signIn(token).then(() => navigate("/", { replace: true }));
  }, [signIn, navigate]);

  return (
    <AuthCardShell title="Se finalizează autentificarea" description="Intri cu Ward...">
      <p className="text-center text-sm text-on-surface-variant">Un moment.</p>
    </AuthCardShell>
  );
}
