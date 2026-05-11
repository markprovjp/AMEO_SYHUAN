import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type ColumnFiltersState, type SortingState } from '@tanstack/react-table'

import { DataTableColumnHeader, DataTableToolbar } from '@/components/data-table'
import { WorkspaceDataTable, WorkspaceDetailField, WorkspaceDetailSection, WorkspaceDetailSheet } from '@/components/workspace'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { type Category } from '@/features/ameo/data'
import { YesNoBadge } from '@/features/ameo/display'
import { categoryListOptions, productListOptions } from '@/features/ameo/queries'
import { useCatalog } from './context'
import { CatalogRowActions } from './data-table-row-actions'

export function CategoriesTable() {
  const { data = [], isLoading } = useQuery(categoryListOptions())
  const { data: products = [] } = useQuery(productListOptions())
  const { setOpen, setCurrentCategory } = useCatalog()
  const [selected, setSelected] = useState<Category | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])

  function openDetail(row: Category) { setSelected(row); setDetailOpen(true) }

  const columns = useMemo<ColumnDef<Category>[]>(() => [
    { accessorKey: 'sortOrder', header: ({ column }) => <DataTableColumnHeader column={column} title='Thứ tự' /> },
    { accessorKey: 'name', header: ({ column }) => <DataTableColumnHeader column={column} title='Nhóm món' />, cell: ({ row }) => <span className='font-medium'>{row.original.name}</span>, enableHiding: false },
    { id: 'count', header: 'Số món', cell: ({ row }) => products.filter((product) => product.categoryId === row.original.id).length },
    { accessorKey: 'active', header: 'Trạng thái', cell: ({ row }) => <YesNoBadge value={row.original.active} yes='Hiện POS' no='Đã ẩn' /> },
    { id: 'actions', cell: ({ row }) => <CatalogRowActions type='category' row={row.original} onView={() => openDetail(row.original)} />, enableSorting: false, enableHiding: false },
  ], [products])

  const table = useReactTable({ data, columns, state: { sorting, columnFilters }, onSortingChange: setSorting, onColumnFiltersChange: setColumnFilters, getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel() })

  return (
    <>
      <Card><CardContent className='space-y-4 pt-6'><DataTableToolbar table={table} searchKey='name' searchPlaceholder='Tìm nhóm món...' /><WorkspaceDataTable table={table} columns={columns} isLoading={isLoading} emptyMessage='Chưa có nhóm món.' onRowClick={openDetail} /></CardContent></Card>
      <WorkspaceDetailSheet open={detailOpen} onOpenChange={setDetailOpen} title={selected?.name ?? ''} subtitle='Category rail POS' primaryActions={<Button size='sm' onClick={() => { if (selected) { setCurrentCategory(selected); setOpen('edit-category') } }}>Sửa nhóm</Button>}>
        {selected && <WorkspaceDetailSection title='Thông tin nhóm'><WorkspaceDetailField label='Thứ tự' value={selected.sortOrder} /><WorkspaceDetailField label='Số món' value={products.filter((product) => product.categoryId === selected.id).length} /><WorkspaceDetailField label='Trạng thái' value={<YesNoBadge value={selected.active} yes='Hiện POS' no='Đã ẩn' />} /></WorkspaceDetailSection>}
      </WorkspaceDetailSheet>
    </>
  )
}
