import { getSmoothStepPath, Position } from "@xyflow/react";
import {
  getRelationshipHandles,
  type HandleSide,
  type NodeOrientation,
  type PersonFlowNode,
  type RelationshipFlowEdge,
} from "@/lib/flow-mappers";
import { createImagePdf } from "@/lib/image-pdf";

const palette = {
  paper: "#ffffff",
  surface: "#fafbf9",
  text: "#202923",
  muted: "#58635b",
  border: "#b5c0b8",
  primary: "#327452",
  avatar: "#e2eee5",
  PARENT_CHILD: "#626c65",
  SPOUSE: "#a36b26",
  SIBLING: "#65736a",
  CUSTOM: "#75668f",
};

const positions = {
  top: Position.Top,
  bottom: Position.Bottom,
  left: Position.Left,
  right: Position.Right,
};

function anchor(
  node: PersonFlowNode,
  side: HandleSide,
  width: number,
  height: number,
) {
  const { x, y } = node.position;
  switch (side) {
    case "top":
      return { x: x + width / 2, y };
    case "bottom":
      return { x: x + width / 2, y: y + height };
    case "left":
      return { x, y: y + height / 2 };
    case "right":
      return { x: x + width, y: y + height / 2 };
  }
}

function rounded(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: string,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

async function loadPhoto(data?: string | null) {
  if (!data) return null;
  const image = new Image();
  image.src = data;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function drawPerson(
  ctx: CanvasRenderingContext2D,
  node: PersonFlowNode,
  portrait: boolean,
  width: number,
  height: number,
  photo: HTMLImageElement | null,
) {
  const { x, y } = node.position;
  const { data } = node;
  rounded(ctx, x, y, width, height, 12, palette.surface);
  ctx.strokeStyle = data.isRoot ? palette.primary : palette.border;
  ctx.lineWidth = data.isRoot ? 2 : 1;
  ctx.stroke();

  const radius = portrait ? 26 : 20;
  const cx = portrait ? x + width / 2 : x + 32;
  const cy = portrait ? y + 49 : y + height / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = palette.avatar;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  if (photo)
    ctx.drawImage(photo, cx - radius, cy - radius, radius * 2, radius * 2);
  else {
    const initials = data.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
    ctx.font = "600 14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = palette.primary;
    ctx.fillText(initials, cx, cy);
  }
  ctx.restore();

  ctx.textAlign = portrait ? "center" : "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.text;
  ctx.font = "600 15px Georgia, serif";
  const textX = portrait ? x + width / 2 : x + 62;
  const maxWidth = portrait ? width - 16 : width - 74;
  const nameY = portrait ? y + 92 : y + 34;
  const words = data.name.split(/\s+/);
  if (
    portrait &&
    words.length > 1 &&
    ctx.measureText(data.name).width > maxWidth
  ) {
    const split = Math.ceil(words.length / 2);
    ctx.fillText(words.slice(0, split).join(" "), textX, nameY, maxWidth);
    ctx.fillText(words.slice(split).join(" "), textX, nameY + 17, maxWidth);
  } else ctx.fillText(data.name, textX, nameY, maxWidth);

  const dates = data.isLiving
    ? data.birthYear
      ? `b. ${data.birthYear}`
      : ""
    : [data.birthYear, data.deathYear].filter(Boolean).join(" – ");
  ctx.fillStyle = palette.muted;
  ctx.font = "12px sans-serif";
  ctx.fillText(dates, textX, portrait ? y + 128 : y + 55, maxWidth);
  if (data.isRoot) {
    ctx.textAlign = "left";
    ctx.fillStyle = palette.primary;
    ctx.font = "600 10px sans-serif";
    ctx.fillText("You", x + (portrait ? 8 : width - 29), y + 11);
  }
}

export async function exportFamilyTreePdf(
  chartName: string,
  nodes: PersonFlowNode[],
  edges: RelationshipFlowEdge[],
  orientation: NodeOrientation,
) {
  const people = nodes.filter((node) => !node.id.startsWith("pending-"));
  if (!people.length)
    throw new Error("Add a person before exporting the tree.");
  const portrait = orientation === "portrait";
  const nodeWidth = portrait ? 128 : 220;
  const nodeHeight = portrait ? 144 : 80;
  const byId = new Map(people.map((node) => [node.id, node]));
  const minX = Math.min(...people.map((node) => node.position.x));
  const minY = Math.min(...people.map((node) => node.position.y));
  const graphWidth =
    Math.max(...people.map((node) => node.position.x + nodeWidth)) - minX;
  const graphHeight =
    Math.max(...people.map((node) => node.position.y + nodeHeight)) - minY;
  const padding = 112;
  const headerHeight = 90;
  const width = Math.max(640, graphWidth + padding * 2);
  const height = graphHeight + padding * 2 + headerHeight;
  const scale = Math.min(
    2,
    8192 / width,
    8192 / height,
    Math.sqrt(24_000_000 / (width * height)),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(width * scale));
  canvas.height = Math.max(1, Math.floor(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not create the PDF.");
  const photos = await Promise.all(
    people.map((node) => loadPhoto(node.data.photoData)),
  );

  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.text;
  ctx.font = "600 28px Georgia, serif";
  ctx.fillText(chartName, 32, 33, width - 64);
  ctx.font = "14px sans-serif";
  ctx.fillStyle = palette.muted;
  ctx.fillText(
    `${people.length} ${people.length === 1 ? "family member" : "family members"}`,
    32,
    62,
  );
  ctx.translate((width - graphWidth) / 2 - minX, headerHeight + padding - minY);

  for (const edge of edges) {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    if (!source || !target) continue;
    const handles = getRelationshipHandles(
      edge,
      source.position,
      target.position,
    );
    const start = anchor(source, handles.sourceHandle, nodeWidth, nodeHeight);
    const end = anchor(target, handles.targetHandle, nodeWidth, nodeHeight);
    const [path, labelX, labelY] = getSmoothStepPath({
      sourceX: start.x,
      sourceY: start.y,
      sourcePosition: positions[handles.sourceHandle],
      targetX: end.x,
      targetY: end.y,
      targetPosition: positions[handles.targetHandle],
    });
    const type = edge.data?.type ?? "CUSTOM";
    ctx.strokeStyle = palette[type];
    ctx.lineWidth = 2;
    ctx.setLineDash(
      type === "SPOUSE" ? [6, 4] : type === "SIBLING" ? [2, 4] : [],
    );
    ctx.stroke(new Path2D(path));
    ctx.setLineDash([]);
    const label = edge.data?.label;
    if (label) {
      ctx.font = "12px sans-serif";
      const labelWidth = Math.min(ctx.measureText(label).width, 180) + 16;
      rounded(
        ctx,
        labelX - labelWidth / 2,
        labelY - 11,
        labelWidth,
        22,
        11,
        palette.paper,
      );
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = palette.text;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, labelX, labelY, labelWidth - 16);
    }
  }
  people.forEach((node, index) =>
    drawPerson(ctx, node, portrait, nodeWidth, nodeHeight, photos[index]),
  );

  const image = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("Could not create the chart image.")),
      "image/jpeg",
      0.94,
    ),
  );
  const pageScale = Math.min(0.75, 14400 / width, 14400 / height);
  const pdf = createImagePdf(
    await image.arrayBuffer(),
    canvas.width,
    canvas.height,
    width * pageScale,
    height * pageScale,
  );
  const url = URL.createObjectURL(pdf);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${chartName.replace(/[^\p{L}\p{N}._ -]+/gu, "-").trim() || "family-tree"}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
