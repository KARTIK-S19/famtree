"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { toast } from "sonner";
import { updatePersonPosition } from "@/actions/person-actions";
import type { PersonFlowNode } from "@/lib/flow-mappers";

type Point = PersonFlowNode["position"];
type Job = {
  saved: Point;
  latest?: Point;
  pending?: Point;
  revision: number;
  timer?: ReturnType<typeof setTimeout>;
  running: Promise<void>;
};

/** Save completed pointer drags and keyboard moves, in order per node. */
export function usePositionSaves(
  chartId: string,
  setNodes: Dispatch<SetStateAction<PersonFlowNode[]>>,
) {
  const [status, setStatus] = useState("Saved");
  const jobs = useRef(new Map<string, Job>());

  const flush = useCallback(() => {
    for (const [id, job] of jobs.current) {
      clearTimeout(job.timer);
      const position = job.pending;
      if (!position) continue;
      job.pending = undefined;
      const revision = job.revision;
      job.running = job.running.then(async () => {
        if (revision !== job.revision) return;
        try {
          const result = await updatePersonPosition({
            chartId,
            personId: id,
            ...position,
          });
          if (!result.success) throw new Error(result.error);
          job.saved = position;
          if (revision === job.revision) {
            job.latest = undefined;
            if (![...jobs.current.values()].some((item) => item.latest))
              setStatus("Saved");
          }
        } catch {
          if (revision !== job.revision) return;
          job.latest = undefined;
          setNodes((current) =>
            current.map((node) =>
              node.id === id ? { ...node, position: job.saved } : node,
            ),
          );
          setStatus("Save failed");
          toast.error("Could not save the position.");
        }
      });
    }
  }, [chartId, setNodes]);

  useEffect(() => () => flush(), [flush]);

  function schedule(id: string, position: Point, fallback: Point) {
    if (id.startsWith("pending-")) return;
    const job = jobs.current.get(id) ?? {
      saved: fallback,
      revision: 0,
      running: Promise.resolve(),
    };
    jobs.current.set(id, job);
    clearTimeout(job.timer);
    job.revision++;
    job.latest = job.pending = position;
    setStatus("Saving…");
    job.timer = setTimeout(flush, 250);
  }

  const localPosition = useCallback((id: string) => {
    const job = jobs.current.get(id);
    return job?.latest ?? job?.saved;
  }, []);

  return { status, schedule, flush, localPosition };
}
