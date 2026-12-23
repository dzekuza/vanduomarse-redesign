import { PHOTO_SIZES, type PhotoSizeId } from "@/lib/community-wall";
import { cn } from "@/lib/utils";
import { SIZE_SHAPE } from "./wall-classes";

/** How much of the wall the photo takes. */
export function SizePicker({ value, onChange }: { value: PhotoSizeId; onChange: (size: PhotoSizeId) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm">Dydis sienoje</legend>
      <div className="flex flex-wrap gap-2">
        {PHOTO_SIZES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={cn("flex min-h-11 items-center gap-2 border px-3 text-sm", value === id ? "border-ink bg-ink text-foam" : "border-line hover:bg-ink/5")}
          >
            <span aria-hidden className={cn("border border-current", SIZE_SHAPE[id])} />
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
