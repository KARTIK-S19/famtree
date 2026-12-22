"use server";

import { positionSchema } from "@/lib/validations";
import { requireUserId } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import type { ActionResult } from "@/types";

export async function updatePersonPosition(
  input: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = positionSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "Invalid position." };
  const { chartId, personId, x, y } = parsed.data;
  try {
    const result = await getPrisma().person.updateMany({
      where: { id: personId, chartId, chart: { userId } },
      data: { positionX: x, positionY: y },
    });
    if (!result.count) return { success: false, error: "Person not found." };
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Could not save person position", error);
    return { success: false, error: "Could not save the position." };
  }
}
