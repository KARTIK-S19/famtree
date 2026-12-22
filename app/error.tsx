"use client";

import { RouteState } from "@/components/route-state";

export default function Error({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <RouteState
      title="Something went wrong"
      description="We couldn't load this page. Try again or return to the home page."
      href="/"
      linkLabel="Home"
      retry={retry}
    />
  );
}
