import type { Interpretation } from "./types";
import { normalize } from "./format";

/**
 * Compréhension des requêtes en langage naturel, ex. :
 * « Je cherche un cadeau pour ma copine avec un budget de 30 € »
 *  → audience femme, style romantique, budget max 30 €.
 */

const AUDIENCE: [RegExp, string, string?][] = [
  [/\b(copine|petite amie|cherie|femme|epouse|compagne|maman|mere|soeur|tante|grand-mere|mamie|fille de|meuf)\b/, "femme"],
  [/\b(copain|petit ami|cheri|mari|homme|epoux|compagnon|papa|pere|frere|oncle|grand-pere|papi|mec)\b/, "homme"],
  [/\b(enfant|enfants|fils|fille|bebe|neveu|niece|garcon|petit-fils|petite-fille|\d+ ans)\b/, "enfants"],
  [/\b(ado|ados|adolescent|adolescente|adolescents)\b/, "ados"],
  [/\b(couple|couples|amoureux|nous deux)\b/, "couples"],
  [/\b(parents|beaux-parents|grands-parents)\b/, "parents"],
  [/\b(ami|amie|amis|pote|potes|copains|copines|bff)\b/, "amis"],
  [/\b(collegue|collegues|boss|patron|patronne|chef|secret santa)\b/, "collegues"],
];
const ROMANTIC = /\b(copine|copain|cherie|cheri|petite amie|petit ami|amoureux|amoureuse|compagne|compagnon|romantique)\b/;

const OCCASION: [RegExp, string][] = [
  [/\b(noel|fetes|calendrier de l'avent)\b/, "noel"],
  [/\b(anniversaire|anniv)\b/, "anniversaire"],
  [/\b(saint[- ]valentin|valentin)\b/, "saint-valentin"],
];

const STYLE: [RegExp, string][] = [
  [/\b(original|originale|originaux|unique|creatif)\b/, "originaux"],
  [/\b(personnalise|personnalisee|personnalises|grave|gravee|prenom)\b/, "personnalises"],
  [/\b(insolite|insolites|drole|rigolo|fun|geek|decale)\b/, "insolites"],
  [/\b(romantique|romantiques|amour)\b/, "romantiques"],
];

export const SUB_KEYWORDS: [RegExp, string][] = [
  [/\b(gaming|gamer|jeux? video|console|manette|joueur|joueuse)\b/, "gaming"],
  [/\b(high-tech|tech|techno|telephone|smartphone|casque|ecouteurs?|enceinte|montre connectee|tablette|photo|musique|audio|bluetooth)\b/, "high-tech"],
  [/\b(deco|decoration|lampe|bougie|cadre|affiche|plante)\b/, "decoration"],
  [/\b(beaute|maquillage|soin|soins|parfum|cosmetique|cheveux|barbe)\b/, "beaute"],
  [/\b(mode|vetement|vetements|pull|pyjama|baskets|chaussures|sweat|echarpe)\b/, "mode"],
  [/\b(bijou|bijoux|collier|bracelet|bague|boucles)\b/, "bijoux"],
  [/\b(sport|sportif|sportive|yoga|fitness|musculation|running|course|randonnee)\b/, "sport"],
  [/\b(cuisine|cuisiner|cuisinier|cuisiniere|gourmand|gourmande|cafe|the|cocktail|chef|patisserie)\b/, "cuisine"],
  [/\b(maison|plaid|cocooning|bricolage|outils)\b/, "maison"],
  [/\b(animal|animaux|chien|chat|chiot|chaton)\b/, "animaux"],
  [/\b(loisirs?|jeu de societe|puzzle|peinture|lecture|livre|creatif|dessin|lego|astronomie|musique)\b/, "loisirs"],
  [/\b(gadget|gadgets|insolite)\b/, "gadgets"],
  [/\b(accessoire|accessoires|sac|portefeuille|lunettes|parapluie)\b/, "accessoires"],
];

export function guessSub(text: string): string {
  const t = normalize(text);
  for (const [re, sub] of SUB_KEYWORDS) if (re.test(t)) return sub;
  return "gadgets";
}

const STOP = new Set(
  "je cherche cherche un une des de du le la les l d pour ma mon mes sa son ses avec budget max maximum moins plus entre et euros euro eur cadeau cadeaux idee idees qui aime aimant a au aux en sur dans offrir trouver veux voudrais quelque chose bon prix pas cher chere environ vers ou par".split(" "),
);

export function interpretQuery(raw: string): Interpretation {
  const t = normalize(raw).replace(/€/g, " euros ");
  const res: Interpretation = { keywords: [], chips: [] };
  let rest = t;

  const between = t.match(/entre\s+(\d+(?:[.,]\d+)?)\s*(?:euros?|eur)?\s+et\s+(\d+(?:[.,]\d+)?)/);
  const under = t.match(/(?:moins de|max(?:imum)?|budget(?: de| max(?:imum)?)?|jusqu'?a|<|pas plus de|inferieur a)\s*:?\s*(\d+(?:[.,]\d+)?)/);
  const plain = t.match(/(\d+(?:[.,]\d+)?)\s*(?:euros?|eur)\b/);
  const over = t.match(/(?:plus de|minimum|au moins|>)\s*(\d+(?:[.,]\d+)?)\s*(?:euros?|eur)?/);
  const n = (s: string) => parseFloat(s.replace(",", "."));
  if (between) {
    res.min = n(between[1]);
    res.max = n(between[2]);
    rest = rest.replace(between[0], " ");
  } else {
    if (under) {
      res.max = n(under[1]);
      rest = rest.replace(under[0], " ");
    } else if (plain && !over) {
      res.max = n(plain[1]);
    }
    if (over) {
      res.min = n(over[1]);
      rest = rest.replace(over[0], " ");
    }
  }
  rest = rest.replace(/\d+(?:[.,]\d+)?\s*(?:euros?|eur)\b/g, " ");

  for (const [re, a] of AUDIENCE) {
    const m = rest.match(re);
    if (m) {
      res.audience = a;
      rest = rest.replace(m[0], " ");
      break;
    }
  }
  if (ROMANTIC.test(t)) res.style = "romantiques";
  for (const [re, o] of OCCASION) {
    const m = rest.match(re);
    if (m) {
      res.occasion = o;
      rest = rest.replace(m[0], " ");
      break;
    }
  }
  if (!res.style)
    for (const [re, s] of STYLE) {
      const m = rest.match(re);
      if (m) {
        res.style = s;
        rest = rest.replace(m[0], " ");
        break;
      }
    }
  for (const [re, s] of SUB_KEYWORDS) {
    const m = rest.match(re);
    if (m) {
      // On garde le mot-clé précis (ex. « casque ») pour la recherche texte, sauf termes génériques.
      res.sub = s;
      if (/^(gaming|gamer|tech|high-tech|techno|deco|decoration|beaute|mode|sport|sportif|sportive|cuisine|cuisiner|maison|animal|animaux|loisirs?|gadgets?|accessoires?|bijoux?)$/.test(m[1] ?? m[0])) rest = rest.replace(m[0], " ");
      else res.sub = undefined;
      break;
    }
  }

  res.keywords = rest
    .split(/[^a-z0-9-]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

  return res;
}
