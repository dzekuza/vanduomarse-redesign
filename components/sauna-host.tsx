import { PersonPhoto } from "@/components/person-photo";

interface SaunaHostProps {
  name: string;
  photoUrl?: string;
  bio?: string;
}

/** The pirtininkas of a session or booking: photo, name and their description. */
export function SaunaHost({ name, photoUrl, bio }: SaunaHostProps) {
  return (
    <div className="flex items-start gap-3">
      {photoUrl ? <PersonPhoto url={photoUrl} className="size-14" /> : null}
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-bold">Pirtininkas · {name}</p>
        {bio ? <p className="text-xs leading-relaxed whitespace-pre-line text-copy">{bio}</p> : null}
      </div>
    </div>
  );
}
