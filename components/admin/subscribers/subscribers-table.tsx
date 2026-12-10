import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/admin/format";
import { subscriberSourceText, subscriberStatus, type Subscriber } from "@/lib/subscribers";

/** E-mail, source, signup time and status; below xl the rest stacks under the address (the admin sidebar leaves little width). */
export function SubscribersTable({ subscribers }: { subscribers: readonly Subscriber[] }) {
  return (
    <Card className="overflow-hidden p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">El. paštas</TableHead>
            <TableHead className="hidden xl:table-cell">Šaltinis</TableHead>
            <TableHead className="hidden xl:table-cell">Užsiprenumeravo</TableHead>
            <TableHead className="hidden pr-4 xl:table-cell">Būsena</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {subscribers.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="min-h-11 w-full max-w-0 py-3 pl-4">
                <a href={`mailto:${s.email}`} className="block truncate font-bold underline-offset-4 hover:underline">
                  {s.email}
                </a>
                {s.name ? <span className="block truncate text-xs text-muted-foreground">{s.name}</span> : null}
                <span className="mt-1 block text-xs whitespace-normal text-muted-foreground xl:hidden">
                  {subscriberSourceText(s)} · {formatDateTime(s.signedUpAt)}
                  {s.subscribed ? "" : ` · ${subscriberStatus(s)}`}
                </span>
              </TableCell>
              <TableCell className="hidden max-w-64 truncate xl:table-cell">{subscriberSourceText(s)}</TableCell>
              <TableCell className="hidden whitespace-nowrap text-muted-foreground xl:table-cell">{formatDateTime(s.signedUpAt)}</TableCell>
              <TableCell className="hidden pr-4 xl:table-cell">
                <Badge variant={s.subscribed ? "secondary" : "outline"}>{subscriberStatus(s)}</Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
