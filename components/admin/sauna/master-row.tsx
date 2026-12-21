"use client";

import { DotsThreeIcon } from "@phosphor-icons/react";
import { StaffAvatar } from "../staff-avatar";
import type { SaunaMaster } from "@/lib/sauna-masters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface MasterRowProps {
  master: SaunaMaster;
  /** Belongs to a staff account. */
  linked: boolean;
  onEdit: () => void;
  /** Only a record without an account can be deleted. */
  onDelete?: () => void;
}

/** One pirtininkas: photo, name, price per booking and shortest hourly session; edit and delete in the menu. */
export function MasterRow({ master: m, linked, onEdit, onDelete }: MasterRowProps) {
  return (
    <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <StaffAvatar name={m.name} photoUrl={m.photoUrl} className="size-10" />
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium break-words ${m.active ? "" : "text-muted-foreground line-through"}`}>{m.name}</p>
        {m.description ? <p className="truncate text-xs text-muted-foreground">{m.description}</p> : null}
        <p className="text-xs text-muted-foreground">
          <span className="font-bold text-foreground tabular-nums">{m.price} €</span> už rezervaciją · nuo {m.minHours} val.
        </p>
        {linked ? null : <Badge variant="outline">Be paskyros</Badge>}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Veiksmai: ${m.name}`}>
            <DotsThreeIcon size={20} weight="bold" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onEdit}>Redaguoti</DropdownMenuItem>
          {onDelete ? (
            <DropdownMenuItem className="text-destructive" onSelect={onDelete}>
              Ištrinti
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
