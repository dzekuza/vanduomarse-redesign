import Image from "next/image";
import { cn } from "@/lib/utils";

interface PersonPhotoProps {
  url: string;
  /** Empty when the name stands next to the photo. */
  alt?: string;
  className?: string;
}

/** Square profile photo of a staff member or pirtininkas. */
export function PersonPhoto({ url, alt = "", className }: PersonPhotoProps) {
  return (
    <span className={cn("relative inline-block size-10 shrink-0 overflow-hidden bg-muted", className)}>
      <Image src={url} alt={alt} fill sizes="96px" className="object-cover" />
    </span>
  );
}
