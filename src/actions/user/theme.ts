"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/actions/team/session";
import { THEME_COOKIE, THEME_COOKIE_OPTIONS } from "@/lib/theme";

export async function saveUserTheme(
  theme: "light" | "dark",
): Promise<{ ok: true; theme: "light" | "dark" } | { ok: false; error: string }> {
  if (theme !== "light" && theme !== "dark") {
    return { ok: false, error: "Tema inválido." };
  }

  const session = await requireUserId();
  if (!session.ok) {
    return session;
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: { theme },
  });

  const jar = await cookies();
  jar.set(THEME_COOKIE, theme, THEME_COOKIE_OPTIONS);

  return { ok: true, theme };
}

export async function getUserTheme(): Promise<"light" | "dark" | null> {
  const session = await requireUserId();
  if (!session.ok) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { theme: true },
  });

  return (user?.theme as "light" | "dark") ?? null;
}
