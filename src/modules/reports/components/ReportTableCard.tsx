import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/hooks/usePagination';
import { CARD_CLASS, CARD_TITLE_CLASS, NOWRAP_CELL_MAX, REPORT_PAGE_SIZE } from '../types';
import type { ReportTable, ReportTableCardProps } from '../types';

// #region Internal helpers

const TableView: React.FC<{ table: ReportTable }> = ({ table }) => {
  const pages = usePagination(table.rows, REPORT_PAGE_SIZE);

  return (
    <div className="flex flex-col gap-2">
      {table.title && (
        <h4 className="text-xs font-bold text-magy-muted uppercase tracking-wide">{table.title}</h4>
      )}
      <div className="overflow-x-auto rounded-lg border border-magy-border">
        <table className="w-full text-xs">
          <thead className="bg-magy-surface-2 text-magy-muted">
            <tr>
              {table.headers.map((header) => (
                <th key={header} className="text-left font-bold px-3 py-2 whitespace-nowrap">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pages.items.map((row, index) => (
              <tr key={`${row[0]}-${index}`} className="border-t border-magy-border align-top">
                {row.map((cell, cellIndex) => (
                  <td
                    key={table.headers[cellIndex]}
                    className={`px-3 py-2 ${cellIndex === 0 ? 'text-magy-text' : 'text-magy-muted'} ${cell.length <= NOWRAP_CELL_MAX ? 'whitespace-nowrap' : 'min-w-60'}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages.hasPages && <Pagination {...pages.props} />}
    </div>
  );
};

// #endregion

// #region Component

export const ReportTableCard: React.FC<ReportTableCardProps> = ({ tables, title }) => {
  if (tables.length === 0) return null;

  return (
    <Card className={`${CARD_CLASS} lg:col-span-2`}>
      <CardHeader>
        <CardTitle className={CARD_TITLE_CLASS}>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {tables.map((table) => (
          <TableView key={`${table.section}-${table.title}`} table={table} />
        ))}
      </CardContent>
    </Card>
  );
};

// #endregion
