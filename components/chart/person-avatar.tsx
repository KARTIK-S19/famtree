import Image from "next/image";

export function PersonAvatar({
  name,
  photoData,
  size = 40,
}: {
  name: string;
  photoData?: string | null;
  size?: number;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 font-semibold text-primary"
      style={{ width: size, height: size }}
    >
      {photoData ? (
        <Image
          src={photoData}
          alt=""
          width={size}
          height={size}
          unoptimized
          draggable={false}
          className="size-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}
