"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import {
  biographySchema,
  factSchema,
  lifeEventSchema,
  personDetailsSchema,
  personPhotoSchema,
  idSchema,
} from "@/lib/validations";
import type { ActionResult } from "@/types";

const ids = z.object({
  chartId: idSchema,
  personId: idSchema,
});
const date = (value: string | null | undefined) =>
  value ? new Date(`${value}T00:00:00.000Z`) : null;

export async function saveMemberPhoto(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = ids.extend({ photoData: personPhotoSchema }).safeParse(input);
  if (!parsed.success)
    return {
      success: false,
      error: "Choose a valid photo under the size limit.",
    };
  const { chartId, personId, photoData } = parsed.data;
  try {
    const result = await getPrisma().person.updateMany({
      where: { id: personId, chartId, chart: { userId } },
      data: { photoData },
    });
    if (!result.count) return { success: false, error: "Person not found." };
    revalidatePath(`/chart/${chartId}`);
    return { success: true, data: undefined };
  } catch (error) {
    // Prisma errors may include the image data. Log only diagnostic metadata.
    console.error("Could not save member photo", {
      name: error instanceof Error ? error.name : "Unknown error",
      code:
        error && typeof error === "object" && "code" in error
          ? error.code
          : undefined,
      stalePhotoField:
        error instanceof Error &&
        /Unknown argument [`'"]?photoData/.test(error.message),
    });
    return { success: false, error: "Could not save the photo." };
  }
}

export async function saveMemberDetails(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = ids.extend({ details: personDetailsSchema }).safeParse(input);
  if (!parsed.success)
    return { success: false, error: "Check the name and dates." };
  const { chartId, personId, details } = parsed.data;
  try {
    const result = await getPrisma().person.updateMany({
      where: { id: personId, chartId, chart: { userId } },
      data: {
        name: details.name,
        birthDate: date(details.birthDate),
        isLiving: details.isLiving,
        deathDate: details.isLiving ? null : date(details.deathDate),
      },
    });
    if (!result.count) return { success: false, error: "Person not found." };
    revalidatePath(`/chart/${chartId}`);
    return { success: true, data: undefined };
  } catch {
    return { success: false, error: "Could not save details." };
  }
}

export async function saveMemberStory(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = ids.extend({ story: biographySchema }).safeParse(input);
  if (!parsed.success) return { success: false, error: "Story is too long." };
  const { chartId, personId, story } = parsed.data;
  try {
    const result = await getPrisma().person.updateMany({
      where: { id: personId, chartId, chart: { userId } },
      data: { biography: story.biography || null },
    });
    if (!result.count) return { success: false, error: "Person not found." };
    revalidatePath(`/chart/${chartId}`);
    return { success: true, data: undefined };
  } catch {
    return { success: false, error: "Could not save story." };
  }
}

export async function saveMemberEvent(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = ids
    .extend({ eventId: idSchema.optional(), event: lifeEventSchema })
    .safeParse(input);
  if (!parsed.success)
    return { success: false, error: "Check the event details." };
  const { chartId, personId, eventId, event } = parsed.data;
  const person = { id: personId, chartId, chart: { userId } };
  try {
    const data = {
      title: event.title,
      date: date(event.date),
      description: event.description || null,
    };
    if (eventId) {
      const result = await getPrisma().lifeEvent.updateMany({
        where: { id: eventId, person },
        data,
      });
      if (!result.count) return { success: false, error: "Event not found." };
    } else
      await getPrisma().person.update({
        where: person,
        data: { lifeEvents: { create: data } },
      });
    revalidatePath(`/chart/${chartId}`);
    return { success: true, data: undefined };
  } catch {
    return { success: false, error: "Could not save event." };
  }
}

export async function deleteMemberEvent(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = ids.extend({ eventId: idSchema }).safeParse(input);
  if (!parsed.success) return { success: false, error: "Invalid event." };
  const { chartId, personId, eventId } = parsed.data;
  try {
    const result = await getPrisma().lifeEvent.deleteMany({
      where: {
        id: eventId,
        person: { id: personId, chartId, chart: { userId } },
      },
    });
    if (!result.count) return { success: false, error: "Event not found." };
    revalidatePath(`/chart/${chartId}`);
    return { success: true, data: undefined };
  } catch {
    return { success: false, error: "Could not delete event." };
  }
}

export async function saveMemberFact(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = ids
    .extend({ factId: idSchema.optional(), fact: factSchema })
    .safeParse(input);
  if (!parsed.success)
    return { success: false, error: "Enter a fact of up to 300 characters." };
  const { chartId, personId, factId, fact } = parsed.data;
  const person = { id: personId, chartId, chart: { userId } };
  try {
    if (factId) {
      const result = await getPrisma().fact.updateMany({
        where: { id: factId, person },
        data: { text: fact.text },
      });
      if (!result.count) return { success: false, error: "Fact not found." };
    } else
      await getPrisma().person.update({
        where: person,
        data: { facts: { create: { text: fact.text } } },
      });
    revalidatePath(`/chart/${chartId}`);
    return { success: true, data: undefined };
  } catch {
    return { success: false, error: "Could not save fact." };
  }
}

export async function deleteMemberFact(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = ids.extend({ factId: idSchema }).safeParse(input);
  if (!parsed.success) return { success: false, error: "Invalid fact." };
  const { chartId, personId, factId } = parsed.data;
  try {
    const result = await getPrisma().fact.deleteMany({
      where: {
        id: factId,
        person: { id: personId, chartId, chart: { userId } },
      },
    });
    if (!result.count) return { success: false, error: "Fact not found." };
    revalidatePath(`/chart/${chartId}`);
    return { success: true, data: undefined };
  } catch {
    return { success: false, error: "Could not delete fact." };
  }
}
