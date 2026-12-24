"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addRelative, deletePerson } from "@/actions/relative-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { RelationshipFlowEdge } from "@/lib/flow-mappers";
import type { PersonFlowNode } from "@/lib/flow-mappers";
import { getNewNodePosition } from "@/lib/layout";
import {
  relativeKinds,
  type RelativeKind as Kind,
} from "@/components/chart/relative-options";

interface RelativeControlsProps {
  chartId: string;
  personId?: string;
  personName?: string;
  isRoot: boolean;
  edges: RelationshipFlowEdge[];
  nodes: PersonFlowNode[];
  initialKind?: Kind;
  initialDeleting?: boolean;
  existingPersonId?: string;
  onDialogOpen: () => void;
  onDialogClose: () => void;
  onChanged: () => void;
  onOptimistic: (node: PersonFlowNode, edge: RelationshipFlowEdge) => void;
  onRollback: (id: string) => void;
}

export function RelativeControls({
  chartId,
  personId,
  personName,
  isRoot,
  edges,
  nodes,
  initialKind,
  initialDeleting = false,
  existingPersonId,
  onDialogOpen,
  onDialogClose,
  onChanged,
  onOptimistic,
  onRollback,
}: RelativeControlsProps) {
  const [kind, setKind] = useState<Kind | null>(initialKind ?? null);
  const [linkedId, setLinkedId] = useState(existingPersonId ?? "");
  const [deleting, setDeleting] = useState(initialDeleting);
  const [pending, startTransition] = useTransition();
  const existingPerson = nodes.find((node) => node.id === linkedId);
  const availablePeople = nodes.filter(
    (node) => node.id !== personId && !node.id.startsWith("pending-"),
  );
  const hasParent = (label: string) =>
    (label === "Mother" || label === "Father") &&
    edges.some(
      (edge) =>
        edge.target === personId &&
        edge.data?.type === "PARENT_CHILD" &&
        edge.data.label === label,
    );

  return (
    <div className="min-w-0 flex-1 text-sm">
      <div
        role="group"
        aria-label="Relationship actions"
        className="flex items-center gap-2 overflow-x-auto whitespace-nowrap py-1"
      >
        <span
          className="w-28 shrink-0 truncate font-medium text-muted-foreground"
          title={personName ?? "Select a person to edit relationships"}
        >
          {personName ?? "Select a person"}
        </span>
        {relativeKinds.map((option) => (
          <Button
            key={option}
            type="button"
            size="sm"
            variant="outline"
            disabled={
              !personId ||
              pending ||
              ((option === "Mother" || option === "Father") &&
                hasParent(option))
            }
            title={hasParent(option) ? `${option} already exists` : undefined}
            onClick={() => {
              onDialogOpen();
              setLinkedId("");
              setKind(option);
            }}
          >
            {option === "Custom"
              ? "Custom relationship…"
              : `Add ${option.toLowerCase()}`}
          </Button>
        ))}
        <Button
          size="sm"
          variant="destructive"
          disabled={!personId || isRoot || pending}
          onClick={() => {
            onDialogOpen();
            setDeleting(true);
          }}
        >
          Delete person
        </Button>
      </div>
      <Dialog
        open={kind !== null}
        onOpenChange={(open) => {
          if (!open && !pending) {
            setKind(null);
            setLinkedId("");
            onDialogClose();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {existingPerson ? "Connect " : "Add "}
              {kind === "Custom" ? "custom relationship" : kind?.toLowerCase()}
            </DialogTitle>
            <DialogDescription>
              {existingPerson
                ? `Choose how ${existingPerson.data.name} is related to ${personName}.`
                : `Add a person related to ${personName}.`}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const selectedKind = kind;
              if (!selectedKind || !personId) return;
              const anchor = nodes.find((node) => node.id === personId);
              if (!anchor) return;
              const name =
                existingPerson?.data.name ??
                String(form.get("name") ?? "").trim();
              const label = String(form.get("label") ?? "").trim();
              if (!name || (selectedKind === "Custom" && !label)) return;
              const id = `pending-${crypto.randomUUID()}`;
              const parent =
                selectedKind === "Mother" || selectedKind === "Father";
              const position =
                existingPerson?.position ??
                getNewNodePosition(
                  anchor.position,
                  nodes.map((node) => node.position),
                  selectedKind === "Custom"
                    ? (String(form.get("placement")) as
                        "above" | "same" | "below")
                    : selectedKind,
                );
              if (!existingPerson)
                onOptimistic(
                  {
                    id,
                    type: "person",
                    position,
                    data: { name, isLiving: true, isRoot: false },
                  },
                  {
                    id,
                    type: "relationship",
                    source: parent ? id : personId,
                    target: parent ? personId : id,
                    data: {
                      type:
                        parent || selectedKind === "Child"
                          ? "PARENT_CHILD"
                          : selectedKind === "Custom"
                            ? "CUSTOM"
                            : selectedKind === "Sibling"
                              ? "SIBLING"
                              : "SPOUSE",
                      label: selectedKind === "Custom" ? label : selectedKind,
                    },
                  },
                );
              startTransition(async () => {
                try {
                  const result = await addRelative({
                    chartId,
                    anchorId: personId,
                    kind: selectedKind,
                    name,
                    existingPersonId: existingPerson?.id,
                    label: selectedKind === "Custom" ? label : undefined,
                    placement:
                      selectedKind === "Custom"
                        ? existingPerson
                          ? "same"
                          : String(form.get("placement"))
                        : undefined,
                  });
                  if (!result.success) {
                    onRollback(id);
                    toast.error(result.error);
                    return;
                  }
                  setKind(null);
                  onChanged();
                } catch {
                  onRollback(id);
                  toast.error("Could not add the relative.");
                }
              });
            }}
          >
            {availablePeople.length > 0 && (
              <label className="block space-y-1 text-sm">
                Person
                <select
                  value={linkedId}
                  onChange={(event) => setLinkedId(event.target.value)}
                  className="block h-11 w-full rounded-lg border border-input bg-background px-3"
                >
                  <option value="">Create new person</option>
                  {availablePeople.map((node) => (
                    <option key={node.id} value={node.id}>
                      {node.data.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {existingPerson ? (
              <label className="block space-y-1">
                Relationship
                <select
                  value={kind ?? "Child"}
                  onChange={(event) => setKind(event.target.value as Kind)}
                  className="block w-full rounded-md border border-border bg-background p-2"
                >
                  {relativeKinds.map((option) => (
                    <option
                      key={option}
                      value={option}
                      disabled={hasParent(option)}
                    >
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="block space-y-1">
                Name
                <Input name="name" maxLength={100} required />
              </label>
            )}
            {kind === "Custom" && (
              <>
                <label className="block space-y-1">
                  Relationship label
                  <Input name="label" maxLength={50} required />
                </label>
                {!existingPerson && (
                  <label className="block space-y-1">
                    Placement
                    <select
                      name="placement"
                      className="block w-full rounded-md border border-border bg-background p-2"
                    >
                      <option value="above">Above</option>
                      <option value="same">Same level</option>
                      <option value="below">Below</option>
                    </select>
                  </label>
                )}
              </>
            )}
            <Button type="submit" disabled={pending}>
              {existingPerson ? "Connect people" : "Add relative"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={deleting && !!personId && !isRoot}
        onOpenChange={(open) => {
          if (!open && !pending) {
            setDeleting(false);
            onDialogClose();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {personName}?</DialogTitle>
            <DialogDescription>
              This removes {personName} and all connected relationships. Their
              events and facts will also be deleted.
            </DialogDescription>
          </DialogHeader>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => {
              if (!personId || isRoot) return;
              startTransition(async () => {
                try {
                  const result = await deletePerson(chartId, personId);
                  if (!result.success) {
                    toast.error(result.error);
                    return;
                  }
                  setDeleting(false);
                  onChanged();
                } catch {
                  toast.error("Could not delete the person.");
                }
              });
            }}
          >
            Delete person
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
