import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { cache } from "react";
import { getPrisma } from "@/lib/prisma";

export const requireUserId = cache(async () => {
  const { userId, redirectToSignIn } = await auth();
  return userId ?? redirectToSignIn();
});

export async function ensureUser() {
  const id = await requireUserId();
  const prisma = getPrisma();
  const existingUser = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  });
  if (existingUser) return existingUser.id;

  const profile = await currentUser();
  if (profile?.id !== id)
    throw new Error("Could not load the signed-in Clerk profile.");

  // Concurrent first visits can both miss the initial lookup.
  await prisma.user.createMany({
    data: {
      id,
      email: profile.primaryEmailAddress?.emailAddress,
      name: profile.fullName,
      imageUrl: profile.imageUrl,
    },
    skipDuplicates: true,
  });

  const user = await prisma.user.findUniqueOrThrow({
    where: { id },
    select: { id: true },
  });
  return user.id;
}
