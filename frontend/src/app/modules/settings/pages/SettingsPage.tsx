import { PAGE_TITLE } from "@core/components/brand";
import { useState } from "react";
import { useAuth } from "@core/lib/auth";
import { Link } from "@core/lib/router";
import { Button } from "@core/components/ui";
import { PhoneVerifyModal } from "../../auth/components/PhoneVerifyModal";
import { ProfileSection } from "../components/ProfileSection";
import { PasswordSection } from "../components/PasswordSection";
import { WardSection } from "../components/WardSection";

export function SettingsPage() {
  const { user } = useAuth();
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);

  return (
    <main className="mt-8 pb-24">
      <div className="mx-auto max-w-4xl px-6">
        <h1 className={`${PAGE_TITLE} mb-8 text-3xl`}>Setările contului</h1>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="space-y-6 rounded-2xl border border-outline-variant bg-surface-container-low p-6 shadow-sm">
              <div className="flex items-center gap-4 border-b border-outline-variant pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <span className="material-symbols-outlined text-xl text-gold-ink" aria-hidden="true">
                    person
                  </span>
                </div>
                <h2 className={`${PAGE_TITLE} text-xl text-on-surface`}>Informații profil</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="mb-1 block text-sm font-medium text-on-surface-variant">Nume afișat</p>
                  <div className="rounded-lg border border-outline-variant bg-surface-container px-4 py-3 text-on-surface">
                    {user?.display_name || user?.email?.split("@")[0] || "nesetat"}
                  </div>
                </div>

                <div>
                  <p className="mb-1 block text-sm font-medium text-on-surface-variant">Adresa de email</p>
                  <div className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container px-4 py-3 text-on-surface">
                    <span className="material-symbols-outlined text-base text-on-surface-variant" aria-hidden="true">
                      mail
                    </span>
                    <span>{user?.email}</span>
                    {user?.email_verified && (
                      <span className="ml-auto rounded-full bg-tertiary-container px-2 py-0.5 text-label font-bold text-on-tertiary-container">
                        Verificat
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <WardSection />

            <PasswordSection />

            <ProfileSection />

            <section className="space-y-6 rounded-2xl border border-outline-variant bg-surface-container-low p-6 shadow-sm">
              <div className="flex items-center gap-4 border-b border-outline-variant pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <span className="material-symbols-outlined text-xl text-gold-ink" aria-hidden="true">
                    phone
                  </span>
                </div>
                <h2 className={`${PAGE_TITLE} text-xl text-on-surface`}>Verificare telefon</h2>
              </div>

              <div className="flex flex-col items-center gap-6 md:flex-row">
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-on-surface">{user?.phone || "Niciun număr adăugat"}</span>
                    {user?.phone_verified ? (
                      <span className="rounded-full bg-tertiary-container px-2 py-0.5 text-label font-bold text-on-tertiary-container">
                        Verificat
                      </span>
                    ) : (
                      <span className="rounded-full bg-secondary-container px-2 py-0.5 text-label font-bold text-on-secondary-container">
                        Neverificat
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Numărul tău de telefon este folosit pentru a confirma autenticitatea contului și pentru a primi
                    notificări importante.
                  </p>
                </div>

                {!user?.phone_verified && (
                  <Button size="sm" onClick={() => setIsPhoneModalOpen(true)} className="whitespace-nowrap">
                    Verifică telefonul
                  </Button>
                )}
              </div>

              {user?.phone_verified && (
                <div className="flex items-start gap-3 rounded-xl border border-primary/10 bg-primary/5 p-4">
                  <span className="material-symbols-outlined mt-0.5 shrink-0 text-gold-ink" aria-hidden="true">
                    shield
                  </span>
                  <div className="text-sm text-on-surface-variant">
                    Contul tău are insigna de <strong>Vânzător verificat</strong>. Aceasta crește încrederea
                    cumpărătorilor în anunțurile tale.
                  </div>
                </div>
              )}
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-2xl border border-outline-variant bg-surface-container-low p-6 shadow-sm">
              <h2 className="mb-4 font-bold text-on-surface">Suport</h2>
              <p className="mb-4 text-sm text-on-surface-variant">Ai nevoie de ajutor cu setările contului tău?</p>
              <Link
                to="/contact"
                className="inline-flex h-12 w-full items-center justify-center rounded-control border-2 border-outline-variant px-5 font-bold tracking-wide text-primary transition-colors outline-none hover:bg-primary-fixed focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Contactează echipa
              </Link>
            </section>
          </div>
        </div>
      </div>

      <PhoneVerifyModal open={isPhoneModalOpen} onOpenChange={setIsPhoneModalOpen} />
    </main>
  );
}
