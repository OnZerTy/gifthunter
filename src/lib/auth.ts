import "server-only";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { getUserDb, LibsqlDialect } from "./user-db";
import { deleteUserData } from "./user-data";

/**
 * Comptes utilisateurs (Better Auth) : e-mail + mot de passe, et Google si les clés sont configurées.
 * Les mots de passe sont hachés par Better Auth (scrypt), les sessions sont des cookies httpOnly.
 */

export const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

function authSecret(): string {
  const s = process.env.BETTER_AUTH_SECRET;
  if (s) return s;
  // `next build` charge ce module sans les variables du serveur : valeur provisoire, jamais utilisée pour servir.
  if (process.env.NEXT_PHASE === "phase-production-build") return "build-time-placeholder-secret-not-used-at-runtime";
  if (process.env.NODE_ENV === "production") throw new Error("BETTER_AUTH_SECRET est obligatoire en production.");
  return "dev-only-secret-gifthunter-ne-pas-utiliser-en-production";
}

const options = {
  appName: "GiftHunter",
  // Sur Render, RENDER_EXTERNAL_URL (adresse publique exacte du service) est fournie automatiquement.
  baseURL: process.env.BETTER_AUTH_URL || process.env.RENDER_EXTERNAL_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  trustedOrigins: [process.env.RENDER_EXTERNAL_URL, process.env.NEXT_PUBLIC_SITE_URL, process.env.BETTER_AUTH_URL].filter((x): x is string => !!x),
  secret: authSecret(),
  database: { dialect: new LibsqlDialect(getUserDb()), type: "sqlite" },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  socialProviders: googleEnabled
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET!, prompt: "select_account" } }
    : {},
  account: {
    // Se connecter avec Google sur un compte créé par e-mail (même adresse, vérifiée par Google) relie les deux.
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 jours
    updateAge: 60 * 60 * 24,
  },
  user: {
    deleteUser: {
      enabled: true,
      // Suppression RGPD : on efface aussi listes, favoris, historique et alertes.
      beforeDelete: async (user) => {
        await deleteUserData(user.id);
      },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/delete-user": { window: 60, max: 3 },
    },
  },
  advanced: {
    // Derrière le proxy de Render (Cloudflare), l'adresse du visiteur arrive dans ces en-têtes :
    // indispensable pour limiter les tentatives par visiteur et non pour tout le monde à la fois.
    ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
  },
  plugins: [nextCookies()],
} satisfies BetterAuthOptions;

export const auth = betterAuth(options);

// Création / mise à jour des tables Better Auth (user, session, account, verification) au premier appel.
const g = globalThis as unknown as { __authSchema?: Promise<void> };
export function ensureAuthSchema(): Promise<void> {
  const p =
    g.__authSchema ??
    getMigrations(options)
      .then((m) => m.runMigrations())
      .catch((e: unknown) => {
        g.__authSchema = undefined;
        throw e;
      });
  g.__authSchema = p;
  return p;
}

/** Session de la requête en cours (composants serveur, routes API). */
export async function getSession() {
  await ensureAuthSchema();
  return auth.api.getSession({ headers: await headers() });
}
