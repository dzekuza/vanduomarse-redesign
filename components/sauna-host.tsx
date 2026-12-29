import Link from "next/link";
import { PersonPhoto } from "@/components/person-photo";

interface SaunaHostProps {
  name: string;
  photoUrl?: string;
  bio?: string;
  /** The pirtininkas' own page, when they have a profile. */
  href?: string;
}

/** The pirtininkas of a session: photo beside the name (a link to their page), the description underneath. */
export function SaunaHost({ name, photoUrl, bio, href }: SaunaHostProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        {photoUrl ? <PersonPhoto url={photoUrl} className="size-14 rounded-full" /> : null}
        <div className="min-w-0 space-y-1">
          <p className="text-micro uppercase text-copy">Pirtininkas</p>
          {href ? (
            <Link href={href} className="-my-3 flex min-h-11 w-fit items-center text-sm font-bold underline underline-offset-4 wrap-anywhere hover:text-rust">{name}</Link>
          ) : (
            <p className="text-sm font-bold wrap-anywhere">{name}</p>
          )}
        </div>
      </div>
      {bio ? <p className="text-xs leading-relaxed whitespace-pre-line text-copy">{bio}</p> : null}
    </div>
  );
}
