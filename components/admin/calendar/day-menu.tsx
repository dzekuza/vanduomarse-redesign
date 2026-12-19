"use client";

import { BuildingsIcon, CalendarBlankIcon, CalendarPlusIcon, FireIcon, PersonSimpleSnowboardIcon, PlusIcon } from "@phosphor-icons/react";
import { createContext, useContext, type ReactNode } from "react";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from "@/components/ui/context-menu";

/** What the day menu can start on a given day. */
export type DayAction = "booking" | "erdves" | "seansas" | "renginys" | "treniruote";

const ALL_ACTIONS: readonly DayAction[] = ["booking", "erdves", "seansas", "renginys"];

const DayActionsContext = createContext<readonly DayAction[]>(ALL_ACTIONS);

/** Limits what every `DayMenu` below it offers (a Pirtininkas may only start a sauna session). */
export const DayActionsProvider = DayActionsContext.Provider;

interface DayMenuProps {
  day: string;
  onSelect: (day: string) => void;
  onCreate: (action: DayAction, day: string) => void;
  /** One element; it becomes the right-click / long-press target. */
  children: ReactNode;
}

/** Quick actions for a day, shared by the month cell, the week column and the day view (same idea as the sauna calendar's cell menu). */
export function DayMenu({ day, onSelect, onCreate, children }: DayMenuProps) {
  const allowed = useContext(DayActionsContext);
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent>
        {allowed.includes("booking") ? (
          <ContextMenuItem onSelect={() => onCreate("booking", day)}>
            <PlusIcon /> Nauja rezervacija šią dieną
          </ContextMenuItem>
        ) : null}
        {allowed.includes("erdves") ? (
          <ContextMenuItem onSelect={() => onCreate("erdves", day)}>
            <BuildingsIcon /> Nauja erdvių rezervacija
          </ContextMenuItem>
        ) : null}
        {allowed.includes("seansas") ? (
          <ContextMenuItem onSelect={() => onCreate("seansas", day)}>
            <FireIcon /> Naujas pirties seansas
          </ContextMenuItem>
        ) : null}
        {allowed.includes("treniruote") ? (
          <ContextMenuItem onSelect={() => onCreate("treniruote", day)}>
            <PersonSimpleSnowboardIcon /> Nauja grupinė treniruotė
          </ContextMenuItem>
        ) : null}
        {allowed.includes("renginys") ? (
          <ContextMenuItem onSelect={() => onCreate("renginys", day)}>
            <CalendarPlusIcon /> Naujas renginys
          </ContextMenuItem>
        ) : null}
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={() => onSelect(day)}>
          <CalendarBlankIcon /> Pasirinkti dieną
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
