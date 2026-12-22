"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import {
  ChevronDown,
  Download,
  LayoutDashboard,
  Network,
  RectangleHorizontal,
  RectangleVertical,
} from "lucide-react";
import {
  ReactFlow,
  ConnectionMode,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  type OnNodesChange,
  type Viewport,
} from "@xyflow/react";
import { toast } from "sonner";
import { PersonNode } from "@/components/chart/person-node";
import { RelationshipEdge } from "@/components/chart/relationship-edge";
import { RelativeControls } from "@/components/chart/relative-controls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  RelativeMenuContext,
  type RelativeKind,
} from "@/components/chart/relative-options";
import {
  MemberSidebar,
  type MemberDetails,
} from "@/components/chart/member-sidebar";
import type {
  NodeOrientation,
  PersonFlowNode,
  RelationshipFlowEdge,
} from "@/lib/flow-mappers";
import { getRelationshipHandles } from "@/lib/flow-mappers";
import { useMemberEdits } from "@/components/chart/use-member-edits";
import { usePositionSaves } from "@/components/chart/use-position-saves";
import { PersonAvatar } from "@/components/chart/person-avatar";

const nodeTypes = { person: PersonNode };
const edgeTypes = { relationship: RelationshipEdge };

interface FamilyCanvasProps {
  chartId: string;
  chartName: string;
  nodes: PersonFlowNode[];
  edges: RelationshipFlowEdge[];
  members: MemberDetails[];
}

function Canvas({
  chartId,
  chartName,
  nodes: initialNodes,
  edges: initialEdges,
  members,
}: FamilyCanvasProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const {
    status,
    schedule: schedulePosition,
    flush: flushPositions,
    localPosition,
  } = usePositionSaves(chartId, setNodes);
  const [view, setView] = useState<"canvas" | "doc">("canvas");
  const [exporting, setExporting] = useState(false);
  const [orientation, setOrientation] = useState<NodeOrientation>("landscape");
  const [viewport, setViewport] = useState<Viewport | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [relativeRequest, setRelativeRequest] = useState<{
    kind: RelativeKind;
    existingPersonId?: string;
  } | null>(null);
  const router = useRouter();
  const refresh = useCallback(() => router.refresh(), [router]);
  const { drafts, editDetails, editStory, flush } = useMemberEdits(
    chartId,
    refresh,
  );
  const displayNodes = useMemo(
    () =>
      nodes.map((node) => {
        const preview = drafts[node.id]?.preview;
        if (!preview) return node;
        return {
          ...node,
          ariaLabel: preview.name,
          data: {
            ...node.data,
            name: preview.name,
            isLiving: preview.isLiving,
            birthYear: preview.birthDate
              ? Number(preview.birthDate.slice(0, 4))
              : undefined,
            deathYear:
              preview.deathDate && !preview.isLiving
                ? Number(preview.deathDate.slice(0, 4))
                : undefined,
          },
        };
      }),
    [nodes, drafts],
  );
  const nodeMap = useMemo(
    () => new Map(displayNodes.map((node) => [node.id, node])),
    [displayNodes],
  );
  const displayEdges = useMemo(
    () =>
      edges.map((edge) => {
        const source = nodeMap.get(edge.source)?.position;
        const target = nodeMap.get(edge.target)?.position;
        return source && target
          ? { ...edge, ...getRelationshipHandles(edge, source, target) }
          : edge;
      }),
    [edges, nodeMap],
  );
  const selected = selectedId ? nodeMap.get(selectedId) : undefined;
  const member = members.find((item) => item.id === selectedId) ?? null;
  const closeSidebar = useCallback(() => {
    flush();
    setSidebarOpen(false);
    setSelectedId(null);
    setRelativeRequest(null);
    setNodes((current) =>
      current.map((node) =>
        node.selected ? { ...node, selected: false } : node,
      ),
    );
  }, [flush, setNodes]);

  const openPerson = useCallback(
    (personId: string) => {
      if (personId.startsWith("pending-")) return;
      flush();
      setRelativeRequest(null);
      setSelectedId(personId);
      setSidebarOpen(true);
      setNodes((current) =>
        current.map((node) =>
          node.selected === (node.id === personId)
            ? node
            : { ...node, selected: node.id === personId },
        ),
      );
    },
    [flush, setNodes],
  );

  const onExportPdf = async () => {
    setExporting(true);
    try {
      const { exportFamilyTreePdf } = await import("@/lib/chart-pdf");
      await exportFamilyTreePdf(chartName, displayNodes, edges, orientation);
      toast.success("Family tree PDF downloaded.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not export the PDF.",
      );
    } finally {
      setExporting(false);
    }
  };

  const openRelative = useCallback(
    (personId: string, kind: RelativeKind, existingPersonId?: string) => {
      flush();
      setSidebarOpen(false);
      setSelectedId(personId);
      setRelativeRequest({ kind, existingPersonId });
      setNodes((current) =>
        current.map((node) =>
          node.selected === (node.id === personId)
            ? node
            : { ...node, selected: node.id === personId },
        ),
      );
    },
    [flush, setNodes],
  );

  const nodeMenu = useMemo(
    () => ({
      onAdd: openRelative,
      onEdit: openPerson,
      orientation,
      showRootHint: nodes.length === 1 && !selectedId,
      hasParent: (id: string, kind: RelativeKind) =>
        (kind === "Mother" || kind === "Father") &&
        edges.some(
          (edge) =>
            edge.target === id &&
            edge.data?.type === "PARENT_CHILD" &&
            edge.data.label === kind,
        ),
    }),
    [openRelative, openPerson, orientation, nodes.length, selectedId, edges],
  );

  const onOptimistic = (node: PersonFlowNode, edge: RelationshipFlowEdge) => {
    setNodes((current) => [...current, node]);
    setEdges((current) => [...current, edge]);
  };
  const onRollback = (id: string) => {
    setNodes((current) => current.filter((node) => node.id !== id));
    setEdges((current) => current.filter((edge) => edge.id !== id));
  };

  useEffect(() => {
    setNodes((current) => {
      const previous = new Map(current.map((node) => [node.id, node]));
      return initialNodes.map((node) => {
        const old = previous.get(node.id);
        return old
          ? {
              ...node,
              selected: old.selected,
              measured: old.measured,
              position: old.dragging
                ? old.position
                : (localPosition(node.id) ?? node.position),
            }
          : node;
      });
    });
  }, [initialNodes, setNodes, localPosition]);
  useEffect(() => {
    setEdges(initialEdges);
  }, [initialEdges, setEdges]);

  const handleNodesChange: OnNodesChange<PersonFlowNode> = (changes) => {
    onNodesChange(changes);
    for (const change of changes.getByType("position")) {
      if (change.dragging !== false || !change.position) continue;
      const previous = initialNodes.find((node) => node.id === change.id);
      if (previous)
        schedulePosition(change.id, change.position, previous.position);
    }
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="grid h-14 shrink-0 grid-cols-[auto_1fr_auto] items-center gap-2 border-b border-border bg-background px-2 sm:grid-cols-[1fr_auto_1fr] sm:px-6">
        <Link
          href="/dashboard"
          aria-label="Dashboard"
          onClick={() => {
            flush();
            flushPositions();
          }}
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary focus-visible:outline-2 focus-visible:outline-ring"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="5" r="2.5" />
            <circle cx="6" cy="18" r="2.5" />
            <circle cx="18" cy="18" r="2.5" />
            <path d="M12 7.5v4.5" />
            <path d="M12 12H6v3.5" />
            <path d="M12 12h6v3.5" />
          </svg>
        </Link>
        <div
          role="tablist"
          aria-label="Tree view"
          className="mx-auto flex gap-1 rounded-xl border border-border bg-surface p-1"
          onKeyDown={(event) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
              return;
            event.preventDefault();
            const next =
              event.key === "Home"
                ? "canvas"
                : event.key === "End"
                  ? "doc"
                  : view === "canvas"
                    ? "doc"
                    : "canvas";
            setView(next);
            if (next === "doc") closeSidebar();
            document.getElementById(`${next}-tab`)?.focus();
          }}
        >
          {(["canvas", "doc"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              id={`${tab}-tab`}
              aria-controls={`${tab}-panel`}
              aria-selected={view === tab}
              tabIndex={view === tab ? 0 : -1}
              onClick={() => {
                setView(tab);
                if (tab === "doc") closeSidebar();
              }}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring sm:px-4 ${view === tab ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground"}`}
            >
              {tab === "canvas" ? "Canvas" : "Doc"}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-end gap-2 sm:gap-3">
          <Link
            href="/dashboard"
            aria-label="Back to dashboard"
            onClick={() => {
              flush();
              flushPositions();
            }}
            className="flex size-9 items-center justify-center gap-2 rounded-lg border border-border bg-surface text-sm font-medium text-foreground transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-ring sm:w-auto sm:px-3"
          >
            <LayoutDashboard className="size-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <UserButton />
        </div>
      </div>
      {view === "canvas" && (
        <div
          className={`flex shrink-0 flex-wrap items-center gap-3 border-b border-border bg-surface px-4 py-2 sm:px-6 ${sidebarOpen ? "lg:mr-[380px]" : ""}`}
        >
          {selectedId && selected && (
            <RelativeControls
              key={`${selectedId}:${relativeRequest?.kind ?? "toolbar"}:${relativeRequest?.existingPersonId ?? "new"}`}
              chartId={chartId}
              personId={selectedId}
              personName={selected.data.name}
              isRoot={selected.data.isRoot}
              edges={edges}
              nodes={nodes}
              initialKind={relativeRequest?.kind}
              existingPersonId={relativeRequest?.existingPersonId}
              onDialogOpen={() => {
                flush();
                setSidebarOpen(false);
              }}
              onDialogClose={() => setRelativeRequest(null)}
              onOptimistic={onOptimistic}
              onRollback={onRollback}
              onChanged={() => {
                setSelectedId(null);
                setRelativeRequest(null);
                setSidebarOpen(false);
                router.refresh();
              }}
            />
          )}
          {!selected && (
            <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground sm:text-sm">
              <Network className="size-4 text-primary" aria-hidden="true" />
              {nodes.length} {nodes.length === 1 ? "member" : "members"}
            </span>
          )}
          <div className="ml-auto shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label="Node orientation"
                >
                  {orientation === "landscape" ? (
                    <RectangleHorizontal />
                  ) : (
                    <RectangleVertical />
                  )}
                  {orientation === "landscape" ? "Landscape" : "Portrait"}
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-40">
                <DropdownMenuRadioGroup
                  value={orientation}
                  onValueChange={(value) =>
                    setOrientation(value as NodeOrientation)
                  }
                >
                  <DropdownMenuRadioItem value="landscape">
                    <RectangleHorizontal /> Landscape
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="portrait">
                    <RectangleVertical /> Portrait
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      )}
      {sidebarOpen && (
        <MemberSidebar
          key={selectedId ?? "none"}
          chartId={chartId}
          member={member}
          draft={selectedId ? drafts[selectedId] : undefined}
          onEditDetails={(details) => {
            if (selectedId) editDetails(selectedId, details);
          }}
          onEditStory={(story) => {
            if (selectedId) editStory(selectedId, story);
          }}
          onClose={() => {
            const id = selectedId;
            closeSidebar();
            if (id)
              requestAnimationFrame(() =>
                document
                  .querySelector<HTMLElement>(
                    `.react-flow__node[data-id="${CSS.escape(id)}"]`,
                  )
                  ?.focus(),
              );
          }}
          onChanged={refresh}
        />
      )}
      <span role="status" className="sr-only">
        {status}
      </span>
      {view === "canvas" && (
        <div
          id="canvas-panel"
          role="tabpanel"
          aria-labelledby="canvas-tab"
          className="relative min-h-0 w-full flex-1 bg-canvas"
        >
          <RelativeMenuContext.Provider value={nodeMenu}>
            <ReactFlow<PersonFlowNode, RelationshipFlowEdge>
              nodes={displayNodes}
              edges={displayEdges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={handleNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={(_event, node) => openPerson(node.id)}
              onPaneClick={closeSidebar}
              connectionMode={ConnectionMode.Loose}
              isValidConnection={(connection) =>
                connection.source !== connection.target &&
                !connection.source.startsWith("pending-") &&
                !connection.target.startsWith("pending-")
              }
              onConnect={(connection) =>
                openRelative(connection.source, "Child", connection.target)
              }
              deleteKeyCode={null}
              edgesReconnectable={false}
              fitView={!viewport}
              defaultViewport={viewport ?? undefined}
              onMoveEnd={(_event, value) => setViewport(value)}
              minZoom={0.05}
              maxZoom={2}
              onlyRenderVisibleElements={nodes.length > 50}
            >
              <Background
                variant={BackgroundVariant.Dots}
                color="var(--border)"
                gap={20}
              />
              <Controls />
              <MiniMap className="!hidden md:!block" />
            </ReactFlow>
          </RelativeMenuContext.Provider>
        </div>
      )}
      {view === "doc" && (
        <div
          id="doc-panel"
          role="tabpanel"
          aria-labelledby="doc-tab"
          className="min-h-0 flex-1 overflow-y-auto bg-canvas px-4 py-8 sm:px-8"
        >
          <div className="mx-auto max-w-3xl space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-serif text-2xl font-semibold">{chartName}</h1>
              <Button
                type="button"
                disabled={
                  exporting ||
                  nodes.some((node) => node.id.startsWith("pending-"))
                }
                onClick={onExportPdf}
              >
                <Download /> {exporting ? "Exporting…" : "Export PDF"}
              </Button>
            </div>
            <section>
              <h2 className="font-serif text-2xl font-semibold">People</h2>
              <ul className="mt-4 space-y-2">
                {displayNodes.map((node) => (
                  <li
                    key={node.id}
                    className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3"
                  >
                    <PersonAvatar
                      name={node.data.name}
                      photoData={node.data.photoData}
                      size={36}
                    />
                    <span className="font-medium">{node.data.name}</span>
                    {node.data.isRoot && (
                      <span className="ml-2 text-xs text-primary">You</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="font-serif text-2xl font-semibold">
                Relationships
              </h2>
              {edges.length ? (
                <ul className="mt-4 space-y-2">
                  {edges.map((edge) => (
                    <li
                      key={edge.id}
                      className="rounded-xl border border-border bg-surface px-4 py-3"
                    >
                      <span className="font-medium">
                        {nodeMap.get(edge.source)?.data.name ??
                          "Unknown person"}
                      </span>
                      <span className="mx-2 text-muted-foreground">→</span>
                      <span className="font-medium">
                        {nodeMap.get(edge.target)?.data.name ??
                          "Unknown person"}
                      </span>
                      <span className="ml-2 text-sm text-muted-foreground">
                        ({edge.data?.label})
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                  No relationships yet.
                </p>
              )}
            </section>
          </div>
        </div>
      )}
      {view === "canvas" ? (
        <div id="doc-panel" role="tabpanel" aria-labelledby="doc-tab" hidden />
      ) : (
        <div
          id="canvas-panel"
          role="tabpanel"
          aria-labelledby="canvas-tab"
          hidden
        />
      )}
    </section>
  );
}

export function FamilyCanvas(props: FamilyCanvasProps) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}
