import test from "node:test";
import assert from "node:assert/strict";
import { productionEnvProblems } from "./check-production-env.mjs";

const runtime =
  "postgresql://postgres.testproject:example-password@aws-0-test.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require";
const direct =
  "postgresql://postgres.testproject:example-password@aws-0-test.pooler.supabase.com:5432/postgres?sslmode=require";
const production = {
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_live_example",
  CLERK_SECRET_KEY: "sk_live_example",
  DATABASE_URL: runtime,
  DIRECT_URL: direct,
};

test("production rejects missing and development credentials without exposing secrets", () => {
  assert.ok(productionEnvProblems({}).length >= 3);
  const errors = productionEnvProblems({
    ...production,
    CLERK_SECRET_KEY: "sk_test_sensitive_example",
  });
  assert.equal(errors.length, 1);
  assert.ok(!errors.join(" ").includes("sensitive_example"));
  assert.deepEqual(productionEnvProblems(production), []);
});

test("demo deployments require explicit opt-in and a matching test key pair", () => {
  const demo = {
    ...production,
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_example",
    CLERK_SECRET_KEY: "sk_test_example",
  };
  assert.equal(productionEnvProblems(demo).length, 2);
  const optedIn = { ...demo, ALLOW_CLERK_TEST_KEYS: "true" };
  assert.deepEqual(productionEnvProblems(optedIn), []);
  assert.equal(
    productionEnvProblems({ ...optedIn, CLERK_SECRET_KEY: "sk_live_example" })
      .length,
    1,
  );
  assert.ok(
    productionEnvProblems({ ...optedIn, DATABASE_URL: direct }).some(
      (message) => message.includes("6543"),
    ),
  );
});

test("production requires a protected runtime transaction pooler", () => {
  assert.ok(
    productionEnvProblems({ ...production, DATABASE_URL: direct }).some(
      (message) => message.includes("6543"),
    ),
  );
  assert.ok(
    productionEnvProblems({
      ...production,
      DATABASE_URL: runtime.replace("&sslmode=require", ""),
    }).some((message) => message.includes("sslmode")),
  );
});

test("migration requires explicit direct connection to the same database", () => {
  assert.deepEqual(
    productionEnvProblems(
      { DATABASE_URL: runtime, DIRECT_URL: direct },
      { migration: true },
    ),
    [],
  );
  assert.ok(
    productionEnvProblems({ DATABASE_URL: runtime }, { migration: true }).some(
      (message) => message.includes("DIRECT_URL"),
    ),
  );
  assert.ok(
    productionEnvProblems(
      {
        DATABASE_URL: runtime,
        DIRECT_URL: direct.replace("testproject", "otherproject"),
      },
      { migration: true },
    ).some((message) => message.includes("same Supabase project")),
  );
  assert.ok(
    productionEnvProblems(
      { DATABASE_URL: runtime, DIRECT_URL: runtime },
      { migration: true },
    ).some((message) => message.includes("5432")),
  );
  assert.deepEqual(
    productionEnvProblems(
      {
        DATABASE_URL: runtime,
        DIRECT_URL:
          "postgresql://postgres:example-password@db.testproject.supabase.co:5432/postgres?sslmode=require",
      },
      { migration: true },
    ),
    [],
  );
});
