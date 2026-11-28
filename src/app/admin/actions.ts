"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, seedDemo } from "@/lib/db";
import { checkPassword, createSession, destroySession, requireAdmin } from "@/lib/admin-auth";
import { recomputeAll, runSync } from "@/lib/sync";
import { slugify, normalize } from "@/lib/format";
import { todayISO } from "@/lib/pricing";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const numOrNull = (f: FormData, k: string) => {
  const v = str(f, k);
  if (v === "") return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

export async function login(_: unknown, form: FormData) {
  if (!checkPassword(str(form, "password"))) return { error: "Mot de passe incorrect." };
  await createSession();
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

// ——— Boutiques ———
export async function saveStore(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  getDb()
    .prepare(
      "UPDATE stores SET name=?, domain=?, color=?, connector=?, affiliate_network=?, affiliate_param=?, default_shipping=?, free_shipping_from=?, delivery_days=? WHERE id=?",
    )
    .run(str(form, "name"), str(form, "domain"), str(form, "color") || "#7c3aed", str(form, "connector") || "demo", str(form, "affiliate_network"), str(form, "affiliate_param"), numOrNull(form, "default_shipping") ?? 0, numOrNull(form, "free_shipping_from"), numOrNull(form, "delivery_days") ?? 3, id);
  revalidatePath("/", "layout");
}

export async function addStore(form: FormData) {
  await requireAdmin();
  const name = str(form, "name");
  if (!name) return;
  const id = slugify(name);
  getDb()
    .prepare("INSERT OR IGNORE INTO stores (id,name,domain,color,enabled,connector,affiliate_network,affiliate_param,default_shipping,delivery_days) VALUES (?,?,?,?,1,?,?,?,?,?)")
    .run(id, name, str(form, "domain"), str(form, "color") || "#7c3aed", str(form, "connector") || "feed", str(form, "affiliate_network"), "", numOrNull(form, "default_shipping") ?? 0, numOrNull(form, "delivery_days") ?? 3);
  revalidatePath("/admin/boutiques");
}

export async function toggleStore(id: string) {
  await requireAdmin();
  const db = getDb();
  db.prepare("UPDATE stores SET enabled = 1 - enabled WHERE id = ?").run(id);
  recomputeAll(db);
  revalidatePath("/", "layout");
}

export async function deleteStore(id: string) {
  await requireAdmin();
  const db = getDb();
  db.prepare("DELETE FROM price_history WHERE offer_id IN (SELECT id FROM offers WHERE store_id = ?)").run(id);
  db.prepare("DELETE FROM offers WHERE store_id = ?").run(id);
  db.prepare("DELETE FROM stores WHERE id = ?").run(id);
  recomputeAll(db);
  revalidatePath("/", "layout");
}

// ——— Catégories ———
export async function addCategory(form: FormData) {
  await requireAdmin();
  const name = str(form, "name");
  if (!name) return;
  getDb().prepare("INSERT OR IGNORE INTO categories (id,name,kind,emoji,sort,enabled) VALUES (?,?,?,?,?,1)").run(slugify(name), name, str(form, "kind") || "sub", str(form, "emoji") || "🎁", numOrNull(form, "sort") ?? 100);
  revalidatePath("/", "layout");
}

export async function toggleCategory(id: string) {
  await requireAdmin();
  getDb().prepare("UPDATE categories SET enabled = 1 - enabled WHERE id = ?").run(id);
  revalidatePath("/", "layout");
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  getDb().prepare("DELETE FROM categories WHERE id = ?").run(id);
  revalidatePath("/", "layout");
}

// ——— Produits ———
export async function toggleProductFlag(id: string, flag: "featured" | "popular" | "hidden") {
  await requireAdmin();
  const db = getDb();
  db.prepare(`UPDATE products SET ${flag} = 1 - ${flag} WHERE id = ?`).run(id);
  if (flag === "popular") recomputeAll(db, [id]);
  revalidatePath("/", "layout");
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  const db = getDb();
  db.prepare("DELETE FROM price_history WHERE offer_id IN (SELECT id FROM offers WHERE product_id = ?)").run(id);
  db.prepare("DELETE FROM offers WHERE product_id = ?").run(id);
  db.prepare("DELETE FROM products WHERE id = ?").run(id);
  revalidatePath("/", "layout");
}

export async function updateProduct(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  const title = str(form, "title");
  const sub = str(form, "sub");
  const tags = str(form, "tags").split(",").map((t) => t.trim()).filter(Boolean);
  getDb()
    .prepare("UPDATE products SET title=?, sub=?, tags=?, search_text=? WHERE id=?")
    .run(title, sub, "|" + tags.join("|") + "|", normalize([title, sub, ...tags].join(" ")), id);
  revalidatePath("/", "layout");
}

// ——— Vérification des promos ———
export async function setPromoStatus(offerId: string, status: "auto" | "verified" | "rejected") {
  await requireAdmin();
  const db = getDb();
  db.prepare("UPDATE offers SET promo_status = ? WHERE id = ?").run(status, offerId);
  const row = db.prepare("SELECT product_id FROM offers WHERE id = ?").get(offerId) as { product_id: string } | undefined;
  if (row) recomputeAll(db, [row.product_id]);
  revalidatePath("/", "layout");
}

// ——— Codes promo ———
export async function addPromoCode(form: FormData) {
  await requireAdmin();
  const code = str(form, "code");
  if (!code) return;
  getDb()
    .prepare("INSERT INTO promo_codes (id,store_id,code,description,discount_label,expires_at,verified_at,is_demo) VALUES (?,?,?,?,?,?,?,0)")
    .run(`c${Date.now().toString(36)}`, str(form, "store_id"), code, str(form, "description"), str(form, "discount_label"), str(form, "expires_at") || null, form.get("verified") ? todayISO() : null);
  revalidatePath("/codes-promo");
  revalidatePath("/admin/codes");
}

export async function verifyPromoCode(id: string) {
  await requireAdmin();
  getDb().prepare("UPDATE promo_codes SET verified_at = ? WHERE id = ?").run(todayISO(), id);
  revalidatePath("/codes-promo");
  revalidatePath("/admin/codes");
}

export async function deletePromoCode(id: string) {
  await requireAdmin();
  getDb().prepare("DELETE FROM promo_codes WHERE id = ?").run(id);
  revalidatePath("/codes-promo");
  revalidatePath("/admin/codes");
}

// ——— Synchronisation ———
export async function syncNow() {
  await requireAdmin();
  await runSync(getDb());
  revalidatePath("/", "layout");
}

export async function purgeDemo() {
  await requireAdmin();
  const db = getDb();
  db.exec("DELETE FROM price_history WHERE offer_id IN (SELECT id FROM offers WHERE is_demo = 1)");
  db.exec("DELETE FROM offers WHERE is_demo = 1");
  db.exec("DELETE FROM products WHERE is_demo = 1");
  db.exec("DELETE FROM promo_codes WHERE is_demo = 1");
  revalidatePath("/", "layout");
}

export async function reseedDemo() {
  await requireAdmin();
  seedDemo(getDb());
  revalidatePath("/", "layout");
}
