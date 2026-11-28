// Récupère une vraie photo (licence libre, usage commercial autorisé) pour chaque produit du
// catalogue de démonstration, via l'API publique Openverse (https://openverse.org).
// Résultat : src/lib/connectors/demo-images.json  →  { "<titre FR>": { url, creator, license, source, page } }
// Usage : node scripts/fetch-demo-images.mjs   (les entrées déjà présentes sont conservées)
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(import.meta.dirname, "..", "src", "lib", "connectors", "demo-images.json");

// Titre du catalogue démo → requête en anglais (bien plus de résultats sur Openverse).
const QUERIES = {
  "Casque Bluetooth à réduction de bruit": "wireless headphones",
  "Écouteurs sans fil True Wireless": "wireless earbuds",
  "Enceinte Bluetooth étanche": "bluetooth speaker",
  "Montre connectée sport": "smartwatch",
  "Bracelet d'activité": "fitness tracker wristband",
  "Liseuse numérique 6 pouces": "ebook reader kindle",
  "Batterie externe 20 000 mAh": "power bank",
  "Chargeur sans fil 3-en-1": "wireless charger",
  "Projecteur vidéo portable": "portable projector",
  "Appareil photo instantané": "instant camera polaroid",
  "Imprimante photo de poche": "portable photo printer",
  "Tablette 10 pouces": "tablet computer",
  "Lampe de bureau LED connectée": "led desk lamp",
  "Clavier mécanique compact": "mechanical keyboard",
  "Station météo connectée": "weather station display",
  "Radio-réveil simulateur d'aube": "alarm clock bedside",
  "Manette sans fil pour console": "game controller",
  "Casque gaming surround": "gaming headset",
  "Souris gaming RGB": "gaming mouse",
  "Tapis de souris XXL lumineux": "rgb mouse pad",
  "Console rétro 400 jeux": "retro handheld game console",
  "Volant de course pour console": "racing wheel gaming",
  "Chaise gaming ergonomique": "gaming chair",
  "Lampe Pixel Art": "pixel art lamp",
  "Lampe lune 3D": "moon lamp",
  "Diffuseur d'huiles essentielles": "essential oil diffuser",
  "Cadre photo numérique": "digital photo frame",
  "Affiche carte des étoiles personnalisée": "star map poster",
  "Bougie parfumée artisanale": "scented candle jar",
  "Plante artificielle design": "potted plant pot",
  "Guirlande lumineuse photos": "fairy lights photos",
  "Horloge murale scandinave": "wall clock",
  "Globe terrestre lumineux": "globe illuminated",
  "Coffret soins visage": "skincare products",
  "Palette de maquillage 40 teintes": "eyeshadow palette",
  "Brosse soufflante 3-en-1": "hair dryer",
  "Coffret barbe et rasage": "shaving kit",
  "Masque LED soin du visage": "led face mask",
  "Coffret bain moussant & sels": "bath salts",
  "Lisseur à cheveux céramique": "hair straightener",
  "Coffret parfum découverte": "perfume bottles",
  "Pull de Noël rigolo": "christmas sweater",
  "Baskets blanches en cuir": "white sneakers",
  "Écharpe en laine douce": "wool scarf",
  "Pyjama en flanelle": "flannel pajamas",
  "Chaussons fourrés": "slippers",
  "Chaussettes fantaisie (lot de 5)": "colorful socks",
  "Sweat à capuche oversize": "hoodie",
  "Bonnet tricoté à pompon": "pom pom beanie",
  "Collier prénom personnalisé": "name necklace",
  "Bracelet gravé": "engraved bracelet",
  "Bague ajustable argent": "silver ring",
  "Montre minimaliste": "minimalist wristwatch",
  "Boucles d'oreilles perles": "pearl earrings",
  "Bracelets de couple aimantés": "couple bracelets",
  "Boîte à bijoux de voyage": "jewelry box",
  "Tapis de yoga antidérapant": "yoga mat",
  "Pistolet de massage musculaire": "massage gun",
  "Gourde isotherme inox": "stainless steel water bottle",
  "Corde à sauter connectée": "jump rope",
  "Haltères réglables": "dumbbells",
  "Sac de sport imperméable": "gym bag",
  "Lampe frontale rechargeable": "headlamp",
  "Trottinette électrique": "electric scooter",
  "Friteuse sans huile 5 L": "air fryer",
  "Machine à café à capsules": "coffee capsule machine",
  "Blender chauffant": "blender",
  "Coffret épices du monde": "spice jars",
  "Kit à cocktails 12 pièces": "cocktail shaker set",
  "Machine à pop-corn rétro": "popcorn machine",
  "Couteau de chef japonais": "japanese chef knife",
  "Gaufrier double": "waffle maker",
  "Mug chauffant connecté": "coffee mug",
  "Coffret thés de Noël": "tea box",
  "Fontaine à chocolat": "chocolate fountain",
  "Planche à découper personnalisée": "wooden cutting board",
  "Plaid polaire XXL": "fleece blanket",
  "Couverture chauffante": "blanket sofa",
  "Aspirateur robot": "robot vacuum",
  "Parure de lit en lin": "linen bedding",
  "Peignoir moelleux": "bathrobe hanging",
  "Coussin chauffant relaxant": "cushion pillow",
  "Coffret outils multifonction": "tool kit",
  "Arbre à chat compact": "cat tree",
  "Jouet interactif pour chien": "dog toy",
  "Coussin apaisant pour animaux": "pet bed",
  "Médaille personnalisée pour chien": "dog tag collar",
  "Fontaine à eau pour chat": "cat drinking water",
  "Kit peinture par numéros": "paint by numbers",
  "Puzzle 1000 pièces paysage": "jigsaw puzzle",
  "Jeu de société d'ambiance": "board game",
  "Escape game en boîte": "puzzle box game",
  "Kit de broderie débutant": "embroidery hoop",
  "Coffret Lego-compatible architecture": "lego building",
  "Télescope débutant": "telescope",
  "Kit de culture de champignons": "mushroom grow kit",
  "Ukulélé soprano": "ukulele",
  "Carnet de voyage à remplir": "travel journal notebook",
  "Livre « 100 dates à faire en couple »": "book couple",
  "Peluche géante": "teddy bear",
  "Robot éducatif à coder": "educational robot kids",
  "Kit slime & paillettes": "slime glitter",
  "Calendrier de l'Avent gourmand": "advent calendar",
  "Mini-réfrigérateur de bureau": "mini fridge",
  "Porte-clés localisateur Bluetooth": "keychain keys",
  "Lampe à lave": "lava lamp",
  "Distributeur de bonbons rétro": "gumball machine",
  "Réveil qui s'enfuit": "alarm clock",
  "Boule à neige personnalisée": "snow globe",
  "Hand spinner lumineux": "fidget spinner",
  "Ventilateur USB de bureau": "usb fan",
  "Stylo 3D": "3d pen",
  "Mini aspirateur de bureau": "mini vacuum cleaner",
  "Gobelet qui change de couleur": "plastic cup straw",
  "Portefeuille anti-RFID": "leather wallet",
  "Sac à main bandoulière": "handbag",
  "Lunettes de soleil polarisées": "sunglasses product",
  "Trousse de toilette en cuir": "toiletry bag",
  "Porte-cartes gravé": "card holder leather",
  "Parapluie inversé": "umbrella",
  "Coque de téléphone personnalisée": "phone case",
  "Gants tactiles hiver": "winter gloves",
  "Étiquettes bagage cuir (lot de 2)": "luggage tag",
};

const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let done = 0;
for (const [title, q] of Object.entries(QUERIES)) {
  if (existing[title]) continue;
  const url =
    "https://api.openverse.org/v1/images/?" +
    new URLSearchParams({ q, page_size: "10", license_type: "commercial", mature: "false", source: "flickr,wikimedia" });
  try {
    const res = await fetch(url, { headers: { "User-Agent": "GiftHunter-demo-images/1.0" } });
    if (res.status === 429) {
      console.log("Limite de requêtes atteinte, relancez le script plus tard.");
      break;
    }
    const json = await res.json();
    // On évite les très petites images et les formats exotiques.
    const pick = (json.results ?? []).find(
      (r) => /\.(jpe?g|png|webp)$/i.test(r.url) && (!r.width || r.width >= 400),
    );
    if (pick) {
      existing[title] = {
        url: pick.url,
        creator: pick.creator ?? null,
        license: `${pick.license.toUpperCase()} ${pick.license_version ?? ""}`.trim(),
        source: pick.source,
        page: pick.foreign_landing_url ?? null,
      };
      done++;
      console.log(`✓ ${title}`);
    } else console.log(`– aucune image : ${title} (${q})`);
  } catch (e) {
    console.log(`✗ ${title} : ${e.message}`);
  }
  await sleep(1200);
}

fs.writeFileSync(OUT, JSON.stringify(existing, null, 2) + "\n");
console.log(`${done} nouvelles images, ${Object.keys(existing).length}/${Object.keys(QUERIES).length} au total → ${OUT}`);
