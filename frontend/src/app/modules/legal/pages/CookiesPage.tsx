import { PAGE_TITLE } from "@core/components/brand";
import { DemoNote } from "../components/DemoNote";

export function CookiesPage() {
  return (
    <main className="mx-auto w-full max-w-310 px-4 pt-10 pb-20 md:px-6">
      <div className="mx-auto max-w-3xl space-y-10">
        <header className="space-y-3">
          <h1 className={`${PAGE_TITLE} text-4xl text-on-surface max-md:text-[28px] max-md:leading-9`}>
            Politică de cookies
          </h1>
          <p className="text-sm text-on-surface-variant">Ultima actualizare: 23 decembrie 2026</p>
          <DemoNote />
        </header>

        <Section title="Ce sunt cookie-urile?">
          <p>
            Cookie-urile sunt fișiere text de mici dimensiuni stocate pe dispozitivul tău atunci când vizitezi un site
            web. Ele permit site-ului să rețină anumite informații despre sesiunea ta sau preferințele tale.
          </p>
        </Section>

        <Section title="Ce cookie-uri folosim">
          <p>Mercatus pune un singur cookie. Restul sunt date pe care site-ul le păstrează în browserul tău.</p>
          <div className="mt-4 space-y-4">
            <CookieRow
              name="Conectarea cu Ward (cookie)"
              purpose="Leagă întoarcerea de pe pagina Ward de conectarea începută aici"
              duration="Cel mult 10 minute"
            />
            <CookieRow
              name="Contul conectat (în browser)"
              purpose="Te ține conectat între vizite"
              duration="Până te deconectezi sau până expiră conectarea"
            />
            <CookieRow
              name="Tema (în browser)"
              purpose="Ține minte tema aleasă"
              duration="Până ștergi datele site-ului"
            />
            <CookieRow
              name="Răspunsul la banner (în browser)"
              purpose="Ține minte că ai răspuns la bannerul de cookie-uri"
              duration="Până ștergi datele site-ului"
            />
            <CookieRow
              name="Locul din pagină (în browser)"
              purpose="Te duce înapoi unde erai când revii la o pagină"
              duration="Până închizi fila"
            />
          </div>
          <p className="mt-4">
            Nu folosim cookie-uri de analiză sau de publicitate, așa că alegerea din bannerul de la prima vizită nu
            schimbă nimic deocamdată.
          </p>
        </Section>

        <Section title="Setări browser">
          <p>Poți șterge sau bloca cookie-urile din setările browserului:</p>
          <ul className="mt-3 list-inside list-disc space-y-1">
            <li>
              <strong>Chrome:</strong> Setări → Confidențialitate și securitate → Cookie-uri și alte date de site
            </li>
            <li>
              <strong>Firefox:</strong> Opțiuni → Confidențialitate și securitate → Cookie-uri și date de site
            </li>
            <li>
              <strong>Safari:</strong> Preferințe → Confidențialitate → Gestionare date site
            </li>
            <li>
              <strong>Edge:</strong> Setări → Cookie-uri și permisiuni site
            </li>
          </ul>
          <p className="mt-3">
            Reține că blocarea cookie-urilor și a datelor de site poate afecta funcționalitatea platformei (de ex., nu
            te vei putea autentifica).
          </p>
        </Section>

        <Section title="Legislație aplicabilă">
          <p>
            Această politică respectă prevederile Legii nr. 506/2004 privind prelucrarea datelor cu caracter personal și
            protecția vieții private în sectorul comunicațiilor electronice, cu modificările ulterioare, și Regulamentul
            (UE) 2016/679 (GDPR).
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Pentru întrebări referitoare la utilizarea cookie-urilor, scrie-ne la{" "}
            <a
              href="mailto:privacy@mercatus.example"
              className="text-primary underline underline-offset-2 hover:decoration-2"
            >
              privacy@mercatus.example
            </a>
            .
          </p>
        </Section>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className={`${PAGE_TITLE} text-xl text-on-surface`}>{title}</h2>
      <div className="leading-relaxed text-on-surface-variant">{children}</div>
    </section>
  );
}

function CookieRow({ name, purpose, duration }: { name: string; purpose: string; duration: string }) {
  return (
    <div className="space-y-1 rounded-xl bg-surface-container p-4">
      <p className="font-semibold text-on-surface">{name}</p>
      <p className="text-sm">
        <span className="text-on-surface-variant">Scop: </span>
        {purpose}
      </p>
      <p className="text-sm">
        <span className="text-on-surface-variant">Durată: </span>
        {duration}
      </p>
    </div>
  );
}
