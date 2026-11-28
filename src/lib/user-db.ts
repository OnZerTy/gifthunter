import "server-only";
import fs from "node:fs";
import path from "node:path";
import { createClient, type Client, type InArgs, type Transaction } from "@libsql/client";
import {
  CompiledQuery,
  SqliteAdapter,
  SqliteIntrospector,
  SqliteQueryCompiler,
  type DatabaseConnection,
  type Dialect,
  type Driver,
  type Kysely,
  type QueryResult,
} from "kysely";

/**
 * Base des COMPTES UTILISATEURS (séparée du catalogue).
 * - En local : fichier SQLite data/users.db.
 * - En production : Turso (libSQL hébergé, offre gratuite), via TURSO_DATABASE_URL + TURSO_AUTH_TOKEN.
 *   Indispensable sur l'offre gratuite de Render, dont le disque est effacé à chaque redémarrage.
 */

const g = globalThis as unknown as { __userDb?: Client; __userSchema?: Promise<void> };

export function getUserDb(): Client {
  if (g.__userDb) return g.__userDb;
  let url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    if (process.env.NODE_ENV === "production") {
      console.warn("[GiftHunter] TURSO_DATABASE_URL absent : les comptes sont stockés sur le disque local (effacé à chaque redémarrage sur l'offre gratuite de Render). Voir AUTH.md.");
    }
    const file = path.join(process.cwd(), "data", "users.db");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    url = "file:" + file.replace(/\\/g, "/");
  }
  g.__userDb = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
  return g.__userDb;
}

// ---------- Dialecte Kysely pour libSQL (utilisé par Better Auth) ----------
class LibsqlConnection implements DatabaseConnection {
  tx: Transaction | null = null;
  constructor(private client: Client) {}

  async executeQuery<R>(q: CompiledQuery): Promise<QueryResult<R>> {
    const target = this.tx ?? this.client;
    const rs = await target.execute({ sql: q.sql, args: q.parameters as InArgs });
    const isSelect = rs.columns.length > 0;
    return {
      rows: rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]]))) as R[],
      numAffectedRows: isSelect ? undefined : BigInt(rs.rowsAffected),
      insertId: rs.lastInsertRowid ?? undefined,
    };
  }

  async *streamQuery<R>(q: CompiledQuery): AsyncIterableIterator<QueryResult<R>> {
    yield await this.executeQuery<R>(q);
  }
}

class LibsqlDriver implements Driver {
  // Les transactions sont exécutées l'une après l'autre (faible trafic, évite les verrous SQLite).
  private queue: Promise<void> = Promise.resolve();
  private release = new WeakMap<LibsqlConnection, () => void>();
  constructor(private client: Client) {}

  async init() {}
  async acquireConnection() {
    return new LibsqlConnection(this.client);
  }
  async beginTransaction(conn: LibsqlConnection) {
    let done!: () => void;
    const prev = this.queue;
    this.queue = new Promise<void>((r) => (done = r));
    await prev;
    this.release.set(conn, done);
    conn.tx = await this.client.transaction("write");
  }
  async commitTransaction(conn: LibsqlConnection) {
    try {
      await conn.tx?.commit();
    } finally {
      this.finish(conn);
    }
  }
  async rollbackTransaction(conn: LibsqlConnection) {
    try {
      await conn.tx?.rollback();
    } finally {
      this.finish(conn);
    }
  }
  private finish(conn: LibsqlConnection) {
    conn.tx?.close();
    conn.tx = null;
    this.release.get(conn)?.();
    this.release.delete(conn);
  }
  async releaseConnection() {}
  async destroy() {}
}

export class LibsqlDialect implements Dialect {
  constructor(private client: Client) {}
  createAdapter() {
    return new SqliteAdapter();
  }
  createDriver() {
    return new LibsqlDriver(this.client);
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createIntrospector(db: Kysely<any>) {
    return new SqliteIntrospector(db);
  }
  createQueryCompiler() {
    return new SqliteQueryCompiler();
  }
}

// ---------- Tables des données personnelles ----------
const DATA_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS user_lists (
     user_id TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, emoji TEXT NOT NULL, created_at TEXT NOT NULL, position INTEGER NOT NULL,
     PRIMARY KEY (user_id, id))`,
  `CREATE TABLE IF NOT EXISTS list_items (
     user_id TEXT NOT NULL, list_id TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, added_at TEXT NOT NULL, position INTEGER NOT NULL,
     PRIMARY KEY (user_id, list_id, id))`,
  `CREATE TABLE IF NOT EXISTS favorites (
     user_id TEXT NOT NULL, product_id TEXT NOT NULL, added_at TEXT NOT NULL, price_at_add REAL NOT NULL,
     PRIMARY KEY (user_id, product_id))`,
  `CREATE TABLE IF NOT EXISTS history (
     user_id TEXT NOT NULL, product_id TEXT NOT NULL, viewed_at TEXT NOT NULL,
     PRIMARY KEY (user_id, product_id))`,
  `CREATE TABLE IF NOT EXISTS alerts (
     user_id TEXT NOT NULL, product_id TEXT NOT NULL, data TEXT NOT NULL,
     PRIMARY KEY (user_id, product_id))`,
];

export function ensureDataSchema(): Promise<void> {
  g.__userSchema ??= getUserDb()
    .batch(DATA_SCHEMA, "write")
    .then(() => undefined)
    .catch((e) => {
      g.__userSchema = undefined;
      throw e;
    });
  return g.__userSchema;
}
