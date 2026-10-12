import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export async function requireUserId(): Promise<
  { ok: true; userId: string } | { ok: false; error: "Não autenticado." }
> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Não autenticado." };
  return { ok: true, userId: session.user.id };
}
