"use server";

import { revalidatePath } from "next/cache";
import { ensureUser, requireUserId } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import {
  createChartSchema,
  idSchema,
  renameChartSchema,
} from "@/lib/validations";
import type { ActionResult } from "@/types";

export async function createChart(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const userId = await requireUserId();
  const parsed = createChartSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, error: "Enter a tree name and your name." };
  try {
    await ensureUser();
    const chart = await getPrisma().chart.create({
      data: {
        userId,
        name: parsed.data.name,
        description: parsed.data.description,
        people: { create: { name: parsed.data.rootName, isRoot: true } },
      },
      select: { id: true },
    });
    revalidatePath("/dashboard");
    return { success: true, data: chart };
  } catch (error) {
    console.error("Could not create tree", error);
    return {
      success: false,
      error: "Could not create the tree. Please try again.",
    };
  }
}

export async function renameChart(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!idSchema.safeParse(id).success)
    return { success: false, error: "Invalid tree." };
  const parsed = renameChartSchema.safeParse(input);
  if (!parsed.success)
    return {
      success: false,
      error: "Enter a tree name of up to 100 characters.",
    };
  try {
    const result = await getPrisma().chart.updateMany({
      where: { id, userId },
      data: parsed.data,
    });
    if (!result.count) return { success: false, error: "Tree not found." };
    revalidatePath("/dashboard");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Could not rename tree", error);
    return {
      success: false,
      error: "Could not rename the tree. Please try again.",
    };
  }
}

export async function deleteChart(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!idSchema.safeParse(id).success)
    return { success: false, error: "Invalid tree." };
  try {
    const result = await getPrisma().chart.deleteMany({
      where: { id, userId },
    });
    if (!result.count) return { success: false, error: "Tree not found." };
    revalidatePath("/dashboard");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("Could not delete tree", error);
    return {
      success: false,
      error: "Could not delete the tree. Please try again.",
    };
  }
}
