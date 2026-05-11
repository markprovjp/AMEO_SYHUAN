import { FileTextIcon, PrinterIcon, TagsIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { WorkspaceDetailField, WorkspaceDetailSection, WorkspaceDetailSheet, WorkspaceImagePreview } from '@/components/workspace'
import { formatVnd, orderTotal, staffName, type Order } from '@/features/ameo/data'
import { StatusBadge } from '@/features/ameo/display'
import { openCupLabelPrint, openOrderPrintBundle, openReceiptPrint } from './print-documents'

type OrderDetailSheetProps = {
  order: Order | null
  open: boolean
  onOpenChange: (value: boolean) => void
  onReprint: (order: Order) => void
  onCancel: (order: Order) => void
}

export function OrderDetailSheet({ order, open, onOpenChange, onReprint, onCancel }: OrderDetailSheetProps) {
  if (!order) return null

  function printBundle() {
    if (!order) return
    const result = openOrderPrintBundle(order)
    if (!result.receiptOpened) {
      toast.error('Trình duyệt đã chặn cửa sổ in bill.')
      return
    }
    if (order.cupLabelPlan.shouldPrint && !result.labelOpened) {
      toast.error('Bill đã mở, nhưng cửa sổ tem ly bị chặn. Bấm In tem ly để in lại cả lô tem.')
      return
    }
    toast.success(result.labelCount > 0 ? `Đã mở bill và ${result.labelCount} tem ly trong cùng thao tác.` : `Đã mở bill. ${result.reason}`)
  }

  function printReceipt() {
    if (!order) return
    if (!openReceiptPrint(order)) toast.error('Trình duyệt đã chặn cửa sổ in bill.')
  }

  function printCupLabels() {
    if (!order) return
    if (!order.cupLabelPlan.shouldPrint) {
      toast.info(order.cupLabelPlan.reason)
      return
    }
    if (!openCupLabelPrint(order)) toast.error('Trình duyệt đã chặn cửa sổ in tem ly.')
  }

  return (
    <WorkspaceDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={order.code}
      subtitle={`${staffName(order.staffId)} · ${order.time} · ${order.orderType}`}
      status={<StatusBadge status={order.status} />}
      primaryActions={
        <>
          <Button size='sm' onClick={printBundle}><PrinterIcon className='size-4' />In đủ bill + tem</Button>
          <Button size='sm' variant='outline' onClick={printReceipt}><PrinterIcon className='size-4' />In bill</Button>
          <Button size='sm' variant='outline' onClick={printCupLabels}><TagsIcon className='size-4' />In tem ly</Button>
          <Button size='sm' variant='outline' onClick={() => onReprint(order)}><FileTextIcon className='size-4' />Ghi nhận in lại</Button>
          <Button size='sm' variant='destructive' disabled={order.status === 'cancelled'} onClick={() => onCancel(order)}>Hủy đơn</Button>
        </>
      }
    >
      <WorkspaceDetailSection title='Thanh toán'>
        <WorkspaceDetailField label='Tổng tiền' value={formatVnd(orderTotal(order))} />
        <WorkspaceDetailField label='Giảm giá' value={formatVnd(order.discountVnd)} />
        <WorkspaceDetailField label='Phương thức' value={order.paymentMethod === 'bank_qr' ? 'QR ngân hàng' : 'Tiền mặt'} />
        <WorkspaceDetailField label='Đối soát QR' value={<StatusBadge status={order.reconciliationStatus} />} />
      </WorkspaceDetailSection>
      <WorkspaceDetailSection title='Món trong hóa đơn'>
        <div className='grid gap-3'>
          {order.items.map((item) => (
            <div key={`${item.name}-${item.variant}`} className='flex items-center gap-3 rounded-md border p-3'>
              <WorkspaceImagePreview src={item.imageUrl} alt={item.name} />
              <div className='min-w-0 flex-1'>
                <div className='font-medium'>{item.name} {item.variant}</div>
                <div className='text-sm text-muted-foreground'>{item.quantity} x {formatVnd(item.unitPriceVnd)}{item.note ? ` · ${item.note}` : ''}</div>
              </div>
            </div>
          ))}
        </div>
      </WorkspaceDetailSection>
      <WorkspaceDetailSection title='Tin cậy vận hành'>
        <WorkspaceDetailField label='In bill' value={<StatusBadge status={order.printStatus} />} />
        <WorkspaceDetailField label='Tem ly' value={order.cupLabelPlan.shouldPrint ? `${order.cupLabelPlan.totalLabels} tem / 1 lệnh in` : 'Không in'} />
        <WorkspaceDetailField label='Luật in tem' value={order.cupLabelPlan.reason} stacked />
        <WorkspaceDetailField label='Liên kết' value={order.cupLabelPlan.shouldPrint ? `Hóa đơn ${order.code} đang giữ cả lô ${order.cupLabelPlan.totalLabels} tem, bấm một lần để in đủ.` : 'Không có lô tem cần in.'} stacked />
        <WorkspaceDetailField label='Google Sheets' value={<StatusBadge status={order.syncStatus} />} />
      </WorkspaceDetailSection>
      {order.cupLabelPlan.labels.length > 0 && (
        <WorkspaceDetailSection title='Tem ly cần dán (1 lệnh in)'>
          <div className='grid gap-2 sm:grid-cols-2'>
            {order.cupLabelPlan.labels.map((label) => (
              <div key={label.id} className='rounded-md border bg-muted/40 p-3 font-mono text-sm'>
                <div className='text-xs text-muted-foreground'>Tem {label.labelNo}/{label.totalLabels}</div>
                <div className='mt-1 font-semibold'>{label.text}</div>
              </div>
            ))}
          </div>
        </WorkspaceDetailSection>
      )}
    </WorkspaceDetailSheet>
  )
}
