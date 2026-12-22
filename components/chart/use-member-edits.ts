"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  saveMemberDetails,
  saveMemberStory,
} from "@/actions/member-details-actions";
import { biographySchema, personDetailsSchema } from "@/lib/validations";
import type { ActionResult } from "@/types";

export interface DetailFields {
  name: string;
  birthDate: string;
  isLiving: boolean;
  deathDate: string;
}

export interface MemberDraft {
  details?: DetailFields;
  preview?: DetailFields;
  story?: string;
  detailsStatus?: string;
  storyStatus?: string;
}

type Field = "details" | "story";
type Job = {
  revision: number;
  timer?: ReturnType<typeof setTimeout>;
  next?: () => Promise<void>;
  running: Promise<void>;
};

/** Keep the save queue at canvas level so closing the sidebar never drops edits. */
export function useMemberEdits(chartId: string, onChanged: () => void) {
  const [drafts, setDrafts] = useState<Record<string, MemberDraft>>({});
  const jobs = useRef(new Map<string, Job>());

  const patch = useCallback((id: string, value: Partial<MemberDraft>) => {
    setDrafts((current) => ({
      ...current,
      [id]: { ...current[id], ...value },
    }));
  }, []);

  const flush = useCallback((key?: string) => {
    for (const [id, job] of jobs.current) {
      if (key && !id.startsWith(`${key}:`)) continue;
      clearTimeout(job.timer);
      const next = job.next;
      job.next = undefined;
      if (next) job.running = job.running.then(next);
    }
  }, []);

  useEffect(() => () => flush(), [flush]);

  function schedule(
    id: string,
    field: Field,
    save: (() => Promise<ActionResult>) | null,
  ) {
    const key = `${id}:${field}`;
    const job = jobs.current.get(key) ?? {
      revision: 0,
      running: Promise.resolve(),
    };
    jobs.current.set(key, job);
    clearTimeout(job.timer);
    job.next = undefined;
    const revision = ++job.revision;
    if (!save) return;
    const statusKey = field === "details" ? "detailsStatus" : "storyStatus";
    job.next = async () => {
      if (revision !== job.revision) return;
      try {
        const result = await save();
        if (!result.success) throw new Error(result.error);
        if (revision === job.revision) patch(id, { [statusKey]: "Saved" });
        onChanged();
      } catch {
        if (revision !== job.revision) return;
        patch(id, {
          [statusKey]: "Save failed. Edit to retry.",
          ...(field === "details" ? { preview: undefined } : {}),
        });
        toast.error("Could not save the change. Please try again.");
      }
    };
    job.timer = setTimeout(() => flush(id), 700);
  }

  function editDetails(id: string, details: DetailFields) {
    const parsed = personDetailsSchema.safeParse({
      ...details,
      birthDate: details.birthDate || null,
      deathDate: details.isLiving ? null : details.deathDate || null,
    });
    if (!parsed.success) {
      patch(id, {
        details,
        detailsStatus: parsed.error.issues[0].message,
        preview: undefined,
      });
      schedule(id, "details", null);
      return;
    }
    const preview = { ...details, name: parsed.data.name };
    patch(id, { details, preview, detailsStatus: "Saving…" });
    schedule(id, "details", () =>
      saveMemberDetails({ chartId, personId: id, details: parsed.data }),
    );
  }

  function editStory(id: string, story: string) {
    const parsed = biographySchema.safeParse({ biography: story });
    if (!parsed.success) {
      patch(id, {
        story,
        storyStatus: "Story must be 5000 characters or fewer.",
      });
      schedule(id, "story", null);
      return;
    }
    patch(id, { story, storyStatus: "Saving…" });
    schedule(id, "story", () =>
      saveMemberStory({ chartId, personId: id, story: parsed.data }),
    );
  }

  return { drafts, editDetails, editStory, flush };
}
