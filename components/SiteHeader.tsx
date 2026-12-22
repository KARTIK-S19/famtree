import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

const action =
  "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const secondaryAction = `${action} cursor-pointer border border-border bg-surface text-foreground transition-colors hover:bg-surface-elevated`;
const primaryAction = `${action} cursor-pointer bg-primary text-primary-foreground transition-opacity hover:opacity-90`;

interface SiteHeaderProps {
  variant?: "landing" | "dashboard";
}

export default function SiteHeader({ variant = "landing" }: SiteHeaderProps) {
  const isDashboard = variant === "dashboard";

  return (
    <header className="border-b border-border bg-background/90 backdrop-blur-sm">
      <div
        className={`mx-auto flex h-16 items-center justify-between gap-3 px-4 sm:px-6 ${isDashboard ? "max-w-6xl" : "max-w-5xl"}`}
      >
        <Link
          href="/"
          aria-label="Family Tree Builder home"
          className="flex items-center gap-2.5 font-serif text-lg font-semibold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="5" r="2.5" />
              <circle cx="6" cy="18" r="2.5" />
              <circle cx="18" cy="18" r="2.5" />
              <path d="M12 7.5v4.5" />
              <path d="M12 12H6v3.5" />
              <path d="M12 12h6v3.5" />
            </svg>
          </span>
          <span className="hidden min-[420px]:inline">Family Tree Builder</span>
        </Link>

        <nav aria-label="Account" className="flex shrink-0 items-center gap-2">
          {isDashboard ? (
            <UserButton />
          ) : (
            <Suspense>
              <Show
                when="signed-in"
                fallback={
                  <>
                    <SignInButton>
                      <button type="button" className={secondaryAction}>
                        Sign In
                      </button>
                    </SignInButton>
                    <SignUpButton>
                      <button type="button" className={primaryAction}>
                        Sign Up
                      </button>
                    </SignUpButton>
                  </>
                }
              >
                <Link href="/dashboard" className={primaryAction}>
                  Dashboard
                </Link>
              </Show>
            </Suspense>
          )}
        </nav>
      </div>
    </header>
  );
}
