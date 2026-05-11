import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCcwIcon, SendIcon } from 'lucide-react'
import { getCoreRowModel, getPaginationRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'

import { Button } from '@/components/ui/button'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Textarea } from '@/components/ui/textarea'
import { ThemeSwitch } from '@/components/theme-switch'
import { WorkspaceConfirmDialog, WorkspaceDataTable, WorkspacePageHeader } from '@/components/workspace'
import { StatusBadge } from '@/features/ameo/display'
import { syncListOptions } from '@/features/ameo/queries'
import { useRetrySync } from '@/features/ameo/mutations'
import type { SyncJob } from '@/features/ameo/data'

type ApiSyncJob = {
  id: string
  eventType: string
  targetSheet: string
  idempotencyKey: string
  status: string
  attemptCount: number
  lastError: unknown
  updatedAt: string
}

type SyncStatus = {
  enabled: boolean
  mode: string
  spreadsheetId: string
  spreadsheetUrl: string
  appsScriptConfigured: boolean
  authConfigured: boolean
  workerIntervalMs: number
  pendingCount: number
  runningCount: number
  failedCount: number
  blockedCount: number
  lastSyncedAt: string | null
  nextRunAt: string | null
}

const apiBase = import.meta.env.VITE_API_ORIGIN ?? 'http://localhost:3000'

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, { ...init, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } })
  if (!response.ok) throw new Error(`API ${response.status}`)
  return response.json() as Promise<T>
}

export function SyncPage() {
  const queryClient = useQueryClient()
  const { data = [], isLoading } = useQuery(syncListOptions())
  const { data: apiStatus } = useQuery({ queryKey: ['api-sync-status'], queryFn: () => fetchJson<SyncStatus>('/admin/sync-jobs/status'), retry: false, refetchInterval: 5000 })
  const { data: apiJobs } = useQuery({ queryKey: ['api-sync-jobs'], queryFn: () => fetchJson<ApiSyncJob[]>('/admin/sync-jobs'), retry: false, refetchInterval: 5000 })
  const processPending = useMutation({
    mutationFn: () => fetchJson('/admin/sync-jobs/process-pending', { method: 'POST', body: JSON.stringify({ limit: 20 }) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['api-sync-jobs'] })
      void queryClient.invalidateQueries({ queryKey: ['api-sync-status'] })
    },
  })
  const retry = useRetrySync()
  const [selected, setSelected] = useState<SyncJob | null>(null)
  const [reason, setReason] = useState('')

  const rows = useMemo(() => {
    if (apiJobs) {
      return apiJobs.map((job) => ({
        id: job.id,
        entity: job.eventType,
        entityId: job.idempotencyKey,
        sheet: job.targetSheet,
        status: mapSyncStatus(job.status),
        attempts: job.attemptCount,
        lastError: readLastError(job.lastError),
        updatedAt: new Date(job.updatedAt).toLocaleString('vi-VN'),
      })) satisfies SyncJob[]
    }
    return data
  }, [apiJobs, data])

  const columns = useMemo<ColumnDef<SyncJob>[]>(() => [
    { accessorKey: 'id', header: 'Mã job', cell: ({ row }) => <span className='font-medium'>{row.original.id}</span> },
    { accessorKey: 'entity', header: 'Sự kiện', cell: ({ row }) => `${row.original.entity} · ${row.original.entityId}` },
    { accessorKey: 'sheet', header: 'Sheet' },
    { accessorKey: 'attempts', header: 'Lần thử' },
    { accessorKey: 'lastError', header: 'Lỗi cuối', cell: ({ row }) => row.original.lastError ?? 'Không có' },
    { accessorKey: 'status', header: 'Trạng thái', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: 'actions', header: 'Thao tác', cell: ({ row }) => <Button size='sm' variant='outline' onClick={() => setSelected(row.original)}><RefreshCcwIcon className='size-4' />Thử lại</Button> },
  ], [])

  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel(), getPaginationRowModel: getPaginationRowModel() })

  return (
    <>
      <Header fixed><Search className='me-auto' /><ThemeSwitch /><ConfigDrawer /><ProfileDropdown /></Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <WorkspacePageHeader
          title='Đồng bộ Google Sheets'
          description='Theo dõi đơn hàng đang chờ, đã xong hoặc bị lỗi khi đưa lên bảng.'
          actions={<Button onClick={() => processPending.mutate()} disabled={processPending.isPending}><SendIcon className='size-4' />Đồng bộ ngay</Button>}
        />
        <div className='grid gap-3 rounded-xl border bg-card p-4 text-sm shadow-sm md:grid-cols-4'>
          <Info label='Trạng thái' value={apiStatus?.enabled ? 'Đang bật' : 'Chưa bật hoặc API chưa chạy'} />
          <Info label='Tự chạy mỗi' value={formatInterval(apiStatus?.workerIntervalMs)} />
          <Info label='Chờ xử lý' value={String(apiStatus?.pendingCount ?? 0)} />
          <Info label='Đang chạy' value={String(apiStatus?.runningCount ?? 0)} />
          <Info label='Lỗi' value={String((apiStatus?.failedCount ?? 0) + (apiStatus?.blockedCount ?? 0))} />
          <Info label='Lần sync gần nhất' value={formatDateTime(apiStatus?.lastSyncedAt)} />
          <Info label='Lần chạy kế tiếp' value={formatDateTime(apiStatus?.nextRunAt)} />
          <Info label='Kiểu' value={apiStatus?.mode ?? 'apps_script'} />
          <div className='md:col-span-4'>
            <span className='text-muted-foreground'>Sheet: </span>
            <a className='font-medium underline-offset-4 hover:underline' href={apiStatus?.spreadsheetUrl || 'https://docs.google.com/spreadsheets/d/1_ShlULkYPv997tdFuoVIn3QPgNTdXiOrqzRPaK0z7Kk/edit?gid=379716574#gid=379716574'} target='_blank' rel='noreferrer'>
              {apiStatus?.spreadsheetId || '1_ShlULkYPv997tdFuoVIn3QPgNTdXiOrqzRPaK0z7Kk'}
            </a>
          </div>
        </div>
        <WorkspaceDataTable table={table} columns={columns} isLoading={isLoading && !apiJobs} emptyMessage='Chưa có sync job.' />
      </Main>
      <WorkspaceConfirmDialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) { setSelected(null); setReason('') } }} title='Thử lại đồng bộ' description={<div className='space-y-3'><p>Đưa <span className='font-semibold text-foreground'>{selected?.id}</span> vào hàng đợi xử lý lại.</p><Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder='Nhập lý do xử lý lại...' /></div>} confirmLabel='Thử lại' isPending={retry.isPending} onConfirm={() => selected && reason.trim().length >= 3 && retry.mutate({ id: selected.id, reason }, { onSuccess: () => { setSelected(null); setReason('') } })} />
    </>
  )
}

function mapSyncStatus(status: string): SyncJob['status'] {
  if (status === 'succeeded' || status === 'synced') return 'synced'
  if (status === 'failed' || status === 'blocked') return 'failed'
  return 'pending'
}
function Info({ label, value }: { label: string; value: string }) {
  return <div><div className='text-xs text-muted-foreground'>{label}</div><div className='font-medium'>{value}</div></div>
}

function readLastError(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return undefined
  const message = (value as { message?: unknown }).message
  return typeof message === 'string' ? message : undefined
}
function formatInterval(value?: number) {
  if (!value) return '15 giây'
  if (value < 60_000) return `${Math.round(value / 1000)} giây`
  return `${Math.round(value / 60_000)} phút`
}

function formatDateTime(value?: string | null) {
  return value ? new Date(value).toLocaleString('vi-VN') : 'Chưa có'
}