import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getCoreRowModel, getPaginationRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'

import { Badge } from '@/components/ui/badge'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { WorkspaceDataTable, WorkspacePageHeader } from '@/components/workspace'
import { auditListOptions } from '@/features/ameo/queries'
import type { AuditLog } from '@/features/ameo/data'

export function AuditLogPage() {
  const { data = [], isLoading } = useQuery(auditListOptions())
  const columns = useMemo<ColumnDef<AuditLog>[]>(() => [
    { accessorKey: 'time', header: 'Giờ' },
    { accessorKey: 'actor', header: 'Người thao tác' },
    { accessorKey: 'action', header: 'Thao tác', cell: ({ row }) => <span className='font-medium'>{row.original.action}</span> },
    { accessorKey: 'entity', header: 'Đối tượng' },
    { accessorKey: 'reason', header: 'Lý do' },
    { accessorKey: 'severity', header: 'Mức', cell: ({ row }) => <Badge variant={row.original.severity === 'danger' ? 'destructive' : row.original.severity === 'warning' ? 'secondary' : 'default'}>{row.original.severity}</Badge> },
  ], [])
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel(), getPaginationRowModel: getPaginationRowModel() })
  return <><Header fixed><Search className='me-auto' /><ThemeSwitch /><ConfigDrawer /><ProfileDropdown /></Header><Main className='flex flex-1 flex-col gap-4 sm:gap-6'><WorkspacePageHeader title='Lịch sử thao tác' description='Theo dõi lịch sử thao tác trong hệ thống.' /><WorkspaceDataTable table={table} columns={columns} isLoading={isLoading} emptyMessage='Chưa có lịch sử thao tác.' /></Main></>
}




