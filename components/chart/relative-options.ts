import { createContext } from "react";
import type { NodeOrientation } from "@/lib/flow-mappers";

export const relativeKinds = [
  "Mother",
  "Father",
  "Sibling",
  "Spouse",
  "Child",
  "Custom",
] as const;
export type RelativeKind = (typeof relativeKinds)[number];

export const RelativeMenuContext = createContext<{
  onAdd: (personId: string, kind: RelativeKind) => void;
  onDelete: (personId: string) => void;
  hasParent: (personId: string, kind: RelativeKind) => boolean;
  onEdit: (personId: string) => void;
  orientation: NodeOrientation;
  showRootHint: boolean;
} | null>(null);
