import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { ArrowRight, BookOpen, Network, Users } from "lucide-react";

interface SampleNodeProps {
  initials: string;
  name: string;
  dates: string;
  isRoot?: boolean;
  relationBadge?: string;
}

function SampleNode({
  initials,
  name,
  dates,
  isRoot = false,
  relationBadge,
}: SampleNodeProps) {
  return (
    <div
      className={`relative flex w-48 items-center gap-3 rounded-xl border bg-surface px-3.5 py-3 shadow-md ${
        isRoot ? "border-primary ring-2 ring-primary/40" : "border-border"
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
          isRoot
            ? "bg-primary/20 text-primary"
            : "bg-surface-elevated text-foreground"
        }`}
      >
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate font-serif text-sm font-semibold text-foreground">
            {name}
          </p>
          {isRoot && (
            <span className="rounded-full bg-primary/20 px-1.5 py-0.5 text-[10px] font-medium text-primary">
              You
            </span>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">{dates}</p>
      </div>
      {relationBadge && (
        <span className="absolute -top-2.5 right-3 rounded-full border border-border bg-surface-elevated px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          {relationBadge}
        </span>
      )}
    </div>
  );
}

const FEATURES = [
  {
    icon: Users,
    title: "Start from you",
    description:
      "Every chart begins with a single root node—you. Grow your tree outward one relative at a time, with no genealogy jargon required.",
  },
  {
    icon: Network,
    title: "Visual flow chart",
    description:
      "Connect parents, siblings, spouses, children, or custom relationships like grandparents and cousins with clear labeled edges.",
  },
  {
    icon: BookOpen,
    title: "Preserve life stories",
    description:
      "Click any person on the canvas to record birth dates, dated life events, memorable facts, and a brief biography.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-5 pt-16 pb-12 text-center sm:pt-20">
          <h1 className="mx-auto max-w-3xl font-serif text-4xl leading-[1.12] font-semibold tracking-tight text-foreground sm:text-6xl">
            Your family history,
            <br className="hidden sm:block" />{" "}
            <span className="text-primary">connected.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Start with yourself as the root, add parents, partners, children,
            and extended relatives with a click, and see every generation
            connected in one living flow chart.
          </p>
          <Link
            href="/dashboard"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
          >
            Open your family trees{" "}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>

        {/* Visual Flowchart Preview */}
        <section
          aria-label="Family tree flowchart preview"
          className="mx-auto max-w-4xl px-5 pb-16"
        >
          <div
            className="relative overflow-hidden rounded-3xl border border-border bg-canvas p-6 shadow-2xl sm:p-10"
            style={{
              backgroundImage:
                "radial-gradient(var(--border) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          >
            <div className="flex flex-col items-center gap-6">
              {/* Generation 1: Parents */}
              <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-14">
                <SampleNode
                  initials="MR"
                  name="Meera Rao"
                  dates="b. 1964"
                  relationBadge="Mother"
                />
                <SampleNode
                  initials="AR"
                  name="Arjun Rao"
                  dates="1961 – 2021"
                  relationBadge="Father"
                />
              </div>

              {/* Parent-to-child connector */}
              <div className="flex flex-col items-center" aria-hidden="true">
                <div className="h-5 w-px bg-edge-parent" />
                <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-muted-foreground">
                  Parents → Child
                </span>
                <div className="h-5 w-px bg-edge-parent" />
              </div>

              {/* Generation 2: You + Spouse */}
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-4">
                <SampleNode
                  initials="KR"
                  name="Kabir Rao"
                  dates="b. 1992"
                  isRoot
                />
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="hidden h-px w-6 border-t-2 border-dashed border-edge-spouse sm:block" />
                  <span className="rounded-full border border-accent/40 bg-surface px-2.5 py-0.5 text-[11px] font-medium text-accent">
                    Spouse
                  </span>
                  <span className="hidden h-px w-6 border-t-2 border-dashed border-edge-spouse sm:block" />
                </div>
                <SampleNode initials="NS" name="Nisha Sen" dates="b. 1994" />
              </div>

              {/* Child connector */}
              <div className="flex flex-col items-center" aria-hidden="true">
                <div className="h-5 w-px bg-edge-parent" />
                <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-muted-foreground">
                  Child
                </span>
                <div className="h-5 w-px bg-edge-parent" />
              </div>

              {/* Generation 3: Child */}
              <SampleNode initials="TR" name="Tara Rao" dates="b. 2023" />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-5xl px-6 pb-16">
          <div className="grid gap-6 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
              >
                <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <feature.icon className="size-5" aria-hidden="true" />
                </span>
                <h2 className="font-serif text-lg font-semibold text-foreground">
                  {feature.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-border bg-surface/50">
          <div className="mx-auto max-w-3xl px-6 py-16 text-center">
            <h2 className="font-serif text-3xl font-semibold tracking-tight text-foreground">
              Create your own
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Start a private family tree flow chart in seconds, arrange nodes
              your way, and save every story automatically.
            </p>
            <div className="mt-7">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Create Your Own
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        Family Tree Builder — Interactive family flow charts
      </footer>
    </div>
  );
}
