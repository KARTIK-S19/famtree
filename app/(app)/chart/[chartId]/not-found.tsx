import { RouteState } from "@/components/route-state";

export default function ChartNotFound() {
  return (
    <RouteState
      title="Family tree unavailable"
      description="This tree does not exist or isn't available to your account."
      href="/dashboard"
      linkLabel="Dashboard"
    />
  );
}
