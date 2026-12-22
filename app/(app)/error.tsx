"use client";

import { RouteState } from "@/components/route-state";

export default function AppError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <RouteState
      title="Couldn't load your workspace"
      description="Try loading your family trees again. Your saved data remains in your account."
      href="/dashboard"
      linkLabel="Dashboard"
      retry={retry}
    />
  );
}
