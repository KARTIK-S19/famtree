import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RouteState({
  title,
  description,
  href,
  linkLabel,
  retry,
}: {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
  retry?: () => void;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-xl">
        <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <AlertCircle aria-hidden="true" />
        </div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {retry && <Button onClick={retry}>Try again</Button>}
          <Button asChild variant="outline">
            <Link href={href}>
              <ArrowLeft />
              {linkLabel}
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
