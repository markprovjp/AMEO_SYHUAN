import { useState } from 'react'
import { BanIcon, EyeIcon, PrinterIcon, ShieldCheckIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Textarea } from '@/components/ui/textarea'
import { WorkspaceConfirmDialog, WorkspaceRowActions } from '@/components/workspace'
import type { Order } from '@/features/ameo/data'
import { useCancelOrder, useReprintOrder, useReconcileQr } from '@/features/ameo/mutations'
import { openCupLabelPrint, openOrderPrintBundle, openReceiptPrint } from './print-documents'

type OrderRowActionsProps = {
  order: Order
  onView: () => void
}

export function OrderRowActions({ order, onView }: OrderRowActionsProps) {
  const [action, setAction] = useState<'reprint' | 'cancel' | 'matched' | 'mismatch' | null>(null)
  const [reason, setReason] = useState('')
  const reprint = useReprintOrder()
  const cancel = useCancelOrder()
  const reconcile = useReconcileQr()

  const isPending = reprint.isPending || cancel.isPending || reconcile.isPending
  const title = action === 'cancel' ? 'Hủy hóa đơn' : action === 'reprint' ? 'In lại hóa đơn' : action === 'mismatch' ? 'Đánh dấu QR lệch' : 'Đánh dấu QR khớp'

  function confirm() {
    if (!action || reason.trim().length < 3) return
    const payload = { id: order.id, reason }
    if (action === 'reprint') reprint.mutate(payload, { onSuccess: close })
    if (action === 'cancel') cancel.mutate(payload, { onSuccess: close })
    if (action === 'matched' || action === 'mismatch') reconcile.mutate({ ...payload, status: action }, { onSuccess: close })
  }

  function close() {
    setAction(null)
    setReason('')
  }

  function printBundle() {
    const result = openOrderPrintBundle(order)
    if (!result.receiptOpened) {
      toast.error('Trình duyệt đã chặn cửa sổ in bill.')
      return
    }
    if (order.cupLabelPlan.shouldPrint && !result.labelOpened) {
      toast.error('Bill đã mở, nhưng cửa sổ tem ly bị chặn. Bấm In/PDF cả lô tem ly để in lại.')
      return
    }
    toast.success(result.labelCount > 0 ? `Đã mở bill và ${result.labelCount} tem ly trong cùng thao tác.` : `Đã mở bill. ${result.reason}`)
  }

  function printReceipt() {
    if (!openReceiptPrint(order)) toast.error('Trình duyệt đã chặn cửa sổ in bill.')
  }

  function printCupLabels() {
    if (!order.cupLabelPlan.shouldPrint) {
      toast.info(order.cupLabelPlan.reason)
      return
    }
    if (!openCupLabelPrint(order)) toast.error('Trình duyệt đã chặn cửa sổ in tem ly.')
  }

  return (
    <>
      <WorkspaceRowActions
        actions={[
          { label: 'Xem chi tiết', icon: EyeIcon, onClick: onView },
          { label: 'In đủ bill + tem', icon: PrinterIcon, onClick: printBundle },
          { label: 'In bill 80mm', icon: PrinterIcon, onClick: printReceipt },
          { label: 'In/PDF cả lô tem ly', icon: PrinterIcon, onClick: printCupLabels },
          { label: 'Ghi nhận in lại', icon: PrinterIcon, onClick: () => setAction('reprint') },
          ...(order.paymentMethod === 'bank_qr'
            ? [
                { label: 'QR đã khớp', icon: ShieldCheckIcon, onClick: () => setAction('matched') },
                { label: 'QR bị lệch', icon: BanIcon, onClick: () => setAction('mismatch'), variant: 'destructive' as const },
              ]
            : []),
          ...(order.status !== 'cancelled'
            ? [{ label: 'Hủy hóa đơn', icon: BanIcon, onClick: () => setAction('cancel'), variant: 'destructive' as const, separator: true }]
            : []),
        ]}
      />
      <WorkspaceConfirmDialog
        open={Boolean(action)}
        onOpenChange={(open) => { if (!open) close() }}
        title={title}
        description={
          <div className='space-y-3'>
            <p>Cập nhật <span className='font-semibold text-foreground'>{order.code}</span>.</p>
            <Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder='Nhập ghi chú...' />
          </div>
        }
        confirmLabel='Xác nhận'
        variant={action === 'cancel' || action === 'mismatch' ? 'destructive' : 'default'}
        isPending={isPending}
        confirmDisabled={reason.trim().length < 3}
        onConfirm={confirm}
      />
    </>
  )
}
