import { pathToFileURL } from "node:url";

function supabaseConnection(value, name, port, errors) {
  if (!value) {
    errors.push(`${name} is required.`);
    return null;
  }

  try {
    const url = new URL(value);
    const pooler = url.hostname.endsWith(".pooler.supabase.com");
    const direct = /^db\.[a-z0-9]+\.supabase\.co$/i.test(url.hostname);
    const username = decodeURIComponent(url.username);
    if (
      !["postgres:", "postgresql:"].includes(url.protocol) ||
      (!pooler && !direct) ||
      !username ||
      !url.password ||
      !url.pathname.slice(1)
    ) {
      errors.push(
        `${name} must be a complete Supabase PostgreSQL connection URL.`,
      );
      return null;
    }
    if ((url.port || "5432") !== port) {
      errors.push(
        `${name} must use port ${port} (${port === "6543" ? "transaction pooler" : "direct or session pooler"}).`,
      );
    }
    if (
      !["require", "verify-ca", "verify-full"].includes(
        url.searchParams.get("sslmode"),
      )
    ) {
      errors.push(`${name} must use sslmode=require or stronger.`);
    }
    if (port === "6543" && url.searchParams.get("pgbouncer") !== "true") {
      errors.push(
        `${name} must include pgbouncer=true for Supabase transaction pooling.`,
      );
    }
    const project = pooler
      ? username.split(".").at(-1)
      : url.hostname.split(".")[1];
    if (!project || (pooler && !username.includes("."))) {
      errors.push(
        `${name} must include the Supabase project reference in the connection URL.`,
      );
      return null;
    }
    return { project, database: url.pathname };
  } catch {
    errors.push(`${name} is not a valid PostgreSQL connection URL.`);
    return null;
  }
}

/** Validate only explicitly provided environment variables. Never print their values. */
export function productionEnvProblems(env, { migration = false } = {}) {
  const errors = [];
  if (!migration) {
    const mode = env.ALLOW_CLERK_TEST_KEYS === "true" ? "test" : "live";
    if (
      !env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.match(
        new RegExp(`^pk_${mode}_\\S+$`),
      )
    ) {
      errors.push(
        `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY must be a Clerk ${mode} publishable key (pk_${mode}_).`,
      );
    }
    if (!env.CLERK_SECRET_KEY?.match(new RegExp(`^sk_${mode}_\\S+$`))) {
      errors.push(
        `CLERK_SECRET_KEY must be a Clerk ${mode} secret key (sk_${mode}_).`,
      );
    }
    for (const [name, path] of [
      ["NEXT_PUBLIC_CLERK_SIGN_IN_URL", "/sign-in"],
      ["NEXT_PUBLIC_CLERK_SIGN_UP_URL", "/sign-up"],
    ]) {
      if (env[name] && env[name] !== path)
        errors.push(`${name} must be ${path} for the existing auth routes.`);
    }
  }

  const runtime = supabaseConnection(
    env.DATABASE_URL,
    "DATABASE_URL",
    "6543",
    errors,
  );
  if (migration) {
    const direct = supabaseConnection(
      env.DIRECT_URL,
      "DIRECT_URL",
      "5432",
      errors,
    );
    if (
      runtime &&
      direct &&
      (runtime.project !== direct.project ||
        runtime.database !== direct.database)
    ) {
      errors.push(
        "DATABASE_URL and DIRECT_URL must target the same Supabase project and database.",
      );
    }
  }
  return errors;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const args = process.argv.slice(2);
  const migration = args.includes("--migration");
  if (
    args.includes("--if-production") &&
    process.env.VERCEL_ENV !== "production"
  ) {
    console.log(
      "Production environment check skipped for local and preview builds.",
    );
  } else {
    const problems = productionEnvProblems(process.env, { migration });
    if (problems.length) {
      console.error("Production configuration is incomplete:");
      for (const problem of problems) console.error(`- ${problem}`);
      process.exitCode = 1;
    } else {
      console.log(
        migration
          ? "Production migration connection settings passed validation."
          : "Production environment variable settings passed validation.",
      );
    }
  }
}
