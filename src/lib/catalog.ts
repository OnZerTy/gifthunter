import type { Category, Store } from "./types";

/**
 * Boutiques partenaires. Les informations d'affiliation sont des pistes à confirmer
 * lors de l'inscription : chaque programme fixe ses propres conditions.
 * Pour ajouter une boutique : ajoutez une entrée ici (ou depuis l'admin) et associez-lui un connecteur.
 */
export const DEFAULT_STORES: Omit<Store, "enabled" | "affiliateParam">[] = [
  { id: "amazon", name: "Amazon", domain: "amazon.fr", color: "#ff9900", connector: "demo", affiliateNetwork: "Amazon Partenaires + Product Advertising API", defaultShipping: 0, freeShippingFrom: 35, deliveryDays: 2, notes: "L'accès à l'API exige un compte Partenaires validé (ventes qualifiées)." },
  { id: "shein", name: "Shein", domain: "fr.shein.com", color: "#222222", connector: "demo", affiliateNetwork: "Programme d'affiliation Shein", defaultShipping: 3.99, freeShippingFrom: 29, deliveryDays: 8, notes: "" },
  { id: "temu", name: "Temu", domain: "temu.com", color: "#fb7701", connector: "demo", affiliateNetwork: "Temu Affiliate Program", defaultShipping: 0, freeShippingFrom: null, deliveryDays: 9, notes: "" },
  { id: "aliexpress", name: "AliExpress", domain: "fr.aliexpress.com", color: "#e62e04", connector: "demo", affiliateNetwork: "AliExpress Portals (Affiliate API)", defaultShipping: 1.99, freeShippingFrom: 10, deliveryDays: 10, notes: "" },
  { id: "cdiscount", name: "Cdiscount", domain: "cdiscount.com", color: "#0d1b56", connector: "demo", affiliateNetwork: "Réseau d'affiliation (à confirmer)", defaultShipping: 4.99, freeShippingFrom: 25, deliveryDays: 3, notes: "" },
  { id: "fnac", name: "Fnac", domain: "fnac.com", color: "#e1a925", connector: "demo", affiliateNetwork: "Awin (flux produits)", defaultShipping: 2.99, freeShippingFrom: 25, deliveryDays: 2, notes: "" },
  { id: "darty", name: "Darty", domain: "darty.com", color: "#d71920", connector: "demo", affiliateNetwork: "Awin (flux produits)", defaultShipping: 4.99, freeShippingFrom: 30, deliveryDays: 2, notes: "" },
  { id: "boulanger", name: "Boulanger", domain: "boulanger.com", color: "#e2001a", connector: "demo", affiliateNetwork: "Réseau d'affiliation (à confirmer)", defaultShipping: 4.99, freeShippingFrom: 20, deliveryDays: 2, notes: "" },
  { id: "veepee", name: "Veepee", domain: "veepee.fr", color: "#e5007d", connector: "demo", affiliateNetwork: "Programme partenaires Veepee", defaultShipping: 6.9, freeShippingFrom: null, deliveryDays: 10, notes: "Ventes privées : offres limitées dans le temps." },
  { id: "zalando", name: "Zalando", domain: "zalando.fr", color: "#ff6900", connector: "demo", affiliateNetwork: "Réseau d'affiliation (à confirmer)", defaultShipping: 0, freeShippingFrom: 29.9, deliveryDays: 3, notes: "" },
  { id: "etsy", name: "Etsy", domain: "etsy.com/fr", color: "#f1641e", connector: "demo", affiliateNetwork: "Programme d'affiliation Etsy + Open API v3", defaultShipping: 4.5, freeShippingFrom: null, deliveryDays: 6, notes: "Idéal pour les cadeaux personnalisés." },
  { id: "laredoute", name: "La Redoute", domain: "laredoute.fr", color: "#1d1d1b", connector: "demo", affiliateNetwork: "Réseau d'affiliation (à confirmer)", defaultShipping: 4.95, freeShippingFrom: 50, deliveryDays: 4, notes: "" },
  { id: "carrefour", name: "Carrefour", domain: "carrefour.fr", color: "#1e5bc6", connector: "demo", affiliateNetwork: "Réseau d'affiliation (à confirmer)", defaultShipping: 5.99, freeShippingFrom: 49, deliveryDays: 3, notes: "" },
  { id: "rakuten", name: "Rakuten", domain: "fr.shopping.rakuten.com", color: "#bf0000", connector: "demo", affiliateNetwork: "Rakuten Advertising", defaultShipping: 3.5, freeShippingFrom: null, deliveryDays: 4, notes: "" },
  { id: "ebay", name: "eBay", domain: "ebay.fr", color: "#0064d2", connector: "demo", affiliateNetwork: "eBay Partner Network + Browse API", defaultShipping: 3.9, freeShippingFrom: null, deliveryDays: 5, notes: "Connecteur API réel inclus (variables EBAY_*)." },
  { id: "coolblue", name: "Coolblue", domain: "coolblue.be", color: "#0090e3", connector: "demo", affiliateNetwork: "Programme partenaires Coolblue", defaultShipping: 0, freeShippingFrom: null, deliveryDays: 1, notes: "Vérifier la livraison vers la France." },
  { id: "mediamarkt", name: "MediaMarkt", domain: "mediamarkt.be", color: "#df0000", connector: "demo", affiliateNetwork: "Programme partenaires MediaMarkt", defaultShipping: 4.99, freeShippingFrom: 59, deliveryDays: 3, notes: "Vérifier la disponibilité pour la France." },
];

const c = (id: string, name: string, kind: Category["kind"], emoji: string, sort: number): Omit<Category, "enabled"> => ({ id, name, kind, emoji, sort });

export const DEFAULT_CATEGORIES: Omit<Category, "enabled">[] = [
  c("homme", "Cadeaux pour homme", "audience", "👔", 1),
  c("femme", "Cadeaux pour femme", "audience", "👗", 2),
  c("enfants", "Cadeaux pour enfants", "audience", "🧸", 3),
  c("ados", "Cadeaux pour adolescents", "audience", "🎧", 4),
  c("couples", "Cadeaux pour couples", "audience", "💑", 5),
  c("parents", "Cadeaux pour parents", "audience", "👨‍👩‍👧", 6),
  c("amis", "Cadeaux pour amis", "audience", "🤝", 7),
  c("collegues", "Cadeaux pour collègues", "audience", "💼", 8),
  c("originaux", "Cadeaux originaux", "style", "✨", 10),
  c("personnalises", "Cadeaux personnalisés", "style", "✍️", 11),
  c("insolites", "Cadeaux insolites", "style", "🦄", 12),
  c("romantiques", "Cadeaux romantiques", "style", "💝", 13),
  c("noel", "Cadeaux de Noël", "occasion", "🎄", 20),
  c("anniversaire", "Cadeaux d'anniversaire", "occasion", "🎂", 21),
  c("saint-valentin", "Cadeaux de Saint-Valentin", "occasion", "💘", 22),
  c("toutes-occasions", "Cadeaux pour toutes les occasions", "occasion", "🎁", 23),
  c("high-tech", "High-tech", "sub", "📱", 30),
  c("gaming", "Gaming", "sub", "🎮", 31),
  c("decoration", "Décoration", "sub", "🪴", 32),
  c("beaute", "Beauté", "sub", "💄", 33),
  c("mode", "Mode", "sub", "👟", 34),
  c("bijoux", "Bijoux", "sub", "💍", 35),
  c("sport", "Sport", "sub", "🏃", 36),
  c("cuisine", "Cuisine", "sub", "🍳", 37),
  c("maison", "Maison", "sub", "🏠", 38),
  c("animaux", "Animaux", "sub", "🐾", 39),
  c("loisirs", "Loisirs", "sub", "🎨", 40),
  c("gadgets", "Gadgets", "sub", "🧲", 41),
  c("accessoires", "Accessoires", "sub", "👜", 42),
];
