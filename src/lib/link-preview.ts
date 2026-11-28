import "server-only";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";
import type { LookupFunction } from "node:net";
import { findProductIdByGtin, getProduct, getStores } from "./repo";
import type { LinkPreview } from "./types";

/**
 * Aperçu d'une annonce à partir de son lien : titre, photo, prix, disponibilité, boutique…
 * La page est téléchargée une fois côté serveur, puis lue dans cet ordre :
 *   1. données structurées JSON-LD schema.org (Product / Offer) ;
 *   2. balises Open Graph et product:price:* ;
 *   3. <title> et meta description.
 * Aucun prix n'est jamais deviné : s'il n'est pas dans la page, price = null.
 *
 * Sécurité (anti-SSRF) : http/https uniquement, ports 80/443, et chaque connexion passe par une
 * résolution DNS qui refuse les adresses privées, locales, loopback, link-local… y compris après
 * une redirection (la vérification se fait au moment de la connexion, ce qui bloque aussi le
 * « DNS rebinding »).
 */

const TIMEOUT_MS = 8_000;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const CACHE_TTL_MS = 60 * 60_000;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export class LinkPreviewError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

// ---------- Filtrage des adresses IP ----------
const blocked = new net.BlockList();
for (const [addr, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(addr, prefix, "ipv4");
for (const [addr, prefix] of [
  ["::", 128], ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["2001:db8::", 32], ["64:ff9b::", 96],
] as const) blocked.addSubnet(addr, prefix, "ipv6");

export function isForbiddenIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return blocked.check(ip, "ipv4");
  if (family === 6) {
    const mapped = ip.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return blocked.check(mapped[1], "ipv4");
    return blocked.check(ip, "ipv6");
  }
  return true;
}

/** Résolution DNS qui refuse toute adresse non publique. Utilisée à chaque connexion. */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses as dns.LookupAddress[];
    const bad = list.find((a) => isForbiddenIp(a.address));
    if (!list.length || bad) {
      return callback(Object.assign(new Error("Adresse non autorisée"), { code: "EFORBIDDEN" }), "", 4);
    }
    if (options.all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

export function validateUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new LinkPreviewError("Ce lien n'est pas valide. Collez l'adresse complète, commençant par https://");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new LinkPreviewError("Seuls les liens http et https sont acceptés.");
  if (u.username || u.password) throw new LinkPreviewError("Lien non autorisé.");
  if (u.port && u.port !== "80" && u.port !== "443") throw new LinkPreviewError("Lien non autorisé (port inhabituel).");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && isForbiddenIp(host)) throw new LinkPreviewError("Adresse non autorisée.");
  if (/^(localhost|.*\.localhost|.*\.local|.*\.internal)$/i.test(host)) throw new LinkPreviewError("Adresse non autorisée.");
  u.hash = "";
  return u;
}

// ---------- Téléchargement ----------
interface Fetched {
  status: number;
  finalUrl: URL;
  html: string;
}

function requestOnce(u: URL): Promise<{ status: number; location?: string; body: Buffer; contentType: string }> {
  return new Promise((resolve, reject) => {
    const lib = u.protocol === "https:" ? https : http;
    const req = lib.request(
      u,
      {
        method: "GET",
        lookup: safeLookup,
        timeout: TIMEOUT_MS,
        headers: {
          "User-Agent": UA,
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.6",
          "Accept-Encoding": "gzip, deflate, br",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          return resolve({ status, location: res.headers.location, body: Buffer.alloc(0), contentType: "" });
        }
        const contentType = String(res.headers["content-type"] ?? "");
        if (contentType && !/html|xml/i.test(contentType)) {
          res.destroy();
          return reject(new LinkPreviewError("Ce lien ne mène pas à une page web (image, PDF…).", 422));
        }
        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        const stream =
          enc === "gzip" ? res.pipe(zlib.createGunzip()) : enc === "br" ? res.pipe(zlib.createBrotliDecompress()) : enc === "deflate" ? res.pipe(zlib.createInflate()) : res;
        const chunks: Buffer[] = [];
        let size = 0;
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve({ status, body: Buffer.concat(chunks), contentType });
        };
        stream.on("data", (c: Buffer) => {
          if (done) return;
          size += c.length;
          chunks.push(c);
          if (size >= MAX_BYTES) {
            // Page trop lourde : on garde les 2 premiers Mo, où se trouvent les métadonnées utiles.
            finish();
            res.destroy();
          }
        });
        stream.on("end", finish);
        stream.on("error", (e) => (done ? undefined : reject(e)));
      },
    );
    req.on("timeout", () => req.destroy(new LinkPreviewError("Le site met trop de temps à répondre.", 504)));
    req.on("error", reject);
    req.end();
  });
}

function decode(body: Buffer, contentType: string): string {
  let charset = contentType.match(/charset=["']?([\w-]+)/i)?.[1];
  if (!charset) charset = body.subarray(0, 4096).toString("latin1").match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  try {
    return new TextDecoder(charset ?? "utf-8").decode(body);
  } catch {
    return new TextDecoder("utf-8").decode(body);
  }
}

async function fetchPage(start: URL): Promise<Fetched> {
  let url = start;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    let res;
    try {
      res = await requestOnce(url);
    } catch (e) {
      if (e instanceof LinkPreviewError) throw e;
      const code = (e as { code?: string }).code;
      if (code === "EFORBIDDEN") throw new LinkPreviewError("Adresse non autorisée.");
      if (code === "ENOTFOUND") throw new LinkPreviewError("Ce site est introuvable. Vérifiez le lien.", 422);
      throw new LinkPreviewError("Impossible de joindre ce site pour le moment.", 502);
    }
    if (res.location) {
      if (i === MAX_REDIRECTS) throw new LinkPreviewError("Trop de redirections.", 502);
      url = validateUrl(new URL(res.location, url).toString());
      continue;
    }
    return { status: res.status, finalUrl: url, html: decode(res.body, res.contentType) };
  }
  throw new LinkPreviewError("Trop de redirections.", 502);
}

// ---------- Lecture du HTML ----------
function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&euro;/g, "€")
    .replace(/&amp;/g, "&");
}

const clean = (s: unknown, max = 400): string | null => {
  if (typeof s !== "string") return null;
  const t = decodeEntities(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
  return t ? (t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t) : null;
};

function metaTags(html: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attr = (name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
    const key = attr("property") ?? attr("name") ?? attr("itemprop");
    const val = attr("content");
    if (!key || !val) continue;
    const k = (key[1] ?? key[2] ?? key[3]).toLowerCase();
    if (!out.has(k)) out.set(k, decodeEntities(val[1] ?? val[2] ?? val[3]));
  }
  return out;
}

/** « 1 299,99 € », « 29.99 », 2999 → nombre ; null si illisible. */
export function parsePrice(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? v : null;
  if (typeof v !== "string") return null;
  let s = v.replace(/[^\d.,]/g, "");
  if (!s) return null;
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    s = lastComma > lastDot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (lastComma > -1) {
    s = /,\d{1,2}$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if ((s.match(/\./g) ?? []).length > 1 || /\.\d{3}$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

function availabilityOf(v: unknown): LinkPreview["availability"] {
  if (typeof v !== "string") return null;
  const t = v.toLowerCase();
  if (/outofstock|out of stock|soldout|discontinued|oos|rupture/.test(t)) return "out_of_stock";
  if (/preorder|presale|backorder/.test(t)) return "preorder";
  if (/instock|in stock|limitedavailability|onlineonly|instoreonly/.test(t)) return "in_stock";
  return null;
}

type Json = Record<string, unknown>;
const asArray = <T,>(v: T | T[] | undefined | null): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
const typeIs = (o: Json, ...types: string[]) => asArray(o["@type"] as string | string[]).some((t) => types.includes(String(t)));

function jsonLdProduct(html: string): Json | null {
  const nodes: Json[] = [];
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1].trim());
      const walk = (n: unknown) => {
        for (const x of asArray(n as Json | Json[])) {
          if (!x || typeof x !== "object") continue;
          nodes.push(x);
          if (x["@graph"]) walk(x["@graph"]);
        }
      };
      walk(data);
    } catch {
      /* bloc JSON-LD invalide : ignoré */
    }
  }
  const product = nodes.find((n) => typeIs(n, "Product", "IndividualProduct", "ProductModel"));
  if (product) return product;
  const group = nodes.find((n) => typeIs(n, "ProductGroup"));
  if (group) {
    const variant = asArray(group.hasVariant as Json | Json[])[0];
    return variant ? { ...group, ...variant, name: variant.name ?? group.name, image: variant.image ?? group.image } : group;
  }
  return null;
}

function imageOf(v: unknown): string | null {
  const first = asArray(v as unknown[])[0];
  if (typeof first === "string") return first;
  if (first && typeof first === "object") return ((first as Json).url ?? (first as Json).contentUrl ?? null) as string | null;
  return null;
}

function nameOf(v: unknown): string | null {
  const first = asArray(v as unknown[])[0];
  if (typeof first === "string") return first;
  if (first && typeof first === "object") return ((first as Json).name as string) ?? null;
  return null;
}

function absolute(src: string | null, base: URL): string | null {
  if (!src) return null;
  try {
    const u = new URL(decodeEntities(src), base);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function extract(html: string, finalUrl: URL): Omit<LinkPreview, "url" | "finalUrl" | "domain" | "store" | "fetchedAt" | "catalog" | "blocked" | "message"> {
  const meta = metaTags(html);
  const ld = jsonLdProduct(html);
  let source: LinkPreview["source"] = "html";

  let title: string | null = null;
  let image: string | null = null;
  let description: string | null = null;
  let brand: string | null = null;
  let gtin: string | null = null;
  let price: number | null = null;
  let currency: string | null = null;
  let availability: LinkPreview["availability"] = null;
  let seller: string | null = null;

  if (ld) {
    source = "json-ld";
    title = clean(ld.name, 200);
    image = imageOf(ld.image);
    description = clean(ld.description);
    brand = clean(nameOf(ld.brand), 80);
    const code = [ld.gtin13, ld.gtin, ld.gtin14, ld.gtin12, ld.gtin8, ld.ean].find((x) => x != null);
    gtin = code != null ? String(code).replace(/\D/g, "") || null : null;
    // Offre : Offer, AggregateOffer ou liste d'offres. On prend la moins chère disponible.
    const offers = asArray(ld.offers as Json | Json[]).flatMap((o) => (o && typeIs(o, "AggregateOffer") && o.offers ? asArray(o.offers as Json | Json[]) : [o]));
    const priced = offers
      .map((o) => {
        const spec = asArray(o?.priceSpecification as Json | Json[])[0];
        const p = parsePrice(o?.price ?? o?.lowPrice ?? spec?.price);
        return { o, p, cur: (o?.priceCurrency ?? spec?.priceCurrency) as string | undefined };
      })
      .filter((x) => x.p !== null);
    const best = priced.sort((a, b) => Number(availabilityOf(b.o.availability) === "in_stock") - Number(availabilityOf(a.o.availability) === "in_stock") || a.p! - b.p!)[0];
    if (best) {
      price = best.p;
      currency = best.cur ?? null;
      availability = availabilityOf(best.o.availability);
      seller = clean(nameOf(best.o.seller), 80);
    } else if (offers[0]) {
      availability = availabilityOf(offers[0].availability);
    }
  }

  const ogPrice = parsePrice(meta.get("product:price:amount") ?? meta.get("og:price:amount") ?? meta.get("price"));
  if (price === null && ogPrice !== null) {
    price = ogPrice;
    currency = meta.get("product:price:currency") ?? meta.get("og:price:currency") ?? meta.get("pricecurrency") ?? null;
    if (source === "html") source = "open-graph";
  }
  availability ??= availabilityOf(meta.get("product:availability") ?? meta.get("og:availability") ?? meta.get("availability"));
  if (!title && meta.get("og:title")) {
    title = clean(meta.get("og:title"), 200);
    if (source === "html") source = "open-graph";
  }
  image ??= meta.get("og:image:secure_url") ?? meta.get("og:image") ?? meta.get("twitter:image") ?? null;
  description ??= clean(meta.get("og:description") ?? meta.get("description") ?? meta.get("twitter:description"));
  brand ??= clean(meta.get("product:brand") ?? meta.get("og:brand"), 80);
  gtin ??= meta.get("product:ean")?.replace(/\D/g, "") || meta.get("gtin13")?.replace(/\D/g, "") || null;
  title ??= clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 200);

  // Amazon ne publie ni JSON-LD ni Open Graph produit : on lit le bloc de prix principal et la photo.
  if (/(^|\.)amazon\.[a-z.]+$/i.test(finalUrl.hostname)) {
    if (price === null) {
      const block = html.match(/id="(?:corePrice_feature_div|corePriceDisplay_desktop_feature_div|apex_desktop)"[\s\S]{0,4000}?class="a-offscreen">([^<]+)</);
      const p = parsePrice(block?.[1]);
      if (p !== null) {
        price = p;
        currency = /£/.test(block![1]) ? "GBP" : /\$/.test(block![1]) ? "USD" : "EUR";
      }
    }
    image ??= html.match(/data-old-hires="(https:[^"]+)"/)?.[1] ?? html.match(/"hiRes":"(https:[^"]+)"/)?.[1] ?? html.match(/id="landingImage"[^>]*\bsrc="(https:[^"]+)"/)?.[1] ?? null;
    if (!availability) {
      const av = clean(html.match(/id="availability"[\s\S]{0,600}?<span[^>]*>([\s\S]*?)<\/span>/)?.[1], 120)?.toLowerCase();
      if (av) availability = /en stock|in stock|disponible/.test(av) ? "in_stock" : /indisponible|unavailable|rupture/.test(av) ? "out_of_stock" : null;
    }
    brand ??= clean(html.match(/id="bylineInfo"[^>]*>([\s\S]*?)<\/a>/)?.[1]?.replace(/^(Visiter la boutique|Marque\s*:|Visit the|Brand:)\s*/i, "").replace(/\s*Store$/i, ""), 80);
    if (title) title = title.replace(/\s*:\s*Amazon\.[a-z.]+.*$/i, "");
  }

  return {
    title,
    image: absolute(image, finalUrl),
    description,
    brand,
    gtin: gtin && /^\d{8,14}$/.test(gtin) ? gtin : null,
    price,
    currency: price !== null ? (currency ?? "EUR").toUpperCase() : null,
    availability,
    seller,
    source,
  };
}

// ---------- Point d'entrée ----------
const cache = new Map<string, { at: number; data: LinkPreview }>();

function storeFor(host: string) {
  const h = host.replace(/^www\./, "").toLowerCase();
  return getStores(false).find((s) => {
    const d = s.domain.replace(/^www\./, "").toLowerCase();
    return h === d || h.endsWith("." + d);
  });
}

export async function getLinkPreview(raw: string, { refresh = false } = {}): Promise<LinkPreview> {
  const url = validateUrl(raw);
  const key = url.toString();
  const hit = cache.get(key);
  if (!refresh && hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  const page = await fetchPage(url);
  if (page.status === 404 || page.status === 410) throw new LinkPreviewError("Cette annonce n'existe plus (page introuvable sur le site de la boutique).", 404);
  const host = page.finalUrl.hostname;
  const store = storeFor(host) ?? storeFor(url.hostname);
  const data = extract(page.html, page.finalUrl);
  // Pages anti-robot (captcha, 403, 503…) : on ne garde que ce qui est fiable.
  const blockedPage =
    page.status >= 400 || /captcha|robot check|are you a robot|access denied|attention required|just a moment/i.test(data.title ?? "");

  const preview: LinkPreview = {
    url: key,
    finalUrl: page.finalUrl.toString(),
    domain: host.replace(/^www\./, ""),
    store: store ? { id: store.id, name: store.name } : null,
    fetchedAt: new Date().toISOString(),
    blocked: blockedPage,
    ...(blockedPage ? { title: null, image: null, description: null, brand: null, gtin: null, price: null, currency: null, availability: null, seller: null, source: "html" as const } : data),
    message: blockedPage
      ? `${store?.name ?? host.replace(/^www\./, "")} bloque la lecture automatique de ses pages (protection anti-robots). Ouvrez l'annonce pour voir le prix.`
      : data.price === null
        ? "Prix non disponible : la page ne l'indique pas de façon lisible. Ouvrez l'annonce pour le vérifier."
        : undefined,
    catalog: null,
  };

  if (preview.gtin) {
    const id = findProductIdByGtin(preview.gtin);
    const p = id ? getProduct(id) : null;
    if (p) preview.catalog = { id: p.id, title: p.title, bestPrice: p.bestPrice, bestStoreName: p.bestStoreName, offersCount: p.offersCount };
  }

  cache.set(key, { at: Date.now(), data: preview });
  if (cache.size > 300) cache.delete(cache.keys().next().value!);
  return preview;
}
