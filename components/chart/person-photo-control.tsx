"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveMemberPhoto } from "@/actions/member-details-actions";
import { PersonAvatar } from "@/components/chart/person-avatar";
import { Button } from "@/components/ui/button";
import { maxPersonPhotoLength } from "@/lib/validations";

async function makeThumbnail(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP image.");
  }
  if (file.size > 10 * 1024 * 1024)
    throw new Error("Choose an image smaller than 10 MB.");

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 320;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process the image.");
    const side = Math.min(bitmap.width, bitmap.height);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 320, 320);
    ctx.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      320,
      320,
    );
    const photo = canvas.toDataURL("image/jpeg", 0.82);
    if (photo.length > maxPersonPhotoLength)
      throw new Error("Could not resize the photo. Choose a smaller image.");
    return photo;
  } finally {
    bitmap.close();
  }
}

export function PersonPhotoControl({
  chartId,
  personId,
  name,
  photoData,
  onChanged,
}: {
  chartId: string;
  personId: string;
  name: string;
  photoData: string | null;
  onChanged: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(photoData);
  const [pending, startTransition] = useTransition();

  function save(file: File | null) {
    startTransition(async () => {
      try {
        const nextPhoto = file ? await makeThumbnail(file) : null;
        const result = await saveMemberPhoto({
          chartId,
          personId,
          photoData: nextPhoto,
        });
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        setPhoto(nextPhoto);
        onChanged();
        toast.success(nextPhoto ? "Photo saved." : "Photo removed.");
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Could not save the photo.",
        );
      }
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <PersonAvatar name={name} photoData={photo} size={64} />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => input.current?.click()}
          >
            {photo ? "Change photo" : "Add photo"}
          </Button>
          {photo && (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Remove ${name}'s photo?`)) save(null);
              }}
            >
              Remove
            </Button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          aria-label="Choose profile photo"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) save(file);
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground" role="status">
        {pending ? "Saving photo..." : "JPG, PNG, or WebP, up to 10 MB"}
      </p>
    </div>
  );
}
