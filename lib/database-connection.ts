import path from "node:path";

/** Supabase's database CA is separate from the OS/browser trust store. */
export function withSupabaseTls(connectionString: string): string {
  const url = new URL(connectionString);
  if (url.hostname.endsWith(".pooler.supabase.com") || /^db\.[a-z0-9]+\.supabase\.co$/i.test(url.hostname)) {
    url.searchParams.set("sslmode", "verify-full");
    if (!url.searchParams.has("sslrootcert")) {
      url.searchParams.set("sslrootcert", path.resolve("certificates/supabase-root-2021.crt"));
    }
  }
  return url.toString();
}
