"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import {
  deleteMemberEvent,
  deleteMemberFact,
  saveMemberEvent,
  saveMemberFact,
} from "@/actions/member-details-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PersonPhotoControl } from "@/components/chart/person-photo-control";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  factSchema,
  lifeEventSchema,
  personDetailsSchema,
} from "@/lib/validations";
import type {
  MemberDraft,
  DetailFields,
} from "@/components/chart/use-member-edits";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

export interface MemberDetails {
  id: string;
  name: string;
  photoData: string | null;
  birthDate: string;
  isLiving: boolean;
  deathDate: string;
  biography: string;
  events: { id: string; title: string; date: string; description: string }[];
  facts: { id: string; text: string }[];
}

type Tab = "Details" | "Events" | "Facts" | "Story";
const mobileQuery = "(max-width: 767px)";
function subscribeMobile(callback: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function MemberSidebar({
  chartId,
  member,
  onClose,
  onChanged,
  draft,
  onEditDetails,
  onEditStory,
  onDelete,
}: {
  chartId: string;
  member: MemberDetails | null;
  onClose: () => void;
  onChanged: () => void;
  draft?: MemberDraft;
  onEditDetails: (details: DetailFields) => void;
  onEditStory: (story: string) => void;
  onDelete?: () => void;
}) {
  const [tab, setTab] = useState<Tab>("Details");
  const mobile = useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(mobileQuery).matches,
    () => false,
  );
  const details = draft?.details ?? {
    name: member?.name ?? "",
    birthDate: member?.birthDate ?? "",
    isLiving: member?.isLiving ?? true,
    deathDate: member?.deathDate ?? "",
  };
  const story = draft?.story ?? member?.biography ?? "";
  const status =
    (tab === "Story" ? draft?.storyStatus : draft?.detailsStatus) ?? "Saved";
  const validation = personDetailsSchema.safeParse({
    ...details,
    birthDate: details.birthDate || null,
    deathDate: details.deathDate || null,
  });
  const invalid = (field: keyof DetailFields) =>
    !validation.success &&
    validation.error.issues.some((issue) => issue.path[0] === field);
  const [pending, startTransition] = useTransition();
  const [editingEvent, setEditingEvent] = useState<string | null>(null);
  const [editingFact, setEditingFact] = useState<string | null>(null);

  function submit(
    call: () => Promise<{ success: boolean; error?: string }>,
    done: () => void,
  ) {
    startTransition(async () => {
      try {
        const result = await call();
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        done();
        onChanged();
      } catch {
        toast.error("Could not save the change.");
      }
    });
  }

  return (
    <Sheet
      modal={mobile}
      open={Boolean(member)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        showOverlay={mobile}
        side={mobile ? "bottom" : "right"}
        className={
          mobile
            ? "max-h-[85dvh] data-[side=bottom]:h-[85dvh] w-full overflow-hidden rounded-t-2xl bg-surface"
            : "w-full max-w-[380px] overflow-hidden bg-surface data-[side=right]:top-28 data-[side=right]:h-auto"
        }
        onInteractOutside={(event) => {
          if (!mobile) event.preventDefault();
        }}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <SheetHeader className="shrink-0 border-b border-border pr-12">
          {mobile && (
            <div
              className="mx-auto mb-2 h-1 w-10 rounded-full bg-muted-foreground/50"
              aria-hidden="true"
            />
          )}
          <SheetTitle className="truncate font-serif text-2xl">
            {details.name || "Person"}
          </SheetTitle>
          <SheetDescription>Member profile and life history</SheetDescription>
          {onDelete && (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="mt-2 self-start"
              onClick={onDelete}
            >
              Delete person
            </Button>
          )}
        </SheetHeader>
        {member && (
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as Tab)}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-6"
          >
            <TabsList
              className="grid h-10 w-full grid-cols-4"
              aria-label="Person details"
            >
              {(["Details", "Events", "Facts", "Story"] as const).map(
                (item) => (
                  <TabsTrigger key={item} value={item}>
                    {item}
                  </TabsTrigger>
                ),
              )}
            </TabsList>
            {(tab === "Details" || tab === "Story") && (
              <p
                role="status"
                className={`text-xs font-medium ${status === "Saved" ? "text-primary" : status.startsWith("Saving") ? "text-muted-foreground" : "text-destructive"}`}
              >
                {status}
              </p>
            )}
            {tab === "Details" && (
              <TabsContent value="Details" className="space-y-4">
                <PersonPhotoControl
                  chartId={chartId}
                  personId={member.id}
                  name={details.name}
                  photoData={member.photoData}
                  onChanged={onChanged}
                />
                <label className="block space-y-1 text-sm">
                  Name
                  <Input
                    value={details.name}
                    maxLength={100}
                    aria-invalid={invalid("name")}
                    onChange={(e) =>
                      onEditDetails({ ...details, name: e.target.value })
                    }
                  />
                </label>
                <label className="block space-y-1 text-sm">
                  Birth date
                  <Input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    aria-invalid={invalid("birthDate")}
                    value={details.birthDate}
                    onChange={(e) =>
                      onEditDetails({ ...details, birthDate: e.target.value })
                    }
                  />
                </label>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Life status</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {[true, false].map((living) => (
                      <Button
                        key={String(living)}
                        type="button"
                        aria-pressed={details.isLiving === living}
                        variant={
                          details.isLiving === living ? "default" : "outline"
                        }
                        onClick={() =>
                          onEditDetails({
                            ...details,
                            isLiving: living,
                            deathDate: living ? "" : details.deathDate,
                          })
                        }
                      >
                        {living ? "Living" : "Passed away"}
                      </Button>
                    ))}
                  </div>
                </fieldset>
                {!details.isLiving && (
                  <label className="block space-y-1 text-sm">
                    Death date
                    <Input
                      type="date"
                      min={details.birthDate || undefined}
                      max={new Date().toISOString().slice(0, 10)}
                      aria-invalid={invalid("deathDate")}
                      value={details.deathDate}
                      onChange={(e) =>
                        onEditDetails({ ...details, deathDate: e.target.value })
                      }
                    />
                  </label>
                )}
              </TabsContent>
            )}
            {tab === "Story" && (
              <TabsContent value="Story" className="space-y-2">
                <Textarea
                  value={story}
                  maxLength={5000}
                  rows={10}
                  aria-label="Life story"
                  onChange={(e) => onEditStory(e.target.value)}
                />
                <p className="text-right text-xs text-muted-foreground">
                  {story.length}/5000
                </p>
              </TabsContent>
            )}
            {tab === "Events" && (
              <TabsContent value="Events" className="space-y-4">
                {!member.events.length && (
                  <p className="text-sm text-muted-foreground">
                    No life events yet.
                  </p>
                )}
                {member.events
                  .slice()
                  .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
                  .map((event) => (
                    <div
                      key={event.id}
                      className="rounded-lg border border-border p-3"
                    >
                      <p className="font-medium">{event.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {event.date}
                      </p>
                      <p className="text-sm">{event.description}</p>
                      <div className="mt-2 flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingEvent(event.id)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={pending}
                          onClick={() => {
                            if (confirm(`Delete ${event.title}?`))
                              submit(
                                () =>
                                  deleteMemberEvent({
                                    chartId,
                                    personId: member.id,
                                    eventId: event.id,
                                  }),
                                () => {},
                              );
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                      {editingEvent === event.id && (
                        <EventForm
                          initial={event}
                          pending={pending}
                          onCancel={() => setEditingEvent(null)}
                          onSave={(value, done) =>
                            submit(
                              () =>
                                saveMemberEvent({
                                  chartId,
                                  personId: member.id,
                                  eventId: event.id,
                                  event: value,
                                }),
                              () => {
                                done();
                                setEditingEvent(null);
                              },
                            )
                          }
                        />
                      )}
                    </div>
                  ))}
                <EventForm
                  key={member.id}
                  pending={pending}
                  onSave={(value, done) =>
                    submit(
                      () =>
                        saveMemberEvent({
                          chartId,
                          personId: member.id,
                          event: value,
                        }),
                      done,
                    )
                  }
                />
              </TabsContent>
            )}
            {tab === "Facts" && (
              <TabsContent value="Facts" className="space-y-4">
                {!member.facts.length && (
                  <p className="text-sm text-muted-foreground">No facts yet.</p>
                )}
                {member.facts.map((fact) => (
                  <div
                    key={fact.id}
                    className="rounded-lg border border-border p-3"
                  >
                    <p>{fact.text}</p>
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingFact(fact.id)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={pending}
                        onClick={() => {
                          if (confirm("Delete this fact?"))
                            submit(
                              () =>
                                deleteMemberFact({
                                  chartId,
                                  personId: member.id,
                                  factId: fact.id,
                                }),
                              () => {},
                            );
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                    {editingFact === fact.id && (
                      <FactForm
                        initial={fact.text}
                        pending={pending}
                        onSave={(text, done) =>
                          submit(
                            () =>
                              saveMemberFact({
                                chartId,
                                personId: member.id,
                                factId: fact.id,
                                fact: { text },
                              }),
                            () => {
                              done();
                              setEditingFact(null);
                            },
                          )
                        }
                      />
                    )}
                  </div>
                ))}
                <FactForm
                  key={member.id}
                  pending={pending}
                  onSave={(text, done) =>
                    submit(
                      () =>
                        saveMemberFact({
                          chartId,
                          personId: member.id,
                          fact: { text },
                        }),
                      done,
                    )
                  }
                />
              </TabsContent>
            )}
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}

function EventForm({
  initial,
  pending,
  onCancel,
  onSave,
}: {
  initial?: { title: string; date: string; description: string };
  pending: boolean;
  onCancel?: () => void;
  onSave: (
    value: {
      title: string;
      date: string | null;
      description: string;
    },
    done: () => void,
  ) => void;
}) {
  return (
    <form
      className="mt-3 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        const element = e.currentTarget;
        const form = new FormData(element);
        const value = {
          title: String(form.get("title") || ""),
          date: String(form.get("date") || "") || null,
          description: String(form.get("description") || ""),
        };
        const parsed = lifeEventSchema.safeParse(value);
        if (!parsed.success) {
          toast.error(parsed.error.issues[0].message);
          return;
        }
        onSave(value, () => {
          if (!initial) element.reset();
        });
      }}
    >
      <Input
        name="title"
        aria-label="Event title"
        placeholder="Event title"
        defaultValue={initial?.title}
        maxLength={100}
        required
      />
      <Input
        name="date"
        aria-label="Event date"
        type="date"
        defaultValue={initial?.date}
      />
      <Textarea
        name="description"
        aria-label="Event description"
        maxLength={2000}
        placeholder="Description"
        defaultValue={initial?.description}
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {initial ? "Update event" : "Add event"}
        </Button>
        {onCancel && (
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

function FactForm({
  initial,
  pending,
  onSave,
}: {
  initial?: string;
  pending: boolean;
  onSave: (text: string, done: () => void) => void;
}) {
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const element = e.currentTarget;
        const value = String(new FormData(element).get("text") || "");
        const parsed = factSchema.safeParse({ text: value });
        if (!parsed.success) {
          toast.error(parsed.error.issues[0].message);
          return;
        }
        onSave(parsed.data.text, () => {
          if (!initial) element.reset();
        });
      }}
    >
      <Input
        name="text"
        aria-label="Family fact"
        placeholder="Add a fact"
        defaultValue={initial}
        maxLength={300}
        required
      />
      <Button type="submit" size="sm" disabled={pending}>
        {initial ? "Update" : "Add"}
      </Button>
    </form>
  );
}
