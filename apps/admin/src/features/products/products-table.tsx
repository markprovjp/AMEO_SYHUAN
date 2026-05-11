import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type ColumnFiltersState, type SortingState } from '@tanstack/react-table'

import { DataTableColumnHeader, DataTableToolbar } from '@/components/data-table'
import { WorkspaceDataTable, WorkspaceDetailField, WorkspaceDetailSection, WorkspaceDetailSheet, WorkspaceImagePreview } from '@/components/workspace'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatVnd, productImageUrl, type Product } from '@/features/ameo/data'
import { YesNoBadge } from '@/features/ameo/display'
import { categoryListOptions, productListOptions } from '@/features/ameo/queries'
import { useCatalog } from './context'
import { CatalogRowActions } from './data-table-row-actions'

export function ProductsTable() {
  const { data = [], isLoading } = useQuery(productListOptions())
  const { data: categories = [] } = useQuery(categoryListOptions())
  const categoryById = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories])
  const { setOpen, setCurrentProduct } = useCatalog()
  const [selected, setSelected] = useState<Product | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])

  function openDetail(row: Product) { setSelected(row); setDetailOpen(true) }

  const columns = useMemo<ColumnDef<Product>[]>(() => [
    { accessorKey: 'name', header: ({ column }) => <DataTableColumnHeader column={column} title='Món' />, cell: ({ row }) => <div className='flex items-center gap-3'><WorkspaceImagePreview src={productImageUrl(row.original)} alt={row.original.name} /><span className='font-medium'>{row.original.name}</span></div>, enableHiding: false },
    { accessorKey: 'categoryId', header: ({ column }) => <DataTableColumnHeader column={column} title='Nhóm' />, cell: ({ row }) => row.original.categoryName ?? categoryById.get(row.original.categoryId) ?? row.original.categoryId },
    { id: 'variants', header: 'Size/Giá', cell: ({ row }) => row.original.variants.map((variant) => `${variant.name}: ${formatVnd(variant.priceVnd)}`).join(' · ') },
    { accessorKey: 'printCupLabel', header: 'Tem ly', cell: ({ row }) => <YesNoBadge value={row.original.printCupLabel} /> },
    { accessorKey: 'recommended', header: 'Đề xuất', cell: ({ row }) => <YesNoBadge value={row.original.recommended} /> },
    { accessorKey: 'active', header: 'Trạng thái', cell: ({ row }) => <YesNoBadge value={row.original.active} yes='Đang bán' no='Đã ẩn' /> },
    { id: 'actions', cell: ({ row }) => <CatalogRowActions type='product' row={row.original} onView={() => openDetail(row.original)} />, enableSorting: false, enableHiding: false },
  ], [categoryById])

  const table = useReactTable({ data, columns, state: { sorting, columnFilters }, onSortingChange: setSorting, onColumnFiltersChange: setColumnFilters, getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel() })

  return (
    <>
      <Card><CardContent className='space-y-4 pt-6'><DataTableToolbar table={table} searchKey='name' searchPlaceholder='Tìm món...' /><WorkspaceDataTable table={table} columns={columns} isLoading={isLoading} emptyMessage='Chưa có món nào.' onRowClick={openDetail} /></CardContent></Card>
      <WorkspaceDetailSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        title={selected?.name ?? ''}
        subtitle='Menu sản phẩm A MEO'
        primaryActions={<Button size='sm' onClick={() => { if (selected) { setCurrentProduct(selected); setOpen('edit-product') } }}>Sửa món</Button>}
      >
        {selected && <><WorkspaceDetailSection title='Ảnh món'><WorkspaceImagePreview src={productImageUrl(selected)} alt={selected.name} imageClassName='h-40 w-full max-w-sm' /></WorkspaceDetailSection><WorkspaceDetailSection title='Thông tin món'><WorkspaceDetailField label='Nhóm' value={selected.categoryName ?? categoryById.get(selected.categoryId) ?? selected.categoryId} /><WorkspaceDetailField label='Trạng thái' value={<YesNoBadge value={selected.active} yes='Đang bán' no='Đã ẩn' />} /><WorkspaceDetailField label='Tem ly' value={<YesNoBadge value={selected.printCupLabel} />} /></WorkspaceDetailSection><WorkspaceDetailSection title='Size/Giá'>{selected.variants.map((variant) => <WorkspaceDetailField key={variant.name} label={variant.name} value={formatVnd(variant.priceVnd)} />)}</WorkspaceDetailSection></>}
      </WorkspaceDetailSheet>
    </>
  )
}


