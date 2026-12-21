import { PersonPhoto } from "@/components/person-photo";
import { cn } from "@/lib/utils";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

interface StaffAvatarProps {
  name: string;
  photoUrl?: string;
  className?: string;
}

/** The staff photo, or a square monogram in the brand coral until one is uploaded. */
export function StaffAvatar({ name, photoUrl, className }: StaffAvatarProps) {
  if (photoUrl) return <PersonPhoto url={photoUrl} className={cn("size-9", className)} />;
  return (
    <span aria-hidden className={cn("inline-flex size-9 shrink-0 items-center justify-center bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground", className)}>
      {initials(name)}
    </span>
  );
}
