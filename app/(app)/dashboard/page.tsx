import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, Network, Users, CalendarDays } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import {
  CreateTreeButton,
  TreeMenu,
} from "@/components/dashboard/tree-controls";
import { requireUserId } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Your Family Trees | Family Tree Builder",
};

export default async function DashboardPage() {
  const userId = await requireUserId();
  const charts = await getPrisma().chart.findMany({
    where: { userId },
    select: {
      id: true,
      name: true,
      updatedAt: true,
      _count: { select: { people: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <>
      <SiteHeader variant="dashboard" />
      <main className="mx-auto w-full max-w-6xl px-6 py-10 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
              Your Family Trees
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Open a tree to continue connecting your family.
            </p>
          </div>
          <CreateTreeButton />
        </div>
        {charts.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {charts.map((chart) => (
              <article
                key={chart.id}
                className="group rounded-2xl border border-border bg-surface p-5 shadow-sm transition-colors hover:border-primary/50 hover:bg-surface-elevated"
              >
                <Link
                  href={`/chart/${chart.id}`}
                  className="block rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
                      <Network aria-hidden="true" className="size-5" />
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-5 text-muted-foreground transition-colors group-hover:text-primary"
                    />
                  </div>
                  <h2 className="truncate font-serif text-xl font-semibold tracking-tight">
                    {chart.name}
                  </h2>
                  <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                    <Users aria-hidden="true" className="size-4" />
                    {chart._count.people}{" "}
                    {chart._count.people === 1 ? "member" : "members"}
                  </p>
                  <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <CalendarDays aria-hidden="true" className="size-4" />
                    Updated{" "}
                    {chart.updatedAt.toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </p>
                </Link>
                <div className="mt-5 border-t border-border pt-4">
                  <TreeMenu id={chart.id} name={chart.name} />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <section className="mt-8 rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center sm:py-20">
            <span className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Network aria-hidden="true" className="size-8" />
            </span>
            <h2 className="font-serif text-2xl font-semibold">
              Start your first family tree
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
              Create a tree and start with yourself.
            </p>
            <div className="mt-6">
              <CreateTreeButton label="Create tree" />
            </div>
          </section>
        )}
      </main>
    </>
  );
}
