"use client";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { EventFormValues } from "./event-schema";
import { SessionShareLink } from "./session-share-link";

type Visibility = EventFormValues["visibility"];

const HINT: Record<Visibility, string> = {
  draft: "Juodraštis svetainėje nerodomas.",
  public: "Rodomas svetainės tvarkaraštyje ir sąrašuose.",
  private: "Privataus renginio kalendoriuje rodoma tik data ir žyma „Privatus renginys“.",
  link: "Svetainės sąrašuose nerodomas: jį mato ir užsisako tik tie, kam nusiųsite nuorodą. Pirtys užimamos kaip per viešą seansą.",
};

interface EventVisibilityFieldProps {
  value: Visibility;
  onChange: (value: Visibility) => void;
  /** A sauna session can also be link-only; other events cannot. */
  sauna: boolean;
  /** The saved session's id when it is already link-only, to show its address; unset while creating. */
  sharedEventId?: string;
}

/** "Matomumas" select of the event dialog, plus the link-only session's address once saved. */
export function EventVisibilityField({ value, onChange, sauna, sharedEventId }: EventVisibilityFieldProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="visibility">Matomumas</Label>
        <Select value={value} onValueChange={(next) => onChange(next as Visibility)}>
          <SelectTrigger id="visibility" className="min-h-11 w-full" aria-describedby="visibility-hint">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="draft">Juodraštis</SelectItem>
            <SelectItem value="public">{sauna ? "Viešas seansas" : "Viešas renginys"}</SelectItem>
            {sauna ? <SelectItem value="link">Tik su nuoroda (draugams)</SelectItem> : null}
            <SelectItem value="private">Privatus renginys</SelectItem>
          </SelectContent>
        </Select>
        <p id="visibility-hint" className="text-xs text-muted-foreground">
          {HINT[value]}
          {value === "link" && !sharedEventId ? " Nuorodą galėsite nukopijuoti išsaugoję." : ""}
        </p>
      </div>
      {value === "link" && sharedEventId ? <SessionShareLink eventId={sharedEventId} /> : null}
    </div>
  );
}
