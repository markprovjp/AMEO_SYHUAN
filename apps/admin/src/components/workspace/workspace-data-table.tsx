import { flexRender, type ColumnDef, type Table } from '@tanstack/react-table'

import { DataTablePagination } from '@/components/data-table'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table as UiTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type WorkspaceDataTableProps<TData> = {
  table: Table<TData>
  columns: ColumnDef<TData>[]
  isLoading?: boolean
  emptyMessage?: string
  onRowClick?: (row: TData) => void
}

export function WorkspaceDataTable<TData>({
  table,
  columns,
  isLoading = false,
  emptyMessage = 'Không có dữ liệu phù hợp.',
  onRowClick,
}: WorkspaceDataTableProps<TData>) {
  const clickable = Boolean(onRowClick)

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='overflow-hidden rounded-xl border bg-card shadow-sm'>
        <UiTable>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className='border-b bg-muted/40 hover:bg-muted/40'>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, rowIndex) => (
                <TableRow key={`skeleton-${rowIndex}`}>
                  {Array.from({ length: Math.max(columns.length, 1) }).map((__, cellIndex) => (
                    <TableCell key={`skeleton-${rowIndex}-${cellIndex}`}>
                      <Skeleton className='h-5 w-full' />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  onClick={clickable ? () => onRowClick?.(row.original) : undefined}
                  className={
                    clickable
                      ? 'cursor-pointer transition-colors hover:bg-muted/40'
                      : 'transition-colors hover:bg-muted/30'
                  }
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      onClick={
                        clickable && (cell.column.id === 'select' || cell.column.id === 'actions')
                          ? (event) => event.stopPropagation()
                          : undefined
                      }
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className='h-24 text-center text-muted-foreground'>
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </UiTable>
      </div>

      <DataTablePagination table={table} className='mt-auto' />
    </div>
  )
}
