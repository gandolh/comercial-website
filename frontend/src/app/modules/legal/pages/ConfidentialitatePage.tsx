import { PAGE_TITLE } from "@core/components/brand";
import { DemoNote } from "../components/DemoNote";
import { Link } from "@core/lib/router";
export function ConfidentialitatePage() {
  return (
    <main className="mx-auto w-full max-w-310 px-4 pt-10 pb-20 md:px-6">
      <div className="mx-auto max-w-3xl space-y-10">
        <header className="space-y-3">
          <h1 className={`${PAGE_TITLE} text-4xl text-on-surface max-md:text-[28px] max-md:leading-9`}>
            Politică de confidențialitate
          </h1>
          <p className="text-sm text-on-surface-variant">Ultima actualizare: 23 decembrie 2026</p>
          <DemoNote />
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
            />
            <DataRow
              category="Date de profil"
              data="Numele afișat, biografie, link-uri sociale, număr telefon"
              basis="Consimțământ (art. 6(1)(a) GDPR)"
            />
            <DataRow
              category="Date tranzacții"
              data="Anunțuri postate, achizții efectuate, fișiere descărcate"
              basis="Contract (art. 6(1)(b) GDPR)"
            />
            <DataRow
              category="Date tehnice"
              data="Adresa IP, în jurnalul serverului"
              basis="Interes legitim (art. 6(1)(f) GDPR)"
            />
            <DataRow
              category="Comunicări"
              data="Mesaje între cumpărători și vânzători în platformă"
              basis="Contract (art. 6(1)(b) GDPR)"
            />
          </div>
        </Section>

        <Section title="3. Cookie-uri">
          <p>
            Mercatus folosește un singur cookie, la conectarea cu Ward, și păstrează câteva date în browserul tău. Nu
            folosim cookie-uri de analiză. Detaliile sunt în{" "}
            <Link to="/politica-cookies" className="text-primary underline underline-offset-2 hover:decoration-2">
              Politica de cookies
            </Link>
            .
          </p>
        </Section>

        <Section title="4. Drepturile tale">
          <p>
            Ai drepturile prevăzute de GDPR: acces, rectificare, ștergere, restricționare, portabilitate, opoziție și
            retragerea consimțământului.
          </p>
        </Section>

        <Section title="5. Partajarea datelor cu terți">
          <p>Nu vindem datele tale personale. Nu folosim un procesator de plăți, fiindcă plățile sunt simulate.</p>
        </Section>

        <Section title="6. Plângeri">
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

function DataRow({ category, data, basis }: { category: string; data: string; basis: string }) {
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
    </div>
  );
}
