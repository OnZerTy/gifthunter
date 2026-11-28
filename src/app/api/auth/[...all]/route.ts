import { toNextJsHandler } from "better-auth/next-js";
import { auth, ensureAuthSchema } from "@/lib/auth";

export const dynamic = "force-dynamic";

const handlers = toNextJsHandler(auth);
const withSchema = (h: (req: Request) => Promise<Response>) => async (req: Request) => {
  await ensureAuthSchema();
  return h(req);
};

export const GET = withSchema(handlers.GET);
export const POST = withSchema(handlers.POST);
