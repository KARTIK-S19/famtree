# Family Tree Builder

Family Tree Builder is a private family history app built with Next.js, Clerk, Prisma, and Supabase PostgreSQL. Users can build multiple family trees, connect relatives on an interactive canvas, record photos and life history, and download a shareable PDF.

## Local setup

1. Install Node.js 22 (22.18 or newer) and run `npm ci` in the repository root. The install script generates Prisma Client.
2. Copy `.env.example` to `.env.local`. Add keys from a Clerk **development** instance and the connections for a **development** Supabase database.
3. Apply the checked-in migrations with `npm run db:deploy`.
4. Run `npm run dev` and visit `http://localhost:3000`. Sign in or create an account to open `/dashboard`.

## Project commands

| Command                        | Purpose                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------- |
| `npm run dev`                  | Start the development server                                                  |
| `npm run lint`                 | Run ESLint                                                                    |
| `npm test`                     | Run validation, layout, PDF, and deployment configuration tests               |
| `npm run test:validation`      | Test shared validation rules                                                  |
| `npx tsc --noEmit`             | Check TypeScript                                                              |
| `npm run format`               | Format application source files                                               |
| `npm run build`                | Build for production                                                          |
| `npm start`                    | Run the production build locally                                              |
| `npm run db:generate`          | Regenerate Prisma Client after schema changes                                 |
| `npm run db:validate`          | Validate the Prisma schema                                                    |
| `npm run db:status`            | Inspect migration status of the configured database                           |
| `npm run db:deploy`            | Apply pending migrations to the configured development database               |
| `npm run check:production`     | Validate explicitly supplied production environment variables                 |
| `npm run db:deploy:production` | Validate explicit production connection settings and apply pending migrations |

## Production deployment on Vercel

### Temporary deployment on `*.vercel.app`

For a demo before you buy a domain, link this project to Vercel and set these variables in the project's **Production** environment:

| Variable                            | Demo value                                                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `ALLOW_CLERK_TEST_KEYS`             | `true`                                                                                                                   |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Development publishable key (`pk_test_…`)                                                                                |
| `CLERK_SECRET_KEY`                  | Secret key from the same development instance (`sk_test_…`)                                                              |
| `DATABASE_URL`                      | Migrated demo database's Supabase transaction pooler URL on port `6543`, with `pgbouncer=true` and `sslmode=verify-full` |

Redeploy with `npx vercel@latest deploy --prod` and test sign-in on the assigned URL. Here `--prod` selects the Vercel deployment environment. Clerk still uses its development instance and its usage limits apply. When you switch to live Clerk keys on your own domain, remove `ALLOW_CLERK_TEST_KEYS` and redeploy.

For a live Clerk deployment, follow the steps below. They require access to your Clerk, Supabase, domain/DNS, and Vercel accounts. Each family's tree data is protected through authenticated ownership checks.

### 1. Create production services

- Create a separate Supabase project for production. In its **Connect** panel, copy the PostgreSQL transaction pooler (port `6543`) and direct or session pooler (port `5432`) connection strings. Add the database password, URL-encoding special characters. See [Supabase Prisma connection instructions](https://supabase.com/docs/guides/database/prisma).
- Create a production instance in Clerk, configure the production domain, follow its DNS verification steps, and obtain both production API keys. Clerk production requires a domain you own, which means a custom domain rather than a `*.vercel.app` address. Configure any production sign-in providers you use. See [Clerk production deployment](https://clerk.com/docs/guides/development/deployment/production) and [Clerk on Vercel](https://clerk.com/docs/guides/development/deployment/vercel).
- Decide whether existing development trees and accounts need to be migrated. A fresh production database and Clerk instance start empty, and Clerk production user IDs differ from development user IDs. Moving existing trees requires a deliberate data migration that maps the correct owners.

### 2. Configure environment variables

Set these in [Vercel's Production environment settings](https://vercel.com/docs/environment-variables). Use development credentials for Preview and Development environments if you enable them, and keep those environments isolated from production data.

| Variable                            | Production value                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Production Clerk publishable key (`pk_live_…`)                                                                |
| `CLERK_SECRET_KEY`                  | Production Clerk secret key (`sk_live_…`)                                                                     |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`     | `/sign-in`                                                                                                    |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL`     | `/sign-up`                                                                                                    |
| `DATABASE_URL`                      | Production Supabase transaction pooler on port 6543 with `pgbouncer=true` and `sslmode=require` (or stronger) |

Keep `DIRECT_URL` in the migration job's environment, separate from the deployed runtime. Use the direct or session pooler on port 5432 for the same production project and database, with `sslmode=require` or stronger. Use `?` to start query parameters or `&` to append them to an existing query string.

The application and Prisma migration configuration automatically use `verify-full` for Supabase connections with the included public [Supabase CA certificate](https://supabase.com/docs/guides/platform/ssl-enforcement). The certificate is included in deployed server files. If Supabase rotates its CA, obtain the new certificate from the project's Database Settings and update the bundled certificate.

The Vercel production build checks the runtime variables. Live Clerk keys are required by default, and test keys require the demo opt-in above. Invalid database URL settings are rejected in both modes. `.env*` files containing secrets are ignored by Git and excluded from Vercel CLI uploads. Enter secrets in the provider's environment settings or your own secure terminal. Never commit them.

### 3. Apply production migrations before deploying

Prefer running the migration command in a release CI job with protected production secrets. For the initial deployment, you can also run it from a new PowerShell terminal with the production URLs entered as hidden input:

```powershell
$env:DATABASE_URL = [System.Net.NetworkCredential]::new("", (Read-Host "Production DATABASE_URL" -AsSecureString)).Password
$env:DIRECT_URL = [System.Net.NetworkCredential]::new("", (Read-Host "Production DIRECT_URL" -AsSecureString)).Password
npm run db:deploy:production
npm run db:status
Remove-Item Env:DATABASE_URL, Env:DIRECT_URL
```

The production command checks that both URLs are explicitly set, use the expected connection ports and TLS settings, and target the same Supabase project and database. Confirm you selected the production project before running it. Back up an existing production database before applying a new migration. The migrations create the application tables, enable row-level security, and add the optional photo field. A clean production database should report both checked-in migrations applied. See [Prisma production migrations](https://www.prisma.io/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate).

### 4. Deploy the application

Choose either a private Git repository imported into Vercel or a deployment directly from this project directory using the [Vercel CLI](https://vercel.com/docs/projects/deploy-from-cli). For the CLI workflow:

```powershell
npx vercel@latest login
npx vercel@latest link
```

Link or create the project, add the production environment variables from step 2 in the Vercel dashboard, attach the custom domain and complete DNS setup, and apply the migrations before running:

```powershell
npx vercel@latest deploy --prod
```

The framework is Next.js, the root directory is the repository root, and the project pins Node.js 22 in `package.json`. Keep the standard install and build commands (`npm ci` and `npm run build`). Prisma Client is generated during installation. Deploy as a server-capable Next.js app, since authentication and database writes require server functions. See [Next.js deployment on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs).

After changing deployment environment variables, create a new deployment so the updated values take effect.

### 5. Production smoke test

Use a disposable test tree on the production domain and verify:

- The public landing page, sign-up, sign-in, sign-out and dashboard redirects work.
- Create and reopen a tree, add a relative, connect two people, drag a node, and reload to confirm the layout persists.
- Edit a person's name, dates, story, events, facts and photo; reload to confirm the information persists.
- Switch Landscape/Portrait, open Doc, and download a PDF containing the full tree.
- On mobile, check touch pan/zoom and the bottom-sheet profile editor.
- Sign out and confirm chart routes are protected. Sign in using a separate test account and confirm that the first account's chart URL is unavailable.
- Delete the disposable test tree once the test is finished.

Review deployment logs for errors. Repeat these checks following significant releases and run the migration job separately for new database migrations.

See [the project tracker](context/progress-tracker.md) for current work and [the architecture](context/architecture-context.md) for data and authentication conventions.
