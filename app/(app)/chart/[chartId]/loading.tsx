import { Skeleton } from "@/components/ui/skeleton";

export default function ChartLoading() {
  return (
    <main
      className="flex h-dvh flex-col bg-canvas"
      role="status"
      aria-label="Loading family tree"
    >
      <div className="flex h-14 items-center justify-between border-b border-border bg-background px-4">
        <Skeleton className="size-9 rounded-lg" />
        <Skeleton className="h-9 w-36 rounded-lg" />
        <Skeleton className="size-9 rounded-full" />
      </div>
      <div className="grid flex-1 place-items-center">
        <Skeleton className="h-24 w-56 rounded-xl" />
      </div>
    </main>
  );
}
