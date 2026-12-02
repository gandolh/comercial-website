import { PAGE_TITLE } from "@core/components/brand";
import { Link } from "@core/lib/router";
export function ConfidentialitatePage() {
  return (
    <main className="mx-auto w-full max-w-310 px-4 pt-10 pb-20 md:px-6">
      <div className="mx-auto max-w-3xl space-y-10">
        <header className="space-y-3">
          <h1 className={`${PAGE_TITLE} text-4xl text-on-surface max-md:text-[28px] max-md:leading-9`}>
            Politică de confidențialitate
          </h1>
          <p className="text-sm text-on-surface-variant">Ultima actualizare: 1 mai 2026</p>
        </header>

        <Section title="1. Operatorul de date">
          <p>
            <strong>SC Mercatus SRL</strong> (denumită în continuare „Mercatus", „noi" sau „operatorul"), cu sediul în
            București, România, este operatorul datelor tale cu caracter personal, conform Regulamentului (UE) 2016/679
            (GDPR) și Legii nr. 190/2018.
          </p>
          <p className="mt-3">
            Contact DPO:{" "}
            <a
              href="mailto:privacy@mercatus.example"
              className="text-primary underline underline-offset-2 hover:decoration-2"
            >
              privacy@mercatus.example
            </a>
          </p>
        </Section>

        <Section title="2. Date colectate și scopul prelucrării">
          <div className="space-y-4">
            <DataRow
              category="Date de cont"
              data="Adresă email, parolă (criptată), dată înregistrare"
              basis="Contract (art. 6(1)(b) GDPR)"
              retention="Pe durata contului + 3 ani după ștergere"
            />
            <DataRow
              category="Date de profil"
              data="Numele afișat, biografie, link-uri sociale, număr telefon"
              basis="Consimțământ (art. 6(1)(a) GDPR)"
              retention="Pe durata contului"
            />
            <DataRow
              category="Date tranzacții"
              data="Anunțuri postate, achizții efectuate, fișiere descărcate"
              basis="Contract (art. 6(1)(b) GDPR)"
              retention="7 ani (obligații contabile)"
            />
            <DataRow
              category="Date tehnice"
              data="Adresă IP, browser, cookie-uri sesiune"
              basis="Interes legitim (art. 6(1)(f) GDPR)"
              retention="30 de zile"
            />
            <DataRow
              category="Comunicări"
              data="Mesaje între cumpărători și vânzători în platformă"
              basis="Contract (art. 6(1)(b) GDPR)"
              retention="2 ani după ultima activitate"
            />
          </div>
        </Section>

        <Section title="3. Cookie-uri">
          <p>
            Utilizăm cookie-uri esențiale pentru funcționarea platformei (autentificare, sesiune) și cookie-uri
            opționale de analiză. Poți gestiona preferințele tale de cookie-uri prin bannerul afișat la prima vizită sau
            în orice moment prin{" "}
            <Link to="/politica-cookies" className="text-primary underline underline-offset-2 hover:decoration-2">
              Politica de Cookies
            </Link>
            .
          </p>
        </Section>

        <Section title="4. Drepturile tale">
          <ul className="space-y-2">
            {[
              {
                right: "Acces",
                desc: "Poți solicita o copie a datelor pe care le deținem despre tine.",
              },
              {
                right: "Rectificare",
                desc: "Poți corecta datele incorecte sau incomplete.",
              },
              {
                right: "Ștergere",
                desc: 'Poți solicita ștergerea datelor ("dreptul de a fi uitat"), cu excepțiile prevăzute de lege.',
              },
              {
                right: "Restricționare",
                desc: "Poți solicita limitarea prelucrării în anumite circumstanțe.",
              },
              {
                right: "Portabilitate",
                desc: "Poți primi datele tale în format structurat, lizibil automat.",
              },
              {
                right: "Opoziție",
                desc: "Poți obiecta față de prelucrarea bazată pe interesul nostru legitim.",
              },
              {
                right: "Retragere consimțământ",
                desc: "Poți retrage consimțământul în orice moment, fără a afecta legalitatea prelucrării anterioare.",
              },
            ].map(({ right, desc }) => (
              <li key={right} className="flex gap-2">
                <span className="min-w-fit font-semibold text-on-surface">{right}:</span>
                <span>{desc}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4">
            Pentru exercitarea drepturilor, contactează-ne la{" "}
            <a
              href="mailto:privacy@mercatus.example"
              className="text-primary underline underline-offset-2 hover:decoration-2"
            >
              privacy@mercatus.example
            </a>
            . Vei primi răspuns în cel mult 30 de zile.
          </p>
        </Section>

        <Section title="5. Partajarea datelor cu terți">
          <p>Nu vindem datele tale personale. Putem partaja date cu:</p>
          <ul className="mt-3 list-inside list-disc space-y-1">
            <li>Furnizori de servicii tehnice (hosting, email tranzacțional)</li>
            <li>Autorități publice, în cazul obligațiilor legale</li>
            <li>Procesatori de plăți, pentru finalizarea tranzacțiilor</li>
          </ul>
          <p className="mt-3">Toți partenerii sunt obligați contractual să respecte GDPR.</p>
        </Section>

        <Section title="6. Transferuri internaționale">
          <p>
            Datele tale sunt procesate în principal pe servere situate în UE. Orice transfer în afara UE se efectuează
            în baza clauzelor contractuale standard aprobate de Comisia Europeană.
          </p>
        </Section>

        <Section title="7. Plângeri">
          <p>Dacă consideri că drepturile tale au fost încălcate, poți depune o plângere la:</p>
          <p className="mt-3">
            <strong>Autoritatea Națională de Supraveghere a Prelucrării Datelor cu Caracter Personal (ANSPDCP)</strong>
            <br />
            B-dul G-ral. Gheorghe Magheru nr. 28-30, sector 1, București
            <br />
            <a
              href="https://www.dataprotection.ro"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2 hover:decoration-2"
            >
              www.dataprotection.ro
            </a>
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

function DataRow({
  category,
  data,
  basis,
  retention,
}: {
  category: string;
  data: string;
  basis: string;
  retention: string;
}) {
  return (
    <div className="space-y-1 rounded-xl bg-surface-container p-4">
      <p className="font-semibold text-on-surface">{category}</p>
      <p className="text-sm">
        <span className="text-on-surface-variant">Date: </span>
        {data}
      </p>
      <p className="text-sm">
        <span className="text-on-surface-variant">Temei legal: </span>
        {basis}
      </p>
      <p className="text-sm">
        <span className="text-on-surface-variant">Retenție: </span>
        {retention}
      </p>
    </div>
  );
}
