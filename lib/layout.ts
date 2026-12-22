export type RelativePlacement =
  | "Mother"
  | "Father"
  | "Sibling"
  | "Spouse"
  | "Child"
  | "above"
  | "same"
  | "below";

export interface Position {
  x: number;
  y: number;
}

export function getNewNodePosition(
  anchor: Position,
  existing: Position[],
  kind: RelativePlacement,
): Position {
  const offsets: Record<RelativePlacement, Position> = {
    Mother: { x: -130, y: -160 },
    Father: { x: 130, y: -160 },
    Sibling: { x: -260, y: 0 },
    Spouse: { x: 260, y: 0 },
    Child: { x: 0, y: 160 },
    above: { x: 0, y: -160 },
    same: { x: 260, y: 0 },
    below: { x: 0, y: 160 },
  };
  const offset = offsets[kind];
  const result = { x: anchor.x + offset.x, y: anchor.y + offset.y };
  while (
    existing.some(
      (position) =>
        Math.abs(position.x - result.x) < 220 &&
        Math.abs(position.y - result.y) < 90,
    )
  )
    result.x += 260;
  return result;
}
