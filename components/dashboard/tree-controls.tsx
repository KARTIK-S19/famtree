"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { createChart, deleteChart, renameChart } from "@/actions/chart-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function CreateTreeButton({ label = "New Tree" }: { label?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden="true" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a family tree</DialogTitle>
          <DialogDescription>
            Start with yourself as the first person.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            startTransition(async () => {
              try {
                const result = await createChart({
                  name: data.get("name"),
                  rootName: data.get("rootName"),
                });
                if (!result.success) {
                  toast.error(result.error);
                  return;
                }
                setOpen(false);
                router.push(`/chart/${result.data.id}`);
              } catch {
                toast.error("Could not create the tree. Please try again.");
              }
            });
          }}
        >
          <label className="block space-y-1 text-sm">
            Tree name
            <Input name="name" maxLength={100} required />
          </label>
          <label className="block space-y-1 text-sm">
            Your name
            <Input name="rootName" maxLength={100} required />
          </label>
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create tree"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TreeMenu({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"rename" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setMode("rename")}>
          Rename
        </Button>
        <Button variant="outline" size="sm" onClick={() => setMode("delete")}>
          Delete
        </Button>
      </div>
      <Dialog
        open={mode !== null}
        onOpenChange={(open) => {
          if (!open) setMode(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {mode === "delete" ? `Delete ${name}?` : "Rename tree"}
            </DialogTitle>
            <DialogDescription>
              {mode === "delete"
                ? "This deletes the tree, its people, relationships, events, and facts."
                : "Choose a new name for this tree."}
            </DialogDescription>
          </DialogHeader>
          {mode === "rename" ? (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                startTransition(async () => {
                  try {
                    const result = await renameChart(id, {
                      name: data.get("name"),
                    });
                    if (!result.success) {
                      toast.error(result.error);
                      return;
                    }
                    setMode(null);
                    router.refresh();
                  } catch {
                    toast.error("Could not rename the tree.");
                  }
                });
              }}
            >
              <Input
                name="name"
                aria-label="Tree name"
                defaultValue={name}
                maxLength={100}
                required
              />
              <Button type="submit" disabled={pending}>
                Save name
              </Button>
            </form>
          ) : (
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  try {
                    const result = await deleteChart(id);
                    if (!result.success) {
                      toast.error(result.error);
                      return;
                    }
                    setMode(null);
                    router.refresh();
                  } catch {
                    toast.error("Could not delete the tree.");
                  }
                })
              }
            >
              Delete tree
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
