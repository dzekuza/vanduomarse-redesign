import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface RankingRow {
  key: string;
  /** The first cell is the label, the rest are numbers. */
  label: string;
  values: readonly string[];
}

interface RankingTableProps {
  caption: string;
  labelHeader: string;
  valueHeaders: readonly string[];
  rows: readonly RankingRow[];
}

/** A short top-N list: a label column and right-aligned figures. */
export function RankingTable({ caption, labelHeader, valueHeaders, rows }: RankingTableProps) {
  if (rows.length === 0) return <p className="border border-dashed p-6 text-sm text-muted-foreground">Šiam laikotarpiui duomenų nėra.</p>;
  return (
    <Table>
      <caption className="sr-only">{caption}</caption>
      <TableHeader>
        <TableRow>
          <TableHead>{labelHeader}</TableHead>
          {valueHeaders.map((header) => (
            <TableHead key={header} className="text-right">
              {header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            <TableCell className="max-w-48 font-medium break-words whitespace-normal sm:max-w-80">{row.label}</TableCell>
            {row.values.map((value, i) => (
              <TableCell key={valueHeaders[i]} className="text-right tabular-nums">
                {value}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
