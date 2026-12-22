import type { Edge, Node } from "@xyflow/react";
import type { Person, Relationship } from "@/generated/prisma/client";

export type NodeOrientation = "landscape" | "portrait";

export type PersonFlowNode = Node<
  {
    name: string;
    photoData?: string | null;
    orientation?: NodeOrientation;
    birthYear?: number;
    deathYear?: number;
    isLiving: boolean;
    isRoot: boolean;
  },
  "person"
>;

export type RelationshipFlowEdge = Edge<
  {
    type: Relationship["type"];
    label: string;
  },
  "relationship"
>;

export type HandleSide = "top" | "bottom" | "left" | "right";

export function getRelationshipHandles(
  edge: RelationshipFlowEdge,
  source: PersonFlowNode["position"],
  target: PersonFlowNode["position"],
): { sourceHandle: HandleSide; targetHandle: HandleSide } {
  if (edge.data?.type === "PARENT_CHILD")
    return { sourceHandle: "bottom", targetHandle: "top" };
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  if (Math.abs(dx) >= Math.abs(dy))
    return {
      sourceHandle: dx >= 0 ? "right" : "left",
      targetHandle: dx >= 0 ? "left" : "right",
    };
  return {
    sourceHandle: dy >= 0 ? "bottom" : "top",
    targetHandle: dy >= 0 ? "top" : "bottom",
  };
}

export function toFlowNodes(people: Person[]): PersonFlowNode[] {
  return people.map((person) => ({
    id: person.id,
    type: "person",
    ariaLabel: person.name,
    position: { x: person.positionX, y: person.positionY },
    data: {
      name: person.name,
      photoData: person.photoData,
      birthYear: person.birthDate?.getUTCFullYear(),
      deathYear: person.deathDate?.getUTCFullYear(),
      isLiving: person.isLiving,
      isRoot: person.isRoot,
    },
  }));
}

export function toFlowEdges(
  relationships: Relationship[],
): RelationshipFlowEdge[] {
  return relationships.map((relation) => ({
    id: relation.id,
    source: relation.sourceId,
    target: relation.targetId,
    type: "relationship",
    data: { type: relation.type, label: relation.label },
  }));
}
