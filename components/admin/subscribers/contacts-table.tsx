import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/admin/format";
import type { ContactRow } from "@/lib/omnisend-contact-list";

const channels = (c: ContactRow) => [c.emailSubscribed ? "El. paštas" : null, c.smsSubscribed ? "SMS" : null].filter((x) => x !== null);

function Channels({ contact }: { contact: ContactRow }) {
  const list = channels(contact);
  if (!list.length) return <span className="text-muted-foreground">Neprenumeruoja</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {list.map((name) => (
        <Badge key={name} variant="secondary">
          {name}
        </Badge>
      ))}
    </span>
  );
}

/** Address, phone, subscribed channels and date added; below xl the rest stacks under the address. */
export function ContactsTable({ contacts }: { contacts: readonly ContactRow[] }) {
  return (
    <Card className="overflow-hidden p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Kontaktas</TableHead>
            <TableHead className="hidden xl:table-cell">Telefonas</TableHead>
            <TableHead className="hidden xl:table-cell">Prenumeruoja</TableHead>
            <TableHead className="hidden pr-4 xl:table-cell">Pridėtas</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contacts.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="min-h-11 w-full max-w-0 py-3 pl-4">
                <span className="block truncate font-bold">{c.email || c.phone || "Nėra kontaktų"}</span>
                {c.name ? <span className="block truncate text-xs text-muted-foreground">{c.name}</span> : null}
                <span className="mt-1 block text-xs whitespace-normal text-muted-foreground xl:hidden">
                  {[c.email ? c.phone : "", channels(c).join(", ") || "Neprenumeruoja", formatDateTime(c.addedAt)].filter(Boolean).join(" · ")}
                </span>
              </TableCell>
              <TableCell className="hidden whitespace-nowrap xl:table-cell">{c.phone || "-"}</TableCell>
              <TableCell className="hidden xl:table-cell">
                <Channels contact={c} />
              </TableCell>
              <TableCell className="hidden pr-4 whitespace-nowrap text-muted-foreground xl:table-cell">{formatDateTime(c.addedAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
