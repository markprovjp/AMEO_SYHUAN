import { Badge } from '@/components/ui/badge'
import type { PrintStatus, ReconcileStatus, SyncStatus, OrderStatus, Role } from './data'

export const roleLabels: Record<Role, string> = {
  staff: 'Nhân viên',
  admin: 'Quản trị',
}

export function StatusBadge({ status }: { status: PrintStatus | ReconcileStatus | SyncStatus | OrderStatus | string }) {
  const label: Record<string, string> = {
    synced: 'Đã sync',
    succeeded: 'Đã sync',
    running: 'Đang chạy',
    blocked: 'Bị chặn',
    pending: 'Đang chờ',
    failed: 'Lỗi',
    printed: 'Đã in',
    matched: 'Đã khớp',
    mismatch: 'Bị lệch',
    needs_review: 'Cần kiểm tra',
    paid: 'Đã thu',
    cancelled: 'Đã hủy',
  }
  const destructive = ['failed', 'mismatch', 'cancelled', 'blocked'].includes(status)
  const warning = ['pending', 'needs_review', 'running'].includes(status)

  return (
    <Badge variant={destructive ? 'destructive' : warning ? 'secondary' : 'default'}>
      {label[status] ?? status}
    </Badge>
  )
}

export function YesNoBadge({ value, yes = 'Có', no = 'Không' }: { value: boolean; yes?: string; no?: string }) {
  return <Badge variant={value ? 'default' : 'secondary'}>{value ? yes : no}</Badge>
}

