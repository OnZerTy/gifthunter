import type { ConnectorProduct, Store } from "../types";
import type { MerchantConnector } from "./types";
import { addDays, todayISO } from "../pricing";
// Photos libres de droits (Openverse : Flickr / Wikimedia, usage commercial autorisé),
// générées par scripts/fetch-demo-images.mjs. Elles illustrent le type de produit.
import demoImages from "./demo-images.json";

type DemoImage = { url: string; creator: string | null; license: string; source: string; page: string | null };
const DEMO_IMAGES = demoImages as Record<string, DemoImage>;

function photoCredit(img: DemoImage | undefined): string {
  if (!img) return "";
  const src = img.source === "wikimedia" ? "Wikimedia Commons" : "Flickr";
  return ` Photo d'illustration : ${img.creator ?? "auteur inconnu"}, ${img.license}, via ${src}.`;
}

/**
 * ⚠️ ADAPTATEUR DE DÉMONSTRATION ⚠️
 * Génère un catalogue FICTIF pour faire tourner le site sans identifiants marchands.
 * Les produits sont génériques (« Marque démo »), les prix et historiques sont simulés
 * et tous les enregistrements portent is_demo = 1 : l'interface les signale comme tels.
 * Les liens « Voir l'offre » mènent à une recherche sur la vraie boutique, pas à un produit précis.
 */

type T = [title: string, sub: string, base: number, emoji: string, tags: string[]];

const TEMPLATES: T[] = [
  // High-tech
  ["Casque Bluetooth à réduction de bruit", "high-tech", 79.99, "🎧", ["homme", "femme", "ados", "noel", "anniversaire", "musique", "tendance"]],
  ["Écouteurs sans fil True Wireless", "high-tech", 39.99, "🎵", ["ados", "homme", "femme", "amis", "noel", "musique", "tendance"]],
  ["Enceinte Bluetooth étanche", "high-tech", 49.99, "🔊", ["homme", "ados", "amis", "noel", "musique", "plage"]],
  ["Montre connectée sport", "high-tech", 89.99, "⌚", ["homme", "femme", "sport", "noel", "anniversaire", "tendance"]],
  ["Bracelet d'activité", "high-tech", 34.99, "📟", ["femme", "homme", "parents", "sport", "toutes-occasions"]],
  ["Liseuse numérique 6 pouces", "high-tech", 109.99, "📖", ["femme", "parents", "noel", "lecture"]],
  ["Batterie externe 20 000 mAh", "high-tech", 29.99, "🔋", ["homme", "ados", "collegues", "amis", "voyage"]],
  ["Chargeur sans fil 3-en-1", "high-tech", 35.99, "⚡", ["homme", "femme", "collegues", "originaux"]],
  ["Projecteur vidéo portable", "high-tech", 129.99, "📽️", ["couples", "parents", "noel", "cinema"]],
  ["Appareil photo instantané", "high-tech", 74.99, "📸", ["ados", "femme", "amis", "anniversaire", "originaux", "tendance"]],
  ["Imprimante photo de poche", "high-tech", 59.99, "🖨️", ["ados", "femme", "amis", "originaux"]],
  ["Tablette 10 pouces", "high-tech", 179.99, "📱", ["enfants", "parents", "noel"]],
  ["Lampe de bureau LED connectée", "high-tech", 27.99, "💡", ["collegues", "ados", "toutes-occasions"]],
  ["Clavier mécanique compact", "high-tech", 59.99, "⌨️", ["homme", "ados", "gaming", "collegues"]],
  ["Station météo connectée", "high-tech", 44.99, "🌦️", ["homme", "parents", "originaux"]],
  ["Radio-réveil simulateur d'aube", "high-tech", 39.99, "🌅", ["parents", "femme", "toutes-occasions"]],
  // Gaming
  ["Manette sans fil pour console", "gaming", 54.99, "🎮", ["homme", "ados", "enfants", "noel", "gaming", "tendance"]],
  ["Casque gaming surround", "gaming", 49.99, "🎧", ["ados", "homme", "gaming", "anniversaire"]],
  ["Souris gaming RGB", "gaming", 29.99, "🖱️", ["ados", "homme", "gaming", "amis"]],
  ["Tapis de souris XXL lumineux", "gaming", 19.99, "🟪", ["ados", "gaming", "amis"]],
  ["Console rétro 400 jeux", "gaming", 39.99, "👾", ["homme", "amis", "originaux", "insolites", "gaming"]],
  ["Volant de course pour console", "gaming", 119.99, "🏎️", ["homme", "ados", "gaming", "noel"]],
  ["Chaise gaming ergonomique", "gaming", 149.99, "🪑", ["ados", "homme", "gaming"]],
  ["Lampe Pixel Art", "gaming", 24.99, "🕹️", ["ados", "enfants", "gaming", "originaux"]],
  // Décoration
  ["Lampe lune 3D", "decoration", 22.99, "🌕", ["femme", "enfants", "romantiques", "originaux", "tendance"]],
  ["Diffuseur d'huiles essentielles", "decoration", 26.99, "🌿", ["femme", "parents", "collegues", "toutes-occasions"]],
  ["Cadre photo numérique", "decoration", 59.99, "🖼️", ["parents", "couples", "noel", "anniversaire"]],
  ["Affiche carte des étoiles personnalisée", "decoration", 34.99, "✨", ["couples", "romantiques", "personnalises", "saint-valentin"]],
  ["Bougie parfumée artisanale", "decoration", 18.99, "🕯️", ["femme", "amis", "collegues", "romantiques", "toutes-occasions"]],
  ["Plante artificielle design", "decoration", 16.99, "🪴", ["collegues", "amis", "toutes-occasions"]],
  ["Guirlande lumineuse photos", "decoration", 12.99, "💡", ["ados", "femme", "couples", "romantiques", "noel"]],
  ["Horloge murale scandinave", "decoration", 29.99, "🕰️", ["parents", "couples", "toutes-occasions"]],
  ["Globe terrestre lumineux", "decoration", 39.99, "🌍", ["enfants", "homme", "originaux"]],
  // Beauté
  ["Coffret soins visage", "beaute", 39.99, "🧴", ["femme", "noel", "anniversaire", "romantiques"]],
  ["Palette de maquillage 40 teintes", "beaute", 24.99, "💄", ["femme", "ados", "noel", "tendance"]],
  ["Brosse soufflante 3-en-1", "beaute", 49.99, "💇", ["femme", "ados", "anniversaire", "tendance"]],
  ["Coffret barbe et rasage", "beaute", 29.99, "🧔", ["homme", "noel", "anniversaire"]],
  ["Masque LED soin du visage", "beaute", 69.99, "😷", ["femme", "insolites", "tendance"]],
  ["Coffret bain moussant & sels", "beaute", 19.99, "🛁", ["femme", "parents", "collegues", "noel"]],
  ["Lisseur à cheveux céramique", "beaute", 34.99, "✨", ["femme", "ados"]],
  ["Coffret parfum découverte", "beaute", 44.99, "🌸", ["femme", "homme", "noel", "saint-valentin", "romantiques"]],
  // Mode
  ["Pull de Noël rigolo", "mode", 24.99, "🎄", ["homme", "femme", "amis", "collegues", "noel", "insolites"]],
  ["Baskets blanches en cuir", "mode", 69.99, "👟", ["homme", "femme", "ados", "tendance"]],
  ["Écharpe en laine douce", "mode", 22.99, "🧣", ["femme", "homme", "parents", "noel"]],
  ["Pyjama en flanelle", "mode", 27.99, "🛌", ["femme", "enfants", "couples", "noel"]],
  ["Chaussons fourrés", "mode", 17.99, "🧦", ["femme", "parents", "collegues", "noel"]],
  ["Chaussettes fantaisie (lot de 5)", "mode", 12.99, "🧦", ["homme", "amis", "collegues", "insolites", "originaux"]],
  ["Sweat à capuche oversize", "mode", 34.99, "🧥", ["ados", "homme", "femme", "tendance"]],
  ["Bonnet tricoté à pompon", "mode", 14.99, "🧶", ["enfants", "femme", "ados", "noel"]],
  // Bijoux
  ["Collier prénom personnalisé", "bijoux", 29.99, "📿", ["femme", "romantiques", "personnalises", "saint-valentin", "anniversaire"]],
  ["Bracelet gravé", "bijoux", 19.99, "💫", ["femme", "homme", "couples", "personnalises", "romantiques"]],
  ["Bague ajustable argent", "bijoux", 24.99, "💍", ["femme", "romantiques", "saint-valentin"]],
  ["Montre minimaliste", "bijoux", 59.99, "⌚", ["homme", "femme", "anniversaire", "tendance"]],
  ["Boucles d'oreilles perles", "bijoux", 16.99, "🦪", ["femme", "parents", "noel"]],
  ["Bracelets de couple aimantés", "bijoux", 14.99, "🧲", ["couples", "romantiques", "saint-valentin"]],
  ["Boîte à bijoux de voyage", "bijoux", 13.99, "🎀", ["femme", "amis", "toutes-occasions"]],
  // Sport
  ["Tapis de yoga antidérapant", "sport", 24.99, "🧘", ["femme", "sport", "toutes-occasions"]],
  ["Pistolet de massage musculaire", "sport", 59.99, "💪", ["homme", "femme", "sport", "tendance"]],
  ["Gourde isotherme inox", "sport", 17.99, "🥤", ["collegues", "ados", "sport", "toutes-occasions"]],
  ["Corde à sauter connectée", "sport", 22.99, "🪢", ["sport", "ados", "originaux"]],
  ["Haltères réglables", "sport", 79.99, "🏋️", ["homme", "sport"]],
  ["Sac de sport imperméable", "sport", 29.99, "🎒", ["homme", "femme", "sport"]],
  ["Lampe frontale rechargeable", "sport", 19.99, "🔦", ["homme", "parents", "sport", "randonnee"]],
  ["Trottinette électrique", "sport", 299.99, "🛴", ["ados", "homme", "noel"]],
  // Cuisine
  ["Friteuse sans huile 5 L", "cuisine", 89.99, "🍟", ["parents", "couples", "noel", "tendance"]],
  ["Machine à café à capsules", "cuisine", 69.99, "☕", ["parents", "couples", "collegues", "noel"]],
  ["Blender chauffant", "cuisine", 79.99, "🥤", ["parents", "femme"]],
  ["Coffret épices du monde", "cuisine", 24.99, "🌶️", ["homme", "amis", "parents", "originaux"]],
  ["Kit à cocktails 12 pièces", "cuisine", 32.99, "🍸", ["amis", "couples", "homme", "anniversaire"]],
  ["Machine à pop-corn rétro", "cuisine", 29.99, "🍿", ["enfants", "couples", "originaux", "insolites", "cinema"]],
  ["Couteau de chef japonais", "cuisine", 44.99, "🔪", ["homme", "parents"]],
  ["Gaufrier double", "cuisine", 34.99, "🧇", ["parents", "enfants", "noel"]],
  ["Mug chauffant connecté", "cuisine", 39.99, "☕", ["collegues", "originaux", "insolites"]],
  ["Coffret thés de Noël", "cuisine", 19.99, "🍵", ["femme", "parents", "collegues", "noel"]],
  ["Fontaine à chocolat", "cuisine", 27.99, "🍫", ["couples", "enfants", "romantiques", "insolites"]],
  ["Planche à découper personnalisée", "cuisine", 26.99, "🪵", ["parents", "couples", "personnalises"]],
  // Maison
  ["Plaid polaire XXL", "maison", 24.99, "🛋️", ["femme", "parents", "couples", "noel"]],
  ["Couverture chauffante", "maison", 49.99, "🔥", ["parents", "femme", "noel"]],
  ["Aspirateur robot", "maison", 179.99, "🤖", ["parents", "couples", "noel"]],
  ["Parure de lit en lin", "maison", 59.99, "🛏️", ["couples", "parents"]],
  ["Peignoir moelleux", "maison", 29.99, "🥋", ["femme", "homme", "parents", "noel"]],
  ["Coussin chauffant relaxant", "maison", 21.99, "🫶", ["parents", "collegues", "femme"]],
  ["Coffret outils multifonction", "maison", 39.99, "🧰", ["homme", "parents", "bricolage"]],
  // Animaux
  ["Arbre à chat compact", "animaux", 49.99, "🐱", ["animaux", "femme", "originaux"]],
  ["Jouet interactif pour chien", "animaux", 14.99, "🐶", ["animaux", "amis"]],
  ["Coussin apaisant pour animaux", "animaux", 24.99, "🐾", ["animaux", "toutes-occasions"]],
  ["Médaille personnalisée pour chien", "animaux", 9.99, "🏷️", ["animaux", "personnalises"]],
  ["Fontaine à eau pour chat", "animaux", 27.99, "💧", ["animaux"]],
  // Loisirs
  ["Kit peinture par numéros", "loisirs", 19.99, "🎨", ["femme", "parents", "ados", "originaux"]],
  ["Puzzle 1000 pièces paysage", "loisirs", 14.99, "🧩", ["parents", "couples", "noel"]],
  ["Jeu de société d'ambiance", "loisirs", 24.99, "🎲", ["amis", "couples", "ados", "noel", "anniversaire"]],
  ["Escape game en boîte", "loisirs", 22.99, "🔐", ["amis", "couples", "originaux"]],
  ["Kit de broderie débutant", "loisirs", 16.99, "🧵", ["femme", "ados", "originaux"]],
  ["Coffret Lego-compatible architecture", "loisirs", 39.99, "🧱", ["homme", "enfants", "ados", "noel"]],
  ["Télescope débutant", "loisirs", 89.99, "🔭", ["enfants", "homme", "noel", "originaux"]],
  ["Kit de culture de champignons", "loisirs", 21.99, "🍄", ["insolites", "originaux", "amis"]],
  ["Ukulélé soprano", "loisirs", 34.99, "🪕", ["ados", "femme", "musique", "originaux"]],
  ["Carnet de voyage à remplir", "loisirs", 12.99, "📔", ["femme", "amis", "couples", "voyage"]],
  ["Livre « 100 dates à faire en couple »", "loisirs", 15.99, "💌", ["couples", "romantiques", "saint-valentin", "lecture"]],
  ["Peluche géante", "loisirs", 29.99, "🧸", ["enfants", "femme", "romantiques", "saint-valentin"]],
  ["Robot éducatif à coder", "loisirs", 49.99, "🤖", ["enfants", "noel", "originaux"]],
  ["Kit slime & paillettes", "loisirs", 12.99, "🌈", ["enfants", "noel", "anniversaire"]],
  ["Calendrier de l'Avent gourmand", "loisirs", 24.99, "📅", ["femme", "enfants", "collegues", "noel"]],
  // Gadgets
  ["Mini-réfrigérateur de bureau", "gadgets", 39.99, "🧊", ["collegues", "ados", "insolites"]],
  ["Porte-clés localisateur Bluetooth", "gadgets", 19.99, "🔑", ["homme", "parents", "collegues", "toutes-occasions"]],
  ["Lampe à lave", "gadgets", 24.99, "🫧", ["ados", "originaux", "insolites"]],
  ["Distributeur de bonbons rétro", "gadgets", 16.99, "🍬", ["enfants", "collegues", "insolites"]],
  ["Réveil qui s'enfuit", "gadgets", 22.99, "⏰", ["ados", "amis", "insolites", "originaux"]],
  ["Boule à neige personnalisée", "gadgets", 18.99, "❄️", ["enfants", "parents", "personnalises", "noel"]],
  ["Hand spinner lumineux", "gadgets", 6.99, "🌀", ["enfants", "ados"]],
  ["Ventilateur USB de bureau", "gadgets", 9.99, "🌬️", ["collegues", "ados"]],
  ["Stylo 3D", "gadgets", 29.99, "🖊️", ["ados", "enfants", "originaux", "insolites"]],
  ["Mini aspirateur de bureau", "gadgets", 8.99, "🧹", ["collegues", "insolites"]],
  ["Gobelet qui change de couleur", "gadgets", 7.99, "🥤", ["enfants", "amis"]],
  // Accessoires
  ["Portefeuille anti-RFID", "accessoires", 19.99, "👛", ["homme", "parents", "collegues"]],
  ["Sac à main bandoulière", "accessoires", 39.99, "👜", ["femme", "anniversaire", "tendance"]],
  ["Lunettes de soleil polarisées", "accessoires", 24.99, "🕶️", ["homme", "femme", "ados"]],
  ["Trousse de toilette en cuir", "accessoires", 29.99, "🧳", ["homme", "voyage"]],
  ["Porte-cartes gravé", "accessoires", 17.99, "💳", ["homme", "personnalises", "collegues"]],
  ["Parapluie inversé", "accessoires", 19.99, "☂️", ["femme", "parents", "originaux"]],
  ["Coque de téléphone personnalisée", "accessoires", 9.99, "📱", ["ados", "femme", "personnalises"]],
  ["Gants tactiles hiver", "accessoires", 11.99, "🧤", ["homme", "femme", "collegues", "noel"]],
  ["Étiquettes bagage cuir (lot de 2)", "accessoires", 8.99, "🏷️", ["couples", "voyage", "personnalises"]],
];

const AFFINITY: Record<string, string[]> = {
  "high-tech": ["amazon", "fnac", "darty", "boulanger", "cdiscount", "aliexpress", "temu", "rakuten", "ebay", "coolblue", "mediamarkt", "carrefour"],
  gaming: ["amazon", "fnac", "cdiscount", "rakuten", "ebay", "boulanger", "mediamarkt", "aliexpress"],
  decoration: ["laredoute", "etsy", "amazon", "temu", "cdiscount", "carrefour", "veepee"],
  beaute: ["amazon", "shein", "veepee", "carrefour", "laredoute", "cdiscount"],
  mode: ["shein", "zalando", "laredoute", "veepee", "amazon", "temu"],
  bijoux: ["etsy", "amazon", "shein", "laredoute", "aliexpress", "zalando"],
  sport: ["amazon", "cdiscount", "zalando", "carrefour", "decathlon", "aliexpress"].filter((s) => s !== "decathlon"),
  cuisine: ["darty", "boulanger", "amazon", "cdiscount", "carrefour", "fnac", "coolblue"],
  maison: ["laredoute", "amazon", "cdiscount", "carrefour", "darty", "veepee"],
  animaux: ["amazon", "temu", "cdiscount", "carrefour", "aliexpress"],
  loisirs: ["fnac", "amazon", "etsy", "cdiscount", "rakuten", "carrefour"],
  gadgets: ["temu", "aliexpress", "amazon", "cdiscount", "ebay", "shein"],
  accessoires: ["zalando", "amazon", "shein", "etsy", "laredoute", "temu"],
};

const SEARCH_URL: Record<string, (q: string) => string> = {
  amazon: (q) => `https://www.amazon.fr/s?k=${q}`,
  shein: (q) => `https://fr.shein.com/pdsearch/${q}/`,
  temu: (q) => `https://www.temu.com/search_result.html?search_key=${q}`,
  aliexpress: (q) => `https://fr.aliexpress.com/w/wholesale-${q}.html`,
  cdiscount: (q) => `https://www.cdiscount.com/search/10/${q}.html`,
  fnac: (q) => `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${q}`,
  darty: (q) => `https://www.darty.com/nav/recherche?text=${q}`,
  boulanger: (q) => `https://www.boulanger.com/resultats?tr=${q}`,
  veepee: () => `https://www.veepee.fr/`,
  zalando: (q) => `https://www.zalando.fr/catalogue/?q=${q}`,
  etsy: (q) => `https://www.etsy.com/fr/search?q=${q}`,
  laredoute: (q) => `https://www.laredoute.fr/psrch/psrch.aspx?kwrd=${q}`,
  carrefour: (q) => `https://www.carrefour.fr/s?q=${q}`,
  rakuten: (q) => `https://fr.shopping.rakuten.com/search/${q}`,
  ebay: (q) => `https://www.ebay.fr/sch/i.html?_nkw=${q}`,
  coolblue: (q) => `https://www.coolblue.be/fr/rechercher?query=${q}`,
  mediamarkt: (q) => `https://www.mediamarkt.be/fr/search.html?query=${q}`,
};

export function storeSearchUrl(storeId: string, title: string): string {
  const q = encodeURIComponent(title);
  return (SEARCH_URL[storeId] ?? ((x: string) => `https://www.google.com/search?q=${x}`))(q);
}

// Générateur pseudo-aléatoire déterministe (mulberry32) : le catalogue démo est stable.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function psychological(p: number): number {
  if (p < 10) return Math.max(1.99, Math.round(p) - 0.01);
  if (p < 100) return Math.round(p) - 0.01;
  return Math.round(p / 5) * 5 - 0.01;
}

const VARIANTS = ["", " — édition premium", " — coloris nuit"];

export function generateDemoCatalog(stores: Store[], today = todayISO()): ConnectorProduct[] {
  const enabled = new Set(stores.filter((s) => s.enabled).map((s) => s.id));
  const storeMap = new Map(stores.map((s) => [s.id, s]));
  const out: ConnectorProduct[] = [];

  TEMPLATES.forEach((tpl, ti) => {
    const variantCount = ti % 4 === 0 ? 2 : 1;
    for (let v = 0; v < variantCount; v++) {
      const [baseTitle, sub, basePrice, emoji, tags] = tpl;
      const title = baseTitle + VARIANTS[v];
      const r = rng(hash(title));
      const gtin = `DEMO${String(hash(title)).padStart(10, "0")}`;
      const base = basePrice * (v === 1 ? 1.35 : 1);
      const candidates = (AFFINITY[sub] ?? Object.keys(SEARCH_URL)).filter((s) => enabled.has(s));
      const nOffers = Math.min(candidates.length, 1 + Math.floor(r() * 4));
      const chosen = [...candidates].sort(() => r() - 0.5).slice(0, nOffers);
      const ageDays = r() < 0.12 ? Math.floor(r() * 10) : 60; // 12 % de nouveautés à historique court

      for (const storeId of chosen) {
        const store = storeMap.get(storeId)!;
        const storeFactor = storeId === "aliexpress" || storeId === "temu" || storeId === "shein" ? 0.7 + r() * 0.15 : 0.9 + r() * 0.25;
        const regular = psychological(base * storeFactor);
        const history: { date: string; price: number }[] = [];
        const roll = r();
        let dropDay = -1;
        let dropPct = 0;
        let spikeStart = -1;
        if (roll < 0.5) {
          dropDay = Math.floor(r() * 21); // baisse il y a 0 à 20 jours
          dropPct = 0.08 + r() * 0.5;
        } else if (roll < 0.58) {
          // Schéma « faux prix barré » : hausse puis retour au prix habituel. L'algorithme ne doit pas y voir de promo.
          spikeStart = 12;
          dropDay = 2;
        }
        for (let d = ageDays; d >= 0; d--) {
          let p = regular;
          if (spikeStart >= 0 && d <= spikeStart && d > dropDay) p = psychological(regular * 1.4);
          else if (spikeStart < 0 && dropDay >= 0 && d <= dropDay) p = psychological(regular * (1 - dropPct));
          if (d % 7 === 0 || d === ageDays || d === dropDay || d === dropDay + 1 || d === spikeStart || d === spikeStart + 1 || d === 0) {
            history.push({ date: addDays(today, -d), price: p });
          }
        }
        const price = history[history.length - 1].price;
        const shipping = store.freeShippingFrom !== null && price >= store.freeShippingFrom ? 0 : store.defaultShipping;
        out.push({
          externalId: `${storeId}-${hash(title)}`,
          storeId,
          title,
          brand: "Marque démo",
          description: `Produit de démonstration (« ${title} »). Prix et historique simulés pour illustrer le fonctionnement de GiftHunter : ils ne correspondent à aucune offre réelle.${photoCredit(DEMO_IMAGES[baseTitle])}`,
          image: DEMO_IMAGES[baseTitle]?.url ?? null,
          gtin,
          url: storeSearchUrl(storeId, baseTitle),
          price,
          shipping,
          deliveryDays: store.deliveryDays + Math.floor(r() * 3),
          inStock: r() > 0.05,
          sub,
          tags,
          emoji,
          isDemo: true,
          history,
        });
      }
    }
  });
  return out;
}

export const demoConnector: MerchantConnector = {
  id: "demo",
  label: "Données de démonstration",
  requiredEnv: [],
  isConfigured: () => process.env.DEMO_MODE !== "false",
  async fetchProducts(store) {
    return generateDemoCatalog([store]);
  },
};
