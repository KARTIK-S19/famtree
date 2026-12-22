import type { ReactNode } from "react";
import { ensureUser, requireUserId } from "@/lib/auth";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await requireUserId();

  // Keep the authenticated shell available while the database is being set up.
  if (process.env.DATABASE_URL) await ensureUser();

  return children;
}
