// Laptop catalogue seed.
//
// IMPORTANT / HONESTY RULE
// No template measurement below is presented as verified. Lid dimensions are
// derived from manufacturer-published EXTERNAL dimensions (the closed lid is the
// device footprint) and are stored as "provisional": a physical check of the
// actual device is required before production. Palm rest, trackpad, keyboard
// deck and bottom cover templates are NOT enabled because we do not have
// measured data for them. Models without a template are "pending".

export type CoverageKey =
  | "top_lid"
  | "palm_rest"
  | "trackpad"
  | "keyboard_deck"
  | "bottom_cover"
  | "full";

export type TemplateSeed = {
  name: string;
  version: string;
  lid?: [number, number];
  deck?: [number, number];
  trackpad?: [number, number];
  cornerRadius?: number;
  logoPosition?: string;
  cameraPosition?: string;
  ports?: { side: string; type: string }[];
  vents?: { zone: string }[];
  status: "provisional" | "pending";
  source: string;
  coverages: { coverage: CoverageKey; available: boolean }[];
};

export type ModelSeed = {
  slug: string;
  name: string;
  series: string;
  productNumber?: string;
  modelIdentifier?: string;
  generation?: string;
  year?: number;
  screen?: string;
  aliases: string[];
  status: "provisional" | "pending";
  notes?: string;
  template?: TemplateSeed;
};

export type BrandSeed = {
  slug: string;
  name: string;
  nameAr: string;
  accent: string;
  series: { slug: string; name: string }[];
  models: ModelSeed[];
};

const SOURCE_EXT = "Dimensions extérieures constructeur (fiche technique) - à confirmer par mesure physique";

const lidOnly = (): { coverage: CoverageKey; available: boolean }[] => [
  { coverage: "top_lid", available: true },
  { coverage: "palm_rest", available: false },
  { coverage: "trackpad", available: false },
  { coverage: "keyboard_deck", available: false },
  { coverage: "bottom_cover", available: false },
  { coverage: "full", available: false },
];

export const BRANDS: BrandSeed[] = [
  {
    slug: "hp",
    name: "HP",
    nameAr: "إتش بي",
    accent: "#0096D6",
    series: [
      { slug: "pavilion", name: "Pavilion" },
      { slug: "victus", name: "Victus" },
      { slug: "elitebook", name: "EliteBook" },
      { slug: "probook", name: "ProBook" },
    ],
    models: [
      {
        slug: "hp-pavilion-15-eg",
        name: "Pavilion 15 (15-eg)",
        series: "pavilion",
        generation: "11th/12th Gen Intel",
        year: 2021,
        screen: "15.6\"",
        aliases: ["pavillon 15", "hp 15", "15-eg", "بافيليون"],
        status: "provisional",
        template: {
          name: "Pavilion 15-eg lid",
          version: "0.1",
          lid: [360.2, 234.0],
          status: "provisional",
          source: SOURCE_EXT,
          cameraPosition: "top center bezel",
          coverages: lidOnly(),
        },
      },
      {
        slug: "hp-victus-15-fb",
        name: "Victus 15 (15-fb)",
        series: "victus",
        year: 2022,
        screen: "15.6\"",
        aliases: ["hp gaming 15", "victus 15", "فيكتوس"],
        status: "pending",
      },
      {
        slug: "hp-elitebook-840-g9",
        name: "EliteBook 840 G9",
        series: "elitebook",
        year: 2022,
        screen: "14\"",
        aliases: ["840 g9", "elitebook 840"],
        status: "pending",
      },
    ],
  },
  {
    slug: "dell",
    name: "Dell",
    nameAr: "ديل",
    accent: "#007DB8",
    series: [
      { slug: "inspiron", name: "Inspiron" },
      { slug: "xps", name: "XPS" },
      { slug: "latitude", name: "Latitude" },
      { slug: "vostro", name: "Vostro" },
    ],
    models: [
      {
        slug: "dell-inspiron-15-3520",
        name: "Inspiron 15 3520",
        series: "inspiron",
        productNumber: "3520",
        year: 2022,
        screen: "15.6\"",
        aliases: ["inspiron 3520", "dell 3520", "انسبيرون"],
        status: "provisional",
        template: {
          name: "Inspiron 3520 lid",
          version: "0.1",
          lid: [358.5, 235.6],
          status: "provisional",
          source: SOURCE_EXT,
          cameraPosition: "top center bezel",
          coverages: lidOnly(),
        },
      },
      {
        slug: "dell-xps-13-9315",
        name: "XPS 13 (9315)",
        series: "xps",
        productNumber: "9315",
        year: 2022,
        screen: "13.4\"",
        aliases: ["xps 13", "xps 9315"],
        status: "pending",
      },
      {
        slug: "dell-latitude-5540",
        name: "Latitude 5540",
        series: "latitude",
        year: 2023,
        screen: "15.6\"",
        aliases: ["latitude 5540"],
        status: "pending",
      },
    ],
  },
  {
    slug: "lenovo",
    name: "Lenovo",
    nameAr: "لينوفو",
    accent: "#E2231A",
    series: [
      { slug: "ideapad", name: "IdeaPad" },
      { slug: "thinkpad", name: "ThinkPad" },
      { slug: "legion", name: "Legion" },
      { slug: "loq", name: "LOQ" },
    ],
    models: [
      {
        slug: "lenovo-ideapad-3-15itl6",
        name: "IdeaPad 3 15ITL6",
        series: "ideapad",
        generation: "11th Gen Intel",
        year: 2021,
        screen: "15.6\"",
        aliases: ["ideapad 3", "15itl6", "ايديا باد"],
        status: "provisional",
        template: {
          name: "IdeaPad 3 15ITL6 lid",
          version: "0.1",
          lid: [359.9, 236.5],
          status: "provisional",
          source: SOURCE_EXT,
          cameraPosition: "top center bezel",
          coverages: lidOnly(),
        },
      },
      {
        slug: "lenovo-thinkpad-t14-gen4",
        name: "ThinkPad T14 Gen 4",
        series: "thinkpad",
        year: 2023,
        screen: "14\"",
        aliases: ["t14", "thinkpad t14", "ثينك باد"],
        status: "pending",
      },
      {
        slug: "lenovo-legion-5-15ach6h",
        name: "Legion 5 15ACH6H",
        series: "legion",
        year: 2021,
        screen: "15.6\"",
        aliases: ["legion 5", "ليجيون"],
        status: "pending",
      },
    ],
  },
  {
    slug: "asus",
    name: "ASUS",
    nameAr: "أسوس",
    accent: "#0C2340",
    series: [
      { slug: "vivobook", name: "VivoBook" },
      { slug: "zenbook", name: "ZenBook" },
      { slug: "tuf-gaming", name: "TUF Gaming" },
      { slug: "rog", name: "ROG" },
      { slug: "x-series", name: "X Series" },
    ],
    models: [
      {
        slug: "asus-vivobook-15-x1502",
        name: "VivoBook 15 (X1502)",
        series: "vivobook",
        productNumber: "X1502",
        year: 2022,
        screen: "15.6\"",
        aliases: ["vivobook 15", "x1502", "فيفوبوك"],
        status: "provisional",
        template: {
          name: "VivoBook 15 X1502 lid",
          version: "0.1",
          lid: [359.7, 232.5],
          status: "provisional",
          source: SOURCE_EXT,
          cameraPosition: "top center bezel",
          coverages: lidOnly(),
        },
      },
      {
        slug: "asus-rog-strix-g15",
        name: "ROG Strix G15",
        series: "rog",
        year: 2022,
        screen: "15.6\"",
        aliases: ["rog g15", "strix", "روج"],
        status: "pending",
      },
      {
        slug: "asus-zenbook-14-ux3402",
        name: "ZenBook 14 (UX3402)",
        series: "zenbook",
        productNumber: "UX3402",
        year: 2022,
        screen: "14\"",
        aliases: ["zenbook 14", "ux3402", "زين بوك"],
        status: "pending",
      },
      {
        slug: "asus-rog-strix-g15-g512",
        name: "ROG Strix G15 (G512)",
        series: "rog",
        productNumber: "G512",
        screen: "15.6\"",
        aliases: ["g512", "strix g15", "rog g15"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-rog-strix-g16-g614j",
        name: "ROG Strix G16 (G614J)",
        series: "rog",
        productNumber: "G614J",
        screen: "16\"",
        aliases: ["g614j", "strix g16"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-rog-strix-g17-g713qm",
        name: "ROG Strix G17 (G713QM)",
        series: "rog",
        productNumber: "G713QM",
        screen: "17.3\"",
        aliases: ["g713qm", "strix g17"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-rog-strix-scar-17-g733z",
        name: "ROG Strix Scar 17 (G733Z)",
        series: "rog",
        productNumber: "G733Z",
        screen: "17.3\"",
        aliases: ["g733z", "scar 17"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-rog-strix-scar-18-g834jz",
        name: "ROG Strix Scar 18 (G834JZ)",
        series: "rog",
        productNumber: "G834JZ",
        screen: "18\"",
        aliases: ["g834jz", "scar 18"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-rog-strix-gl503",
        name: "ROG Strix GL503",
        series: "rog",
        productNumber: "GL503",
        screen: "15.6\"",
        aliases: ["gl503"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-rog-strix-gl553",
        name: "ROG Strix GL553",
        series: "rog",
        productNumber: "GL553",
        screen: "15.6\"",
        aliases: ["gl553"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-tuf-gaming-a15-fa506ii",
        name: "TUF Gaming A15 (FA506II)",
        series: "tuf-gaming",
        productNumber: "FA506II",
        screen: "15.6\"",
        aliases: ["fa506", "tuf a15"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-tuf-gaming-a17-fa706",
        name: "TUF Gaming A17 (FA706)",
        series: "tuf-gaming",
        productNumber: "FA706",
        screen: "17.3\"",
        aliases: ["fa706", "tuf a17"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-tuf-dash-f15-fx517",
        name: "TUF Dash F15 (FX517)",
        series: "tuf-gaming",
        productNumber: "FX517",
        screen: "15.6\"",
        aliases: ["fx517", "dash f15"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-tuf-gaming-fx705d",
        name: "TUF Gaming FX705D",
        series: "tuf-gaming",
        productNumber: "FX705D",
        screen: "17.3\"",
        aliases: ["fx705"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-tuf-gaming-fx706",
        name: "TUF Gaming FX706",
        series: "tuf-gaming",
        productNumber: "FX706",
        screen: "17.3\"",
        aliases: ["fx706"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-vivobook-14-a415e",
        name: "VivoBook 14 (A415E)",
        series: "vivobook",
        productNumber: "A415E",
        screen: "14\"",
        aliases: ["a415", "vivobook 14"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-vivobook-15-a1505v",
        name: "VivoBook 15 (A1505V)",
        series: "vivobook",
        productNumber: "A1505V",
        screen: "15.6\"",
        aliases: ["a1505", "vivobook 15"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-vivobook-flip-14-tm420",
        name: "VivoBook Flip 14 (TM420)",
        series: "vivobook",
        productNumber: "TM420",
        screen: "14\"",
        aliases: ["tm420", "vivobook flip"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-vivobook-pro-16x-oled-m7600q",
        name: "VivoBook Pro 16X OLED (M7600Q)",
        series: "vivobook",
        productNumber: "M7600Q",
        screen: "16\"",
        aliases: ["m7600", "vivobook pro 16x"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-vivobook-s13-s330ua",
        name: "VivoBook S13 (S330UA)",
        series: "vivobook",
        productNumber: "S330UA",
        screen: "13.3\"",
        aliases: ["s330", "s13"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-zenbook-15",
        name: "ZenBook 15",
        series: "zenbook",
        screen: "15.6\"",
        aliases: ["zenbook 15"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-zenbook-pro",
        name: "ZenBook Pro",
        series: "zenbook",
        aliases: ["zenbook pro"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-x540-a540",
        name: "X540 / A540",
        series: "x-series",
        productNumber: "X540",
        screen: "15.6\"",
        aliases: ["a540", "x540"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
      {
        slug: "asus-x509f",
        name: "X509F",
        series: "x-series",
        productNumber: "X509F",
        screen: "15.6\"",
        aliases: ["x509"],
        status: "pending",
        notes: "Modèle référencé sur demande - gabarit non mesuré.",
      },
    ],
  },
  {
    slug: "acer",
    name: "Acer",
    nameAr: "إيسر",
    accent: "#83B81A",
    series: [
      { slug: "aspire", name: "Aspire" },
      { slug: "nitro", name: "Nitro" },
      { slug: "swift", name: "Swift" },
      { slug: "predator", name: "Predator" },
    ],
    models: [
      {
        slug: "acer-aspire-5-a515-56",
        name: "Aspire 5 (A515-56)",
        series: "aspire",
        productNumber: "A515-56",
        year: 2021,
        screen: "15.6\"",
        aliases: ["aspire 5", "a515", "اسبير"],
        status: "provisional",
        template: {
          name: "Aspire 5 A515-56 lid",
          version: "0.1",
          lid: [363.4, 238.5],
          status: "provisional",
          source: SOURCE_EXT,
          cameraPosition: "top center bezel",
          coverages: lidOnly(),
        },
      },
      {
        slug: "acer-nitro-5-an515",
        name: "Nitro 5 (AN515)",
        series: "nitro",
        productNumber: "AN515",
        year: 2021,
        screen: "15.6\"",
        aliases: ["nitro 5", "an515", "نيترو"],
        status: "pending",
      },
    ],
  },
  {
    slug: "apple",
    name: "Apple MacBook",
    nameAr: "آبل ماك بوك",
    accent: "#555555",
    series: [
      { slug: "macbook-air", name: "MacBook Air" },
      { slug: "macbook-pro", name: "MacBook Pro" },
    ],
    models: [
      {
        slug: "apple-macbook-air-13-m2",
        name: "MacBook Air 13\" (M2)",
        series: "macbook-air",
        modelIdentifier: "Mac14,2",
        generation: "Apple M2",
        year: 2022,
        screen: "13.6\"",
        aliases: ["macbook air m2", "air 13", "ماك بوك اير"],
        status: "provisional",
        template: {
          name: "MacBook Air 13 M2 lid",
          version: "0.1",
          lid: [304.1, 215.0],
          status: "provisional",
          source: SOURCE_EXT,
          logoPosition: "center lid (none on M2 Air)",
          cameraPosition: "top center notch",
          ports: [{ side: "left", type: "MagSafe + 2x USB-C + jack" }],
          coverages: lidOnly(),
        },
      },
      {
        slug: "apple-macbook-pro-14-m3",
        name: "MacBook Pro 14\" (M3)",
        series: "macbook-pro",
        generation: "Apple M3",
        year: 2023,
        screen: "14.2\"",
        aliases: ["macbook pro 14", "mbp 14", "ماك بوك برو"],
        status: "provisional",
        template: {
          name: "MacBook Pro 14 M3 lid",
          version: "0.1",
          lid: [312.6, 221.2],
          status: "provisional",
          source: SOURCE_EXT,
          cameraPosition: "top center notch",
          coverages: lidOnly(),
        },
      },
      {
        slug: "apple-macbook-air-15-m3",
        name: "MacBook Air 15\" (M3)",
        series: "macbook-air",
        generation: "Apple M3",
        year: 2024,
        screen: "15.3\"",
        aliases: ["macbook air 15", "air 15", "ماك بوك اير 15"],
        status: "pending",
      },
    ],
  },
  {
    slug: "msi",
    name: "MSI",
    nameAr: "إم إس آي",
    accent: "#FF0000",
    series: [
      { slug: "modern", name: "Modern" },
      { slug: "katana", name: "Katana" },
      { slug: "prestige", name: "Prestige" },
    ],
    models: [
      {
        slug: "msi-modern-15-b13m",
        name: "Modern 15 (B13M)",
        series: "modern",
        generation: "13th Gen Intel",
        year: 2023,
        screen: "15.6\"",
        aliases: ["modern 15", "b13m"],
        status: "pending",
      },
      {
        slug: "msi-katana-15-b13v",
        name: "Katana 15 (B13V)",
        series: "katana",
        year: 2023,
        screen: "15.6\"",
        aliases: ["katana 15", "b13v"],
        status: "pending",
      },
    ],
  },
  {
    slug: "huawei",
    name: "Huawei",
    nameAr: "هواوي",
    accent: "#CF0A2C",
    series: [{ slug: "matebook", name: "MateBook" }],
    models: [
      {
        slug: "huawei-matebook-d15",
        name: "MateBook D 15",
        series: "matebook",
        year: 2021,
        screen: "15.6\"",
        aliases: ["matebook d15", "d 15", "ميت بوك"],
        status: "provisional",
        template: {
          name: "MateBook D15 lid",
          version: "0.1",
          lid: [357.8, 229.9],
          status: "provisional",
          source: SOURCE_EXT,
          cameraPosition: "top center bezel",
          coverages: lidOnly(),
        },
      },
      {
        slug: "huawei-matebook-14",
        name: "MateBook 14",
        series: "matebook",
        year: 2023,
        screen: "14.2\"",
        aliases: ["matebook 14", "ميت بوك 14"],
        status: "pending",
      },
    ],
  },
  {
    slug: "microsoft",
    name: "Microsoft Surface",
    nameAr: "مايكروسوفت سيرفس",
    accent: "#0067B8",
    series: [{ slug: "surface-laptop", name: "Surface Laptop" }],
    models: [
      {
        slug: "microsoft-surface-laptop-5-13",
        name: "Surface Laptop 5 (13.5\")",
        series: "surface-laptop",
        year: 2022,
        screen: "13.5\"",
        aliases: ["surface laptop 5", "سيرفس لابتوب"],
        status: "provisional",
        template: {
          name: "Surface Laptop 5 13.5 lid",
          version: "0.1",
          lid: [308.0, 223.0],
          status: "provisional",
          source: SOURCE_EXT,
          cameraPosition: "top center bezel",
          coverages: lidOnly(),
        },
      },
      {
        slug: "microsoft-surface-laptop-6-13",
        name: "Surface Laptop 6 (13.5\")",
        series: "surface-laptop",
        year: 2024,
        screen: "13.5\"",
        aliases: ["surface laptop 6"],
        status: "pending",
      },
    ],
  },
];
