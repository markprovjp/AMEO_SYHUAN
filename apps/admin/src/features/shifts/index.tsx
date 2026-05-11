import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BanknoteIcon, PlusIcon, ShieldCheckIcon } from 'lucide-react'
import { getCoreRowModel, getPaginationRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'

import { Badge } from '@/components/ui/badge'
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
import { Textarea } from '@/components/ui/textarea'
import { ThemeSwitch } from '@/components/theme-switch'
import { WorkspaceConfirmDialog, WorkspaceDataTable, WorkspaceMetricCard, WorkspacePageHeader, WorkspaceRowActions } from '@/components/workspace'
import { formatVnd, staffName, type Shift, type Staff } from '@/features/ameo/data'
import { shiftListOptions, staffListOptions } from '@/features/ameo/queries'
import { useApproveShiftDelta, useCloseShift, useOpenShift } from '@/features/ameo/mutations'

export function ShiftsPage({ cashOnly = false }: { cashOnly?: boolean }) {
  const { data = [], isLoading } = useQuery(shiftListOptions())
  const rows = useMemo(() => cashOnly ? data.filter((shift) => shift.closedAt || shift.countedCashVnd !== undefined || !shift.approved) : data, [cashOnly, data])
  const openRows = useMemo(() => data.filter((shift) => !shift.closedAt), [data])
  const waitingApproval = useMemo(() => data.filter((shift) => shift.closedAt && !shift.approved), [data])
  const [approveTarget, setApproveTarget] = useState<Shift | null>(null)
  const [closeTarget, setCloseTarget] = useState<Shift | null>(null)
  const [openDialog, setOpenDialog] = useState(false)
  const [reason, setReason] = useState('')
  const [countedCashVnd, setCountedCashVnd] = useState(0)
  const approve = useApproveShiftDelta()
  const closeShift = useCloseShift()

  function expectedCash(shift: Shift) {
    return shift.openingCashVnd + shift.cashSalesVnd
  }

  function closeCurrentShift() {
    if (!closeTarget) return
    closeShift.mutate(
      { id: closeTarget.id, countedCashVnd, reason: reason.trim() || 'Chốt ca' },
      { onSuccess: () => { setCloseTarget(null); setReason(''); setCountedCashVnd(0) } }
    )
  }

  function approveCurrentShift() {
    if (!approveTarget) return
    approve.mutate(
      { id: approveTarget.id, reason: reason.trim() || 'Duyệt lệch tiền ca' },
      { onSuccess: () => { setApproveTarget(null); setReason('') } }
    )
  }

  const columns = useMemo<ColumnDef<Shift>[]>(() => [
    { accessorKey: 'code', header: 'Mã ca', cell: ({ row }) => <span className='font-medium'>{row.original.code}</span> },
    { accessorKey: 'staffId', header: 'Nhân viên', cell: ({ row }) => staffName(row.original.staffId) },
    { accessorKey: 'openedAt', header: 'Mở ca' },
    { accessorKey: 'closedAt', header: 'Đóng ca', cell: ({ row }) => row.original.closedAt ?? <Badge variant='secondary'>Đang mở</Badge> },
    { id: 'cashSales', header: 'Tiền mặt', cell: ({ row }) => formatVnd(row.original.cashSalesVnd) },
    { id: 'qrSales', header: 'QR', cell: ({ row }) => formatVnd(row.original.bankQrSalesVnd) },
    { id: 'expected', header: 'Kỳ vọng', cell: ({ row }) => formatVnd(expectedCash(row.original)) },
    { id: 'counted', header: 'Thực đếm', cell: ({ row }) => row.original.countedCashVnd !== undefined ? formatVnd(row.original.countedCashVnd) : 'Chưa nhập' },
    { id: 'delta', header: 'Lệch', cell: ({ row }) => { const counted = row.original.countedCashVnd ?? expectedCash(row.original); const delta = counted - expectedCash(row.original); return <span className={delta !== 0 ? 'font-semibold text-destructive' : undefined}>{formatVnd(delta)}</span> } },
    { id: 'actions', header: 'Thao tác', cell: ({ row }) => row.original.closedAt
      ? row.original.approved
        ? <Badge>Đã duyệt</Badge>
        : <WorkspaceRowActions actions={[{ label: 'Duyệt lệch', icon: ShieldCheckIcon, onClick: () => { setApproveTarget(row.original); setReason(row.original.deltaReason ?? '') } }]} />
      : <WorkspaceRowActions actions={[{ label: 'Chốt ca', icon: BanknoteIcon, onClick: () => { setCloseTarget(row.original); setCountedCashVnd(expectedCash(row.original)); setReason('') } }]} />,
    },
  ], [])

  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel(), getPaginationRowModel: getPaginationRowModel() })

  return (
    <>
      <Header fixed><Search className='me-auto' /><ThemeSwitch /><ConfigDrawer /><ProfileDropdown /></Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <WorkspacePageHeader
          title={cashOnly ? 'Kết ca và lệch tiền' : 'Ca làm'}
          description='Mở ca, chốt tiền thực đếm, duyệt lệch tiền và theo dõi doanh thu QR/tổng tiền mặt.'
          actions={
            <div className='flex flex-wrap gap-2'>
              {cashOnly && openRows[0] && <Button variant='outline' onClick={() => { setCloseTarget(openRows[0]); setCountedCashVnd(expectedCash(openRows[0])); setReason('') }}><BanknoteIcon className='size-4' />Chốt ca đang mở</Button>}
              {cashOnly && waitingApproval[0] && <Button variant='outline' onClick={() => { setApproveTarget(waitingApproval[0]); setReason(waitingApproval[0].deltaReason ?? '') }}><ShieldCheckIcon className='size-4' />Duyệt lệch</Button>}
              <Button onClick={() => setOpenDialog(true)}><PlusIcon className='size-4' />Mở ca</Button>
            </div>
          }
        />
        <div className='grid gap-3 md:grid-cols-4'>
          <WorkspaceMetricCard title='Ca đang mở' value={String(openRows.length)} />
          <WorkspaceMetricCard title='Chờ duyệt lệch' value={String(waitingApproval.length)} />
          <WorkspaceMetricCard title='Tiền mặt kỳ vọng' value={formatVnd(openRows.reduce((sum, shift) => sum + expectedCash(shift), 0))} />
          <WorkspaceMetricCard title='QR trong ca mở' value={formatVnd(openRows.reduce((sum, shift) => sum + shift.bankQrSalesVnd, 0))} />
        </div>
        <WorkspaceDataTable table={table} columns={columns} isLoading={isLoading} emptyMessage='Chưa có ca làm.' />
      </Main>
      <OpenShiftDialog open={openDialog} onOpenChange={setOpenDialog} />
      <WorkspaceConfirmDialog
        open={Boolean(closeTarget)}
        onOpenChange={(open) => { if (!open) { setCloseTarget(null); setReason(''); setCountedCashVnd(0) } }}
        title='Chốt ca'
        description={<div className='space-y-3'><p>Nhập tiền thực đếm cho <span className='font-semibold text-foreground'>{closeTarget?.code}</span>.</p><Input type='number' min={0} value={countedCashVnd} onChange={(event) => setCountedCashVnd(Number(event.target.value || 0))} /><Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder='Ghi chú chốt ca (tùy chọn)...' /></div>}
        confirmLabel='Chốt ca'
        isPending={closeShift.isPending}
        onConfirm={closeCurrentShift}
      />
      <WorkspaceConfirmDialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => { if (!open) { setApproveTarget(null); setReason('') } }}
        title='Duyệt lệch tiền ca'
        description={<div className='space-y-3'><p>Duyệt xử lý cho <span className='font-semibold text-foreground'>{approveTarget?.code}</span>.</p><Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder='Ghi chú duyệt lệch (tùy chọn)...' /></div>}
        confirmLabel='Duyệt'
        isPending={approve.isPending}
        onConfirm={approveCurrentShift}
      />
    </>
  )
}

function OpenShiftDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data: staff = [] } = useQuery(staffListOptions())
  const activeStaff = useMemo(() => staff.filter((person) => person.active), [staff])
  const openShift = useOpenShift()
  const [staffId, setStaffId] = useState('')
  const [openingCashVnd, setOpeningCashVnd] = useState(500000)
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (!open) return
    setStaffId(activeStaff[0]?.id ?? '')
    setOpeningCashVnd(500000)
    setReason('Mở ca bán hàng')
  }, [activeStaff, open])

  const canSubmit = Boolean(staffId) && openingCashVnd >= 0 && reason.trim().length >= 3 && !openShift.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mở ca bán hàng</DialogTitle>
          <DialogDescription>Chọn nhân viên đứng ca và nhập tiền đầu ca để hệ thống tính lệch tiền cuối ca.</DialogDescription>
        </DialogHeader>
        <div className='grid gap-4'>
          <div className='grid gap-2'>
            <Label>Nhân viên</Label>
            <Select value={staffId} onValueChange={setStaffId}>
              <SelectTrigger><SelectValue placeholder='Chọn nhân viên' /></SelectTrigger>
              <SelectContent>{activeStaff.map((person: Staff) => <SelectItem key={person.id} value={person.id}>{person.displayName} · {person.username}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className='grid gap-2'><Label>Tiền đầu ca</Label><Input type='number' min={0} value={openingCashVnd} onChange={(event) => setOpeningCashVnd(Number(event.target.value || 0))} /></div>
          <div className='grid gap-2'><Label>Ghi chú</Label><Textarea value={reason} onChange={(event) => setReason(event.target.value)} /></div>
        </div>
        <DialogFooter><Button disabled={!canSubmit} onClick={() => openShift.mutate({ staffId, openingCashVnd, reason }, { onSuccess: () => onOpenChange(false) })}>Mở ca</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
