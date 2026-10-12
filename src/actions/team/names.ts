import { prisma } from "@/lib/prisma";

export async function teamNameTaken(userId: string, name: string, exceptId?: string): Promise<boolean> {
  const found = await prisma.team.findFirst({
    where: {
      userId,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { NOT: { id: exceptId } } : {}),
    },
    select: { id: true },
  });
  return found !== null;
}
