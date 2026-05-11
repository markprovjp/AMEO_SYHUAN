import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
} from '@tanstack/react-table'

import { DataTableColumnHeader, DataTableToolbar } from '@/components/data-table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { WorkspaceDataTable } from '@/components/workspace'
import { formatVnd, orderTotal, staffName, type Order } from '@/features/ameo/data'
import { StatusBadge } from '@/features/ameo/display'
import { orderListOptions } from '@/features/ameo/queries'
import { OrderDetailSheet } from './order-detail-sheet'
import { OrderRowActions } from './order-row-actions'

type OrdersTableProps = {
  mode?: 'today' | 'all'
  onlyQr?: boolean
}

const paymentOptions = [
  { label: 'Tiền mặt', value: 'cash' },
  { label: 'QR ngân hàng', value: 'bank_qr' },
]

const syncOptions = [
  { label: 'Đã sync', value: 'synced' },
  { label: 'Đang chờ', value: 'pending' },
  { label: 'Lỗi', value: 'failed' },
]

export function OrdersTable({ mode = 'all', onlyQr = false }: OrdersTableProps) {
  const queryMode = onlyQr ? 'qr' : mode
  const { data = [], isLoading } = useQuery(orderListOptions(queryMode))
  const rows = useMemo(() => onlyQr ? data.filter((order) => order.paymentMethod === 'bank_qr') : data, [data, onlyQr])
  const [selected, setSelected] = useState<Order | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])

  function openDetail(order: Order) {
    setSelected(order)
    setDetailOpen(true)
  }

  const columns = useMemo<ColumnDef<Order>[]>(() => [
    {
      accessorKey: 'code',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Mã đơn' />,
      cell: ({ row }) => <span className='font-medium'>{row.original.code}</span>,
      enableHiding: false,
    },
    {
      accessorKey: 'time',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Giờ' />,
    },
    {
      accessorKey: 'staffId',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Nhân viên' />,
      cell: ({ row }) => staffName(row.original.staffId),
    },
    {
      accessorKey: 'paymentMethod',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Thanh toán' />,
      cell: ({ row }) => row.original.paymentMethod === 'bank_qr' ? <Badge variant='outline'>QR ngân hàng</Badge> : <Badge variant='secondary'>Tiền mặt</Badge>,
      filterFn: (row, id, value) => (value as string[]).includes(String(row.getValue(id))),
    },
    {
      id: 'total',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Tổng' />,
      cell: ({ row }) => <span className='font-semibold'>{formatVnd(orderTotal(row.original))}</span>,
    },
    {
      accessorKey: 'reconciliationStatus',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Đối soát' />,
      cell: ({ row }) => <StatusBadge status={row.original.reconciliationStatus} />,
    },
    {
      id: 'cupLabels',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Tem ly' />,
      cell: ({ row }) => row.original.cupLabelPlan.shouldPrint ? <Badge variant='outline'>{row.original.cupLabelPlan.totalLabels} tem / 1 lệnh</Badge> : <Badge variant='secondary'>Không in</Badge>,
    },
    {
      accessorKey: 'syncStatus',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Sync' />,
      cell: ({ row }) => <StatusBadge status={row.original.syncStatus} />,
      filterFn: (row, id, value) => (value as string[]).includes(String(row.getValue(id))),
    },
    {
      id: 'actions',
      header: 'Thao tác',
      cell: ({ row }) => <OrderRowActions order={row.original} onView={() => openDetail(row.original)} />,
      enableSorting: false,
      enableHiding: false,
    },
  ], [])

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, columnFilters },
    getRowId: (row) => row.id,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  return (
    <>
      <Card>
        <CardHeader className='pb-3'>
          <CardTitle>{onlyQr ? 'Danh sách QR cần đối soát' : 'Danh sách hóa đơn'}</CardTitle>
        </CardHeader>
        <CardContent className='space-y-4'>
          <DataTableToolbar
            table={table}
            searchKey='code'
            searchPlaceholder='Tìm theo mã hóa đơn...'
            filters={[
              { columnId: 'paymentMethod', title: 'Thanh toán', options: paymentOptions },
              { columnId: 'syncStatus', title: 'Sync', options: syncOptions },
            ]}
          />
          <WorkspaceDataTable
            table={table}
            columns={columns}
            isLoading={isLoading}
            emptyMessage='Chưa có hóa đơn phù hợp.'
            onRowClick={openDetail}
          />
        </CardContent>
      </Card>
      <OrderDetailSheet
        order={selected}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onReprint={openDetail}
        onCancel={openDetail}
      />
    </>
  )
}


