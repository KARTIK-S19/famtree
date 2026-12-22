import { RouteState } from "@/components/route-state";

export default function NotFound() {
  return (
    <RouteState
      title="Page not found"
      description="The page you're looking for may have moved or no longer exists."
      href="/"
      linkLabel="Home"
    />
  );
}
