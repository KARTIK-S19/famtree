"use server";

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth";
import { getNewNodePosition } from "@/lib/layout";
import { getPrisma } from "@/lib/prisma";
import {
  addRelativeInputSchema,
  customRelativeSchema,
  idSchema,
  relativeNameSchema,
} from "@/lib/validations";
import type { ActionResult } from "@/types";

export async function addRelative(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = addRelativeInputSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, error: "Invalid relative details." };
  const { chartId, anchorId, kind, existingPersonId } = parsed.data;
  if (existingPersonId === anchorId)
    return {
      success: false,
      error: "A person cannot be related to themselves.",
    };
  const details =
    kind === "Custom"
      ? customRelativeSchema.safeParse({
          name: parsed.data.name,
          label: parsed.data.label,
          placement: parsed.data.placement,
        })
      : relativeNameSchema.safeParse({ name: parsed.data.name });
  if (!details.success)
    return { success: false, error: "Enter a valid name and relationship." };

  try {
    const prisma = getPrisma();
    const result = await prisma.$transaction(
      async (tx) => {
        const anchor = await tx.person.findFirst({
          where: { id: anchorId, chartId, chart: { userId } },
        });
        if (!anchor) return "Person not found.";
        if (kind === "Mother" || kind === "Father") {
          const existing = await tx.relationship.findFirst({
            where: {
              chartId,
              targetId: anchorId,
              type: "PARENT_CHILD",
              label: kind,
            },
          });
          if (existing)
            return `A ${kind.toLowerCase()} already exists for this person.`;
        }
        const parent = kind === "Mother" || kind === "Father";
        const type =
          parent || kind === "Child"
            ? "PARENT_CHILD"
            : kind === "Custom"
              ? "CUSTOM"
              : kind === "Sibling"
                ? "SIBLING"
                : "SPOUSE";
        const label = kind === "Custom" ? parsed.data.label!.trim() : kind;
        if (existingPersonId) {
          const relative = await tx.person.findFirst({
            where: { id: existingPersonId, chartId, chart: { userId } },
          });
          if (!relative) return "Relative not found.";
          const sourceId = parent ? relative.id : anchorId;
          const targetId = parent ? anchorId : relative.id;
          const existing = await tx.relationship.findFirst({
            where: {
              chartId,
              type,
              OR: [
                { sourceId, targetId },
                { sourceId: targetId, targetId: sourceId },
              ],
            },
          });
          if (existing)
            return "These people already have this type of relationship.";
          await tx.relationship.create({
            data: { chartId, sourceId, targetId, type, label },
          });
          return null;
        }
        const people = await tx.person.findMany({
          where: { chartId },
          select: { positionX: true, positionY: true },
        });
        const position = getNewNodePosition(
          { x: anchor.positionX, y: anchor.positionY },
          people.map((person) => ({
            x: person.positionX,
            y: person.positionY,
          })),
          kind === "Custom" ? parsed.data.placement! : kind,
        );
        const person = await tx.person.create({
          data: {
            chartId,
            name: details.data.name,
            positionX: position.x,
            positionY: position.y,
          },
        });
        await tx.relationship.create({
          data: {
            chartId,
            sourceId: parent ? person.id : anchorId,
            targetId: parent ? anchorId : person.id,
            type,
            label,
          },
        });
        return null;
      },
      { isolationLevel: "Serializable" },
    );
    if (result) return { success: false, error: result };
    revalidatePath(`/chart/${chartId}`);
    revalidatePath("/dashboard");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Could not add relative", error);
    return {
      success: false,
      error: "Could not add the relative. Please try again.",
    };
  }
}

export async function deletePerson(
  chartId: string,
  personId: string,
): Promise<ActionResult> {
  const userId = await requireUserId();
  if (
    !idSchema.safeParse(chartId).success ||
    !idSchema.safeParse(personId).success
  )
    return { success: false, error: "Invalid person." };
  try {
    const result = await getPrisma().person.deleteMany({
      where: { id: personId, chartId, isRoot: false, chart: { userId } },
    });
    if (!result.count)
      return {
        success: false,
        error: "Person not found or cannot be deleted.",
      };
    revalidatePath(`/chart/${chartId}`);
    revalidatePath("/dashboard");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Could not delete person", error);
    return {
      success: false,
      error: "Could not delete the person. Please try again.",
    };
  }
}
