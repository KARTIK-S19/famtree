import { memo, useContext } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Plus, Trash2 } from "lucide-react";
import { PersonAvatar } from "@/components/chart/person-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  RelativeMenuContext,
  relativeKinds,
} from "@/components/chart/relative-options";
import type { PersonFlowNode } from "@/lib/flow-mappers";

export const PersonNode = memo(function PersonNode({
  id,
  data,
  selected,
}: NodeProps<PersonFlowNode>) {
  const menu = useContext(RelativeMenuContext);
  const portrait = (menu?.orientation ?? data.orientation) === "portrait";
  const dates = data.isLiving
    ? data.birthYear
      ? `BY ${data.birthYear}`
      : ""
    : [data.birthYear, data.deathYear].filter(Boolean).join(" – ") ||
      "Passed away";
  return (
    <div
      className={`relative flex items-center rounded-xl border shadow-lg transition-colors hover:bg-surface-elevated ${data.isLiving ? "bg-surface" : "bg-background"} ${portrait ? "h-[144px] w-32 flex-col justify-center gap-2 px-2 pt-5 pb-2 text-center" : "w-[220px] min-h-20 gap-3 py-3 pr-9 pl-3"} ${data.isRoot ? "border-primary ring-2 ring-primary/60" : "border-border"} ${selected ? "outline-2 outline-offset-2 outline-ring" : ""}`}
    >
      <Handle
        type="source"
        id="top"
        position={Position.Top}
        className="!bg-edge-parent"
      />
      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        className="!bg-edge-parent"
      />
      <Handle
        type="source"
        id="right"
        position={Position.Right}
        className="!bg-accent"
      />
      <Handle
        type="source"
        id="left"
        position={Position.Left}
        className="!bg-accent"
      />
      <PersonAvatar
        name={data.name}
        photoData={data.photoData}
        size={portrait ? 52 : 40}
      />
      <span className={portrait ? "w-full min-w-0" : "min-w-0 flex-1"}>
        <button
          type="button"
          disabled={!menu || id.startsWith("pending-")}
          aria-label={`Edit details for ${data.name}`}
          onClick={(event) => {
            event.stopPropagation();
            menu?.onEdit(id);
          }}
          title={data.name}
          className={`nodrag nopan max-w-full rounded-sm font-serif text-[15px] font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring ${portrait ? "line-clamp-2 leading-tight" : "block truncate text-left"}`}
        >
          {data.name}
        </button>
        <span className="block text-xs text-muted-foreground">{dates}</span>
      </span>
      {data.isRoot && (
        <span className="absolute top-1 left-2 rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
          You
        </span>
      )}
      {menu && !id.startsWith("pending-") && (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${data.name}`}
              className="nodrag nopan absolute top-1 right-1 flex size-7 items-center justify-center rounded-md text-primary hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring"
              onClick={(event) => event.stopPropagation()}
            >
              <Plus className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="nodrag nopan w-44"
            onClick={(event) => event.stopPropagation()}
          >
            {relativeKinds.map((kind) => (
              <DropdownMenuItem
                key={kind}
                disabled={menu.hasParent(id, kind)}
                onSelect={() => menu.onAdd(id, kind)}
              >
                {kind === "Custom"
                  ? "Custom relationship"
                  : `Add ${kind.toLowerCase()}`}
              </DropdownMenuItem>
            ))}
            {!data.isRoot && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => menu.onDelete(id)}
                >
                  <Trash2 aria-hidden="true" /> Delete person
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {data.isRoot && menu?.showRootHint && (
        <p className="pointer-events-none absolute top-full left-1/2 mt-4 w-52 -translate-x-1/2 rounded-lg border border-border bg-surface px-3 py-2 text-center text-xs leading-relaxed text-muted-foreground">
          Use the <strong className="text-primary">+</strong> button to add your
          first relative.
        </p>
      )}
    </div>
  );
});
