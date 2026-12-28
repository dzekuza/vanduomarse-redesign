"use client";

import { CaretLeftIcon, CaretRightIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { ContactsTable } from "./contacts-table";
import { OmnisendStatus } from "./omnisend-status";
import { useOmnisend } from "./use-omnisend";
import { listOmnisendContacts } from "@/app/admin/omnisend-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Every Omnisend contact, a page at a time: the list is too long to load whole, and its API searches by exact e-mail only. */
export function ContactsPanel() {
  const [query, setQuery] = useState("");
  const [email, setEmail] = useState("");
  // The cursors that led to the current page, so "previous" can step back.
  const [cursors, setCursors] = useState<string[]>([]);
  const after = cursors.at(-1);
  const { data, error } = useOmnisend(`${email}|${after ?? ""}`, () => listOmnisendContacts({ after, email: email || undefined }));

  function search(value: string) {
    setEmail(value.trim());
    setCursors([]);
  }

  return (
    <div className="space-y-4">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          search(query);
        }}
      >
        <Input
          type="search"
          aria-label="Ieškoti pagal el. paštą"
          placeholder="Visas el. pašto adresas"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!e.target.value) search("");
          }}
          className="min-h-11 w-full sm:w-72"
        />
        <Button type="submit" variant="outline" className="min-h-11">
          <MagnifyingGlassIcon size={18} aria-hidden />
          Ieškoti
        </Button>
      </form>

      {!data ? (
        <OmnisendStatus error={error} />
      ) : data.contacts.length === 0 ? (
        <p className="py-12 text-center text-sm font-bold">Kontaktų nėra</p>
      ) : (
        <ContactsTable contacts={data.contacts} />
      )}

      {cursors.length > 0 || data?.next ? (
        <div className="flex items-center justify-between gap-3 pt-2">
          <Button variant="outline" size="icon" className="min-h-11 min-w-11" aria-label="Ankstesnis puslapis" disabled={cursors.length === 0} onClick={() => setCursors(cursors.slice(0, -1))}>
            <CaretLeftIcon size={18} />
          </Button>
          <p className="text-sm text-muted-foreground">{cursors.length + 1} puslapis</p>
          <Button variant="outline" size="icon" className="min-h-11 min-w-11" aria-label="Kitas puslapis" disabled={!data?.next} onClick={() => data?.next && setCursors([...cursors, data.next])}>
            <CaretRightIcon size={18} />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
