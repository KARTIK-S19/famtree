import { memo } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from "@xyflow/react";
import type { RelationshipFlowEdge } from "@/lib/flow-mappers";

const colors = {
  PARENT_CHILD: "var(--edge-parent)",
  SPOUSE: "var(--edge-spouse)",
  SIBLING: "var(--edge-sibling)",
  CUSTOM: "var(--edge-custom)",
};

export const RelationshipEdge = memo(function RelationshipEdge(
  props: EdgeProps<RelationshipFlowEdge>,
) {
  const [path, labelX, labelY] = getSmoothStepPath(props);
  const type = props.data?.type ?? "CUSTOM";
  return (
    <>
      <BaseEdge
        path={path}
        style={{
          stroke: colors[type],
          strokeWidth: 2,
          strokeDasharray:
            type === "SPOUSE" ? "6 4" : type === "SIBLING" ? "2 4" : undefined,
        }}
      />
      <EdgeLabelRenderer>
        <span
          className="pointer-events-none absolute rounded-full border border-border bg-surface px-2 py-0.5 text-xs text-foreground"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
        >
          {props.data?.label}
        </span>
      </EdgeLabelRenderer>
    </>
  );
});
