import type Database from "better-sqlite3";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { hashPassword } from "./lib/tokens.js";
import { splitOrderAmount } from "./lib/payout-fee.js";
import { placeholderPng } from "./lib/placeholder-png.js";
import { sampleZip } from "./seed-samples.js";

const DEMO = "00000000000000000000000000000001";
const SELLER = "00000000000000000000000000000002";
const JANE = "00000000000000000000000000000003";
const ELENA = "00000000000000000000000000000004";
const RADU = "00000000000000000000000000000005";
const CRISTINA = "00000000000000000000000000000006";

const NEW_USERS = [
  {
    id: ELENA,
    email: "elena.marinescu@example.com",
    name: "Elena Marinescu",
    phone: "+40744123456",
    bio: "Atelier Pixel SRL: grafică, șabloane și pachete de resurse pentru echipe mici.",
    website: "https://atelier-pixel.example.com",
  },
  { id: RADU, email: "radu.stoica@example.com", name: "Radu Stoica", phone: "+40745234567", bio: null, website: null },
  {
    id: CRISTINA,
    email: "cristina.voicu@example.com",
    name: "Cristina Voicu",
    phone: "+40746345678",
    bio: null,
    website: null,
  },
] as const;

const OLD_IMAGE_KEYS = ["uikit1.jpg", "uikit2.jpg", "fonts1.jpg", "cv1.jpg", "code1.jpg", "audio1.jpg"];
const OLD_ASSET_KEYS = [
  "listings/10000000000000000000000000000001/assets/icons.zip",
  "listings/10000000000000000000000000000002/assets/dashboard.zip",
  "listings/10000000000000000000000000000003/assets/ghid.pdf",
  "listings/10000000000000000000000000000004/assets/loops.zip",
  "listings/10000000000000000000000000000005/assets/fonts.zip",
];

type License = "personal" | "commercial" | "extended";
type Item = readonly [title: string, description: string, price: number | null, format: string, license: License];

const CATEGORIES: readonly { slug: string; colour: string; items: readonly [Item, Item, Item] }[] = [
  {
    slug: "grafica",
    colour: "#9a2617",
    items: [
      [
        "Set de 80 de ilustrații vectoriale cu munții Carpați",
        "Optzeci de ilustrații vectoriale cu peisaje montane, gata de folosit în afișe, site-uri și materiale de prezentare. Fișiere SVG și PDF.",
        79,
        "zip",
        "commercial",
      ],
      [
        "Texturi de hârtie și carton — 40 de fișiere",
        "Patruzeci de texturi scanate la 300 dpi, în tonuri calde, pentru fundaluri și machete.",
        35,
        "zip",
        "personal",
      ],
      [
        "Pachet de 120 de pictograme liniare",
        "Pictograme în stil liniar, cu grosime reglabilă, pentru aplicații și site-uri. Format SVG.",
        null,
        "zip",
        "personal",
      ],
    ],
  },
  {
    slug: "sabloane",
    colour: "#6f5216",
    items: [
      [
        "Șablon de prezentare — 20 de diapozitive",
        "Prezentare curată, cu grafice și machete pentru cifre, ușor de adaptat la orice firmă mică.",
        49,
        "pptx",
        "commercial",
      ],
      [
        "Șablon de ofertă comercială, editabil",
        "Document de ofertă cu tabel de prețuri, termeni și loc pentru sigla firmei. Se completează în câteva minute.",
        25,
        "docx",
        "commercial",
      ],
      [
        "Calendar de conținut pentru rețele sociale",
        "Tabel editabil pentru planificarea postărilor pe un an întreg, cu sărbători legale românești.",
        19,
        "xlsx",
        "personal",
      ],
    ],
  },
  {
    slug: "software",
    colour: "#2d1026",
    items: [
      [
        "Extensie de browser pentru notițe rapide",
        "Aplicație mică și rapidă pentru notițe, cu salvare locală și căutare. Include codul de instalare și ghidul.",
        59,
        "zip",
        "personal",
      ],
      [
        "Script de arhivare automată a fotografiilor",
        "Sortează fotografiile după dată și locație și le copiază în foldere clare. Rulează pe orice sistem.",
        29,
        "zip",
        "personal",
      ],
      [
        "Utilitar de redenumire în masă a fișierelor",
        "Redenumește mii de fișiere după reguli simple, cu previzualizare și anulare. Documentație în română.",
        15,
        "zip",
        "commercial",
      ],
    ],
  },
  {
    slug: "cod-sursa",
    colour: "#1f4e5f",
    items: [
      [
        "Aplicație de rezervări — cod sursă complet",
        "Aplicație web pentru rezervări online, cu calendar, notificări prin e-mail și panou de administrare.",
        349,
        "zip",
        "extended",
      ],
      [
        "Bibliotecă de componente pentru formulare",
        "Componente accesibile pentru formulare: câmpuri, liste, validare și mesaje de eroare în română.",
        99,
        "zip",
        "commercial",
      ],
      [
        "Exemple de teste automate pentru un API",
        "Cincizeci de exemple comentate de teste pentru servicii web, cu date de probă incluse.",
        null,
        "zip",
        "personal",
      ],
    ],
  },
  {
    slug: "audio",
    colour: "#3b5b3a",
    items: [
      [
        "Efecte sonore pentru jocuri — 150 de sunete",
        "Pași, uși, clicuri și ambianțe pentru jocuri mici, înregistrate și curățate cu grijă. Format WAV.",
        69,
        "zip",
        "commercial",
      ],
      [
        "Melodii pentru podcast — 10 piese scurte",
        "Zece piese de câte 30 de secunde, potrivite pentru început și sfârșit de episod. Fără drepturi de autor.",
        45,
        "mp3",
        "commercial",
      ],
      [
        "Sunete de ploaie și furtună, 2 ore",
        "Două ore de ploaie, tunete și vânt, în buclă, pentru relaxare, filme și prezentări.",
        12,
        "mp3",
        "personal",
      ],
    ],
  },
  {
    slug: "video",
    colour: "#5b2a62",
    items: [
      [
        "Tranziții video — 30 de efecte gata făcute",
        "Treizeci de tranziții fluide, cu instrucțiuni de import în programele obișnuite de montaj.",
        89,
        "zip",
        "commercial",
      ],
      [
        "Fundaluri animate în buclă — 15 clipuri",
        "Cincisprezece clipuri de 10 secunde, în rezoluție 1080p, pentru titluri și prezentări.",
        59,
        "mp4",
        "commercial",
      ],
      [
        "Intro de 5 secunde pentru canale mici",
        "Șablon de introducere cu text editabil și muzică inclusă, potrivit pentru canale de tutoriale.",
        19,
        "zip",
        "personal",
      ],
    ],
  },
  {
    slug: "ebook",
    colour: "#7a4b12",
    items: [
      [
        "Ghid de buget personal pentru începători",
        "Optzeci de pagini despre cum îți planifici cheltuielile lunare, cu fișe de completat și exemple.",
        25,
        "pdf",
        "personal",
      ],
      [
        "Curs video: bazele fotografiei de produs",
        "Șase lecții despre lumină, fundal și editare, cu fișiere de exercițiu incluse.",
        129,
        "zip",
        "personal",
      ],
      [
        "Carte de rețete de post și de sărbători",
        "Șaizeci de rețete tradiționale românești, cu pași clari și liste de cumpărături.",
        null,
        "pdf",
        "personal",
      ],
    ],
  },
  {
    slug: "fonturi",
    colour: "#9a2617",
    items: [
      [
        "Font serif pentru titluri — 6 stiluri",
        "Familie de șase stiluri cu diacritice românești complete, inspirată de inscripțiile vechi.",
        99,
        "otf",
        "commercial",
      ],
      [
        "Font de mână „Scrisoare de vară”",
        "Font caligrafic cu legături între litere și variante alternative, potrivit pentru invitații și ambalaje.",
        39,
        "ttf",
        "commercial",
      ],
      [
        "Font tehnic monospațiat pentru cod",
        "Font clar pentru editoare de cod, cu ligaturi opționale și suport pentru ă, â, î, ș, ț.",
        9,
        "ttf",
        "personal",
      ],
    ],
  },
  {
    slug: "documente",
    colour: "#2d1026",
    items: [
      [
        "Contract de prestări servicii, model editabil",
        "Model de contract între o firmă și un colaborator, cu clauze explicate pe margine. Nu înlocuiește un avocat.",
        59,
        "docx",
        "commercial",
      ],
      [
        "Regulament intern pentru o firmă mică",
        "Document de bază cu program de lucru, concedii și reguli de conduită, gata de adaptat.",
        79,
        "docx",
        "commercial",
      ],
      [
        "Fișe de evidență pentru asociații de proprietari",
        "Registre simple pentru cheltuieli, întreținere și ședințe, cu exemple completate.",
        35,
        "xlsx",
        "personal",
      ],
    ],
  },
  {
    slug: "3d",
    colour: "#1f4e5f",
    items: [
      [
        "Mobilier modern — 12 modele 3D",
        "Canapele, mese și dulapuri modelate pentru randări de interior. Texturi incluse.",
        149,
        "zip",
        "commercial",
      ],
      [
        "Set de personaje simple pentru jocuri",
        "Cinci personaje cu schelet și animații de mers și așteptare, gata de importat.",
        119,
        "zip",
        "extended",
      ],
      [
        "Casă tradițională, model 3D gratuit",
        "Model detaliat al unei case țărănești românești, potrivit pentru scene și machete.",
        null,
        "zip",
        "personal",
      ],
    ],
  },
  {
    slug: "mestesugart",
    colour: "#3b5b3a",
    items: [
      [
        "Modele de broderie pentru ie — 25 de motive",
        "Douăzeci și cinci de motive tradiționale redesenate, gata de tipărit sau de transferat pe pânză.",
        45,
        "pdf",
        "personal",
      ],
      [
        "Șabloane de decupat pentru felicitări",
        "Patruzeci de șabloane pentru felicitări tăiate în hârtie, cu instrucțiuni pas cu pas.",
        22,
        "pdf",
        "personal",
      ],
      [
        "Planșe de colorat cu motive populare",
        "Treizeci de planșe pentru copii și adulți, tipărite în format A4.",
        9,
        "pdf",
        "personal",
      ],
    ],
  },
  {
    slug: "invitatii",
    colour: "#6f5216",
    items: [
      [
        "Invitație de botez, șablon editabil",
        "Șase variante de invitație cu motive florale, text ușor de schimbat, pentru telefon și tipar.",
        29,
        "zip",
        "personal",
      ],
      [
        "Invitații de majorat — 5 modele",
        "Cinci modele moderne, în culori vii, cu loc pentru fotografie și program.",
        35,
        "zip",
        "personal",
      ],
      [
        "Meniu și cartonașe de nuntă",
        "Set coordonat: meniu, cartonașe cu numele invitaților și numere de masă.",
        55,
        "zip",
        "commercial",
      ],
    ],
  },
  {
    slug: "diverse",
    colour: "#7a4b12",
    items: [
      [
        "Planificator săptămânal de tipărit",
        "Pagini A5 pentru planificare pe zile, cu loc pentru obiective și mulțumiri.",
        null,
        "pdf",
        "personal",
      ],
      [
        "Fișe de studiu pentru bacalaureat, română",
        "Șaptezeci de fișe cu rezumate și întrebări de exersat, redactate de un profesor.",
        49,
        "pdf",
        "personal",
      ],
      [
        "Pachet complet pentru atelierul de grafică",
        "Trei produse la un preț redus: iconițe, texturi și șabloane de prezentare.",
        129,
        "zip",
        "commercial",
      ],
    ],
  },
];

const OWNER_CYCLE = [ELENA, RADU, CRISTINA, SELLER, JANE, DEMO] as const;

interface Mock {
  id: string;
  owner: string;
  slug: string;
  colour: string;
  title: string;
  description: string;
  price: number | null;
  format: string;
  license: License;
  isBundle: boolean;
  ageDays: number;
  index: number;
}

function id(prefix: string, n: number): string {
  return `${prefix}${String(n).padStart(31, "0")}`;
}

function sqlDate(daysAgo: number, hours = 0): string {
  const d = new Date(Date.now() - daysAgo * 86_400_000 - hours * 3_600_000);
  return d.toISOString().slice(0, 19).replace("T", " ");
}

function buildListings(): Mock[] {
  const out: Mock[] = [];
  CATEGORIES.forEach((cat, c) => {
    cat.items.forEach((item, k) => {
      const index = c * 3 + k;
      const isBundle = cat.slug === "diverse" && k === 2;
      out.push({
        id: id("2", index + 1),
        owner: isBundle ? ELENA : (OWNER_CYCLE[index % OWNER_CYCLE.length] ?? DEMO),
        slug: cat.slug,
        colour: cat.colour,
        title: item[0],
        description: item[1],
        price: item[2],
        format: item[3],
        license: item[4],
        isBundle,
        ageDays: 2 + ((index * 7) % 86),
        index,
      });
    });
  });
  return out;
}

const REVIEW_TEXT = [
  "Exact ce căutam. Fișierele sunt bine organizate și instrucțiunile sunt clare.",
  "Calitate bună pentru preț. Aș fi vrut câteva exemple în plus, dar le recomand.",
  "Am folosit pachetul într-un proiect real și a mers din prima. Mulțumesc!",
  "Arată bine, dar a trebuit să adaptez câteva lucruri. Per total, merită.",
  "Foarte utile, mai ales pentru cineva care abia începe.",
  "Bine făcut și livrat repede. Voi mai cumpăra de la acest vânzător.",
];

async function writeIfMissing(file: string, data: Buffer): Promise<void> {
  if (existsSync(file)) return;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
}

export async function seedDevMock(
  db: Database.Database,
  dirs: { uploadsDir: string; assetsDir: string; password?: string | undefined },
): Promise<void> {
  const mocks = buildListings();
  const files: { file: string; data: Buffer }[] = [];
  const passwordHash = dirs.password ? await hashPassword(dirs.password) : undefined;

  db.transaction(() => {
    const user = db.prepare(`INSERT OR IGNORE INTO users
      (id, email, password_hash, display_name, phone, phone_verified, email_verified, email_notifications, bio, website, created_at)
      VALUES (?, ?, (SELECT password_hash FROM users WHERE id = ?), ?, ?, 1, 1, 0, ?, ?, ?)`);
    NEW_USERS.forEach((u, i) => user.run(u.id, u.email, DEMO, u.name, u.phone, u.bio, u.website, sqlDate(100 - i * 9)));
    if (passwordHash) {
      const set = db.prepare("UPDATE users SET password_hash = ? WHERE id = ?");
      for (const uid of [DEMO, SELLER, JANE, ELENA, RADU, CRISTINA]) set.run(passwordHash, uid);
    }

    const listing = db.prepare(`INSERT OR IGNORE INTO listings
      (id, user_id, title, description, price_ron, category, active, view_count, expires_at, created_at, updated_at,
       is_bundle, file_format, file_size_bytes, license_type, download_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const image = db.prepare(
      "INSERT OR IGNORE INTO listing_images (id, listing_id, s3_key, position, width, height) VALUES (?, ?, ?, ?, 640, 400)",
    );
    const asset = db.prepare(`INSERT OR IGNORE INTO listing_assets
      (id, listing_id, s3_key, original_filename, file_size_bytes, content_type, position) VALUES (?, ?, ?, ?, ?, ?, 0)`);

    const add = (m: Mock, opts: { active: boolean; expiresAt: string; pictures: number; withAsset: boolean }) => {
      const zip = sampleZip(m.title);
      const created = sqlDate(m.ageDays);
      listing.run(
        m.id,
        m.owner,
        m.title,
        m.description,
        m.price,
        m.slug,
        opts.active ? 1 : 0,
        20 + ((m.index * 37) % 400),
        opts.expiresAt,
        created,
        created,
        m.isBundle ? 1 : 0,
        m.format,
        zip.length,
        m.license,
        m.price === null ? 12 + m.index * 3 : (m.index * 5) % 60,
      );
      for (let p = 0; p < opts.pictures; p++) {
        const key = `dev/${m.id}-${p + 1}.png`;
        image.run(id("7", m.index * 10 + p + 1), m.id, key, p);
        files.push({
          file: path.join(dirs.uploadsDir, key),
          data: placeholderPng(p === 0 ? m.title : `${m.title} ${p + 1}`, m.colour),
        });
      }
      if (opts.withAsset) {
        const name = `${m.slug}-${m.index + 1}.zip`;
        const key = `listings/${m.id}/assets/${name}`;
        asset.run(id("8", m.index + 1), m.id, key, name, zip.length, "application/zip");
        files.push({ file: path.join(dirs.assetsDir, key), data: zip });
      }
    };

    for (const m of mocks) {
      add(m, {
        active: true,
        expiresAt: sqlDate(-(6 + ((m.index * 5) % 24))),
        pictures: m.index === 4 || m.index === 20 ? 3 : 1,
        withAsset: true,
      });
    }
    const first = mocks[0];
    if (!first) throw new Error("no mock listings");
    add(
      {
        ...first,
        id: id("2", 40),
        owner: DEMO,
        index: 39,
        title: "Pachet de iconițe vechi — expirat",
        description: "Anunț expirat, păstrat pentru a vedea cum arată fila Expirate din contul meu.",
        price: 19,
        ageDays: 40,
      },
      { active: true, expiresAt: sqlDate(10), pictures: 1, withAsset: true },
    );
    add(
      {
        ...first,
        id: id("2", 41),
        owner: DEMO,
        index: 40,
        title: "Șablon în lucru — ciornă",
        description: "Ciornă neterminată: are poză, dar nu are încă fișier de descărcat.",
        price: 25,
        slug: "sabloane",
        ageDays: 1,
      },
      { active: false, expiresAt: sqlDate(-29), pictures: 1, withAsset: false },
    );

    const bundle = mocks.find((m) => m.isBundle);
    if (bundle) {
      const item = db.prepare(
        "INSERT OR IGNORE INTO bundle_items (bundle_listing_id, child_listing_id, position) VALUES (?, ?, ?)",
      );
      mocks
        .filter((m) => m.owner === ELENA && !m.isBundle)
        .slice(0, 3)
        .forEach((child, position) => item.run(bundle.id, child.id, position));
    }

    for (const key of OLD_IMAGE_KEYS)
      files.push({ file: path.join(dirs.uploadsDir, key), data: placeholderPng(key, "#9a2617") });
    for (const key of OLD_ASSET_KEYS) files.push({ file: path.join(dirs.assetsDir, key), data: sampleZip(key) });

    const byIndex = (n: number): Mock => {
      const m = mocks[n];
      if (!m) throw new Error(`no mock listing ${n}`);
      return m;
    };
    const order = db.prepare(`INSERT OR IGNORE INTO orders
      (id, buyer_user_id, listing_id, seller_user_id, amount_ron, status, provider, provider_ref, created_at, paid_at, platform_fee_ron, seller_net_ron)
      VALUES (?, ?, ?, ?, ?, 'paid', 'fake', 'dev-seed', ?, ?, ?, ?)`);
    const review = db.prepare(
      "INSERT OR IGNORE INTO reviews (id, listing_id, buyer_user_id, rating, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    let n = 0;
    const sell = (buyer: string, listingId: string, seller: string, price: number, daysAgo: number, stars?: number) => {
      n += 1;
      const { feeRon, netRon } = splitOrderAmount(price);
      const when = sqlDate(daysAgo);
      order.run(id("3", n), buyer, listingId, seller, price, when, when, feeRon, netRon);
      if (stars)
        review.run(id("4", n), listingId, buyer, stars, REVIEW_TEXT[n % REVIEW_TEXT.length] ?? null, when, when);
    };
    const priced = (m: Mock): number => m.price ?? 0;
    sell(DEMO, "10000000000000000000000000000001", SELLER, 49, 21, 5);
    sell(DEMO, "10000000000000000000000000000002", SELLER, 129, 15);
    sell(DEMO, byIndex(0).id, ELENA, priced(byIndex(0)), 12, 4);
    sell(DEMO, byIndex(1).id, RADU, priced(byIndex(1)), 8, 5);
    sell(DEMO, byIndex(2).id, CRISTINA, priced(byIndex(2)), 5, 4);
    sell(DEMO, byIndex(3).id, SELLER, priced(byIndex(3)), 2);
    sell(ELENA, "10000000000000000000000000000003", DEMO, 29, 18, 5);
    sell(RADU, byIndex(5).id, DEMO, priced(byIndex(5)), 14, 4);
    sell(CRISTINA, byIndex(11).id, DEMO, priced(byIndex(11)), 9);
    sell(SELLER, byIndex(17).id, DEMO, priced(byIndex(17)), 3);

    const conversation = db.prepare(
      "INSERT OR IGNORE INTO conversations (id, listing_id, buyer_id, seller_id, created_at, last_message_at) VALUES (?, ?, ?, ?, ?, ?)",
    );
    const message = db.prepare(
      "INSERT OR IGNORE INTO messages (id, conversation_id, sender_id, body, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    );
    let m = 0;
    const talk = (
      cid: string,
      listingId: string,
      buyer: string,
      seller: string,
      lines: readonly (readonly [string, string, boolean])[],
      daysAgo: number,
    ) => {
      conversation.run(cid, listingId, buyer, seller, sqlDate(daysAgo, 3), sqlDate(daysAgo - 1));
      lines.forEach(([sender, body, read], i) => {
        m += 1;
        const at = sqlDate(daysAgo, 3 - i);
        message.run(id("6", m), cid, sender, body, read ? at : null, at);
      });
    };
    const elenaListing = byIndex(0);
    talk(
      id("5", 1),
      elenaListing.id,
      DEMO,
      ELENA,
      [
        [DEMO, "Bună ziua! Fișierele includ și versiunea editabilă a ilustrațiilor?", true],
        [ELENA, "Bună! Da, în arhivă găsești și fișierele sursă, nu doar exporturile.", true],
        [ELENA, "Dacă îți trebuie o variantă în alte culori, spune-mi și o pregătesc.", false],
      ],
      4,
    );
    talk(
      id("5", 2),
      "10000000000000000000000000000003",
      JANE,
      DEMO,
      [
        [JANE, "Salut! Pot folosi șablonul și pentru un CV în limba engleză?", true],
        [DEMO, "Da, textul se schimbă liber. Fonturile rămân aceleași.", true],
        [JANE, "Perfect, mulțumesc!", true],
      ],
      7,
    );
    talk(
      id("5", 3),
      byIndex(3).id,
      DEMO,
      SELLER,
      [
        [DEMO, "Licența comercială acoperă și proiecte pentru clienți?", true],
        [SELLER, "Da, poți folosi pachetul în proiecte pentru clienți, fără a-l revinde ca atare.", true],
      ],
      10,
    );

    const favorite = db.prepare("INSERT OR IGNORE INTO favorites (user_id, listing_id, created_at) VALUES (?, ?, ?)");
    [0, 6, 9, 14, 19, 24, 28, 33, 38].forEach((i, k) => favorite.run(DEMO, byIndex(i).id, sqlDate(k + 1)));
  })();

  for (const f of files) await writeIfMissing(f.file, f.data);
}
