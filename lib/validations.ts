import { z } from "zod";

const nameSchema = z.string().trim().min(1, "Enter a name.").max(100);
const optionalDate = z.iso.date().nullish();
const optionalText = z.string().trim().max(2000).nullish();
export const idSchema = z.string().min(1).max(128);
export const positionSchema = z.object({
  chartId: idSchema,
  personId: idSchema,
  x: z.number().min(-1_000_000).max(1_000_000),
  y: z.number().min(-1_000_000).max(1_000_000),
});

export const renameChartSchema = z.object({ name: nameSchema });

export const createChartSchema = renameChartSchema.extend({
  rootName: nameSchema,
  description: optionalText,
});

export const relativeNameSchema = z.object({ name: nameSchema });

export const maxPersonPhotoLength = 128 * 1024;

export const personPhotoSchema = z
  .string()
  .max(maxPersonPhotoLength)
  .regex(
    /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/,
    "Upload a valid JPEG photo.",
  )
  .refine((photo) => {
    if (photo.length > maxPersonPhotoLength) return false;
    try {
      const bytes = atob(photo.slice("data:image/jpeg;base64,".length));
      return bytes.startsWith("\xff\xd8\xff") && bytes.endsWith("\xff\xd9");
    } catch {
      return false;
    }
  }, "Upload a valid JPEG photo.")
  .nullable();

export const customRelativeSchema = relativeNameSchema.extend({
  label: z.string().trim().min(1, "Enter a relationship label.").max(50),
  placement: z.enum(["above", "same", "below"]),
});

export const addRelativeInputSchema = z.object({
  chartId: idSchema,
  anchorId: idSchema,
  kind: z.enum(["Mother", "Father", "Sibling", "Spouse", "Child", "Custom"]),
  name: z.string(),
  existingPersonId: idSchema.optional(),
  label: z.string().nullish(),
  placement: z.enum(["above", "same", "below"]).nullish(),
});

export const personDetailsSchema = z
  .object({
    name: nameSchema,
    birthDate: optionalDate,
    isLiving: z.boolean(),
    deathDate: optionalDate,
  })
  .superRefine(({ birthDate, deathDate, isLiving }, ctx) => {
    const today = new Date().toISOString().slice(0, 10);

    if (birthDate && birthDate > today) {
      ctx.addIssue({
        code: "custom",
        path: ["birthDate"],
        message: "Birth date cannot be in the future.",
      });
    }
    if (deathDate && isLiving) {
      ctx.addIssue({
        code: "custom",
        path: ["deathDate"],
        message: "Only add a death date for someone who has passed away.",
      });
    }
    if (deathDate && deathDate > today) {
      ctx.addIssue({
        code: "custom",
        path: ["deathDate"],
        message: "Death date cannot be in the future.",
      });
    }
    if (birthDate && deathDate && deathDate < birthDate) {
      ctx.addIssue({
        code: "custom",
        path: ["deathDate"],
        message: "Death date cannot be before birth date.",
      });
    }
  });

export const lifeEventSchema = z.object({
  title: z.string().trim().min(1, "Enter an event title.").max(100),
  date: optionalDate,
  description: optionalText,
});

export const factSchema = z.object({
  text: z.string().trim().min(1, "Enter a fact.").max(300),
});

export const biographySchema = z.object({
  biography: z.string().trim().max(5000).nullish(),
});
