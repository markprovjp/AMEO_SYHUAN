import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { EditIcon, PlusIcon } from 'lucide-react'
import { getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type ColumnFiltersState, type SortingState } from '@tanstack/react-table'

import { DataTableColumnHeader, DataTableToolbar } from '@/components/data-table'
import { Button } from '@/components/ui/button'
import { ConfigDrawer } from '@/components/config-drawer'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Header } from '@/components/layout/header'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ThemeSwitch } from '@/components/theme-switch'
import { WorkspaceDataTable, WorkspacePageHeader, WorkspaceRowActions } from '@/components/workspace'
import { roleLabels, YesNoBadge } from '@/features/ameo/display'
import { staffListOptions } from '@/features/ameo/queries'
import { useSaveStaff } from '@/features/ameo/mutations'
import type { Role, Staff } from '@/features/ameo/data'

export function StaffPage() {
  const { data = [], isLoading } = useQuery(staffListOptions())
  const [editing, setEditing] = useState<Staff | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])

  const columns = useMemo<ColumnDef<Staff>[]>(() => [
    { accessorKey: 'displayName', header: ({ column }) => <DataTableColumnHeader column={column} title='Tên' />, cell: ({ row }) => <span className='font-medium'>{row.original.displayName}</span>, enableHiding: false },
    { accessorKey: 'username', header: ({ column }) => <DataTableColumnHeader column={column} title='Tài khoản' /> },
    { accessorKey: 'role', header: ({ column }) => <DataTableColumnHeader column={column} title='Vai trò' />, cell: ({ row }) => roleLabels[row.original.role] },
    { accessorKey: 'lastLogin', header: ({ column }) => <DataTableColumnHeader column={column} title='Lần đăng nhập' /> },
    { accessorKey: 'active', header: 'Trạng thái', cell: ({ row }) => <YesNoBadge value={row.original.active} yes='Hoạt động' no='Đã khóa' /> },
    { id: 'actions', cell: ({ row }) => <WorkspaceRowActions actions={[{ label: 'Sửa quyền', icon: EditIcon, onClick: () => { setEditing(row.original); setDialogOpen(true) } }]} />, enableHiding: false, enableSorting: false },
  ], [])

  const table = useReactTable({ data, columns, state: { sorting, columnFilters }, onSortingChange: setSorting, onColumnFiltersChange: setColumnFilters, getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel() })

  return (
    <>
      <Header fixed><Search className='me-auto' /><ThemeSwitch /><ConfigDrawer /><ProfileDropdown /></Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <WorkspacePageHeader title='Nhân viên' description='Quản lý tài khoản, vai trò và trạng thái hoạt động.' actions={<Button onClick={() => { setEditing(null); setDialogOpen(true) }}><PlusIcon className='size-4' />Thêm nhân viên</Button>} />
        <div className='rounded-xl border bg-card p-4 shadow-sm'><DataTableToolbar table={table} searchKey='displayName' searchPlaceholder='Tìm nhân viên...' /><div className='mt-4'><WorkspaceDataTable table={table} columns={columns} isLoading={isLoading} emptyMessage='Chưa có nhân viên.' /></div></div>
      </Main>
      <StaffDialog staff={editing} open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  )
}

function StaffDialog({ staff, open, onOpenChange }: { staff: Staff | null; open: boolean; onOpenChange: (value: boolean) => void }) {
  const save = useSaveStaff()
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('staff')
  const [active, setActive] = useState(true)
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (!open) return
    setDisplayName(staff?.displayName ?? '')
    setUsername(staff?.username ?? '')
    setPassword('')
    setRole(staff?.role ?? 'staff')
    setActive(staff?.active ?? true)
    setReason('')
  }, [open, staff])

  const valid = displayName.trim().length > 0 && username.trim().length > 0 && (staff || password.length >= 8) && (!password || password.length >= 8) && reason.trim().length >= 3

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{staff ? 'Sửa nhân viên' : 'Thêm nhân viên'}</DialogTitle><DialogDescription>Cập nhật thông tin tài khoản và vai trò.</DialogDescription></DialogHeader>
        <div className='grid gap-4'>
          <div className='grid gap-2'><Label>Tên hiển thị</Label><Input value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></div>
          <div className='grid gap-2'><Label>Tài khoản</Label><Input value={username} onChange={(event) => setUsername(event.target.value)} /></div>
          <div className='grid gap-2'><Label>{staff ? 'Đổi mật khẩu' : 'Mật khẩu'}</Label><Input type='password' value={password} onChange={(event) => setPassword(event.target.value)} placeholder={staff ? 'Để trống nếu không đổi' : 'Tối thiểu 8 ký tự'} /></div>
          <div className='grid gap-2'><Label>Vai trò</Label><Select value={role} onValueChange={(value) => setRole(value as Role)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(roleLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div>
          <label className='flex items-center justify-between rounded-md border p-3 text-sm font-medium'><span>Hoạt động</span><Switch checked={active} onCheckedChange={setActive} /></label>
          <div className='grid gap-2'><Label>Lý do thay đổi</Label><Textarea value={reason} onChange={(event) => setReason(event.target.value)} /></div>
        </div>
        <DialogFooter><Button disabled={!valid || save.isPending} onClick={() => save.mutate({ id: staff?.id, displayName, username, password: password || undefined, role, active, reason }, { onSuccess: () => onOpenChange(false) })}>Lưu</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


