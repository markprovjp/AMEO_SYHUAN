import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2Icon, PlusIcon, ReceiptTextIcon, Trash2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { WorkspaceImagePreview } from '@/components/workspace'
import { formatVnd, productImageUrl } from '@/features/ameo/data'
import { useCreateOrder } from '@/features/ameo/mutations'
import { productListOptions, shiftListOptions } from '@/features/ameo/queries'

const newLine = () => ({ productId: '', variantId: '', quantity: 1, note: '' })

type OrderLine = ReturnType<typeof newLine>

type CreateOrderDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateOrderDialog({ open, onOpenChange }: CreateOrderDialogProps) {
  const { data: products = [] } = useQuery(productListOptions())
  const { data: shifts = [] } = useQuery(shiftListOptions())
  const createOrder = useCreateOrder()
  const openShifts = useMemo(() => shifts.filter((shift) => !shift.closedAt), [shifts])

  const [shiftId, setShiftId] = useState('')
  const [orderType, setOrderType] = useState<'takeaway' | 'dine_in'>('takeaway')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_qr'>('cash')
  const [discountAmount, setDiscountAmount] = useState(0)
  const [lines, setLines] = useState<OrderLine[]>([newLine()])

  useEffect(() => {
    if (!open) return
    setShiftId(openShifts[0]?.id ?? '')
    setOrderType('takeaway')
    setPaymentMethod('cash')
    setDiscountAmount(0)
    setLines([newLine()])
  }, [open, openShifts])

  const activeProducts = useMemo(() => products.filter((product) => product.active && product.variants.some((variant) => variant.active !== false && variant.id)), [products])

  function updateLine(index: number, patch: Partial<OrderLine>) {
    setLines((current) => current.map((line, lineIndex) => lineIndex === index ? { ...line, ...patch } : line))
  }

  function selectProduct(index: number, productId: string) {
    const product = activeProducts.find((item) => item.id === productId)
    const variant = product?.variants.find((item) => item.active !== false && item.id)
    updateLine(index, { productId, variantId: variant?.id ?? '' })
  }

  const total = useMemo(() => {
    const subtotal = lines.reduce((sum, line) => {
      const product = activeProducts.find((item) => item.id === line.productId)
      const variant = product?.variants.find((item) => item.id === line.variantId)
      return sum + (variant?.priceVnd ?? 0) * Math.max(1, Number(line.quantity) || 1)
    }, 0)
    return Math.max(0, subtotal - Math.max(0, discountAmount || 0))
  }, [activeProducts, discountAmount, lines])

  const validLines = lines.filter((line) => line.productId && line.variantId && Number(line.quantity) > 0)
  const canSubmit = Boolean(shiftId) && validLines.length > 0 && !createOrder.isPending

  function submit() {
    if (!canSubmit) return
    createOrder.mutate({
      shiftId,
      orderType,
      paymentMethod,
      discountAmount: Math.max(0, discountAmount || 0),
      items: validLines.map((line) => ({
        productId: line.productId,
        variantId: line.variantId,
        quantity: Math.max(1, Number(line.quantity) || 1),
        note: line.note.trim() || undefined,
      })),
    }, { onSuccess: () => onOpenChange(false) })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle>Lập hóa đơn nhanh</DialogTitle>
          <DialogDescription>Chọn ca, món và phương thức thanh toán. Hóa đơn lưu vào DB; nếu đơn mang về có nhiều ly, hệ thống tạo một lô tem ly gắn với hóa đơn để in một lần.</DialogDescription>
        </DialogHeader>

        <div className='grid gap-4'>
          <div className='grid gap-3 md:grid-cols-3'>
            <div className='grid gap-2'>
              <Label>Ca bán hàng</Label>
              <Select value={shiftId} onValueChange={setShiftId}>
                <SelectTrigger className='w-full'><SelectValue placeholder='Chọn ca đang mở' /></SelectTrigger>
                <SelectContent>
                  {openShifts.map((shift) => <SelectItem key={shift.id} value={shift.id}>{shift.code} · {shift.staffId}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-2'>
              <Label>Loại đơn</Label>
              <Select value={orderType} onValueChange={(value) => setOrderType(value as 'takeaway' | 'dine_in')}>
                <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='takeaway'>Mang về</SelectItem>
                  <SelectItem value='dine_in'>Dùng tại quán</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-2'>
              <Label>Thanh toán</Label>
              <Select value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as 'cash' | 'bank_qr')}>
                <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='cash'>Tiền mặt</SelectItem>
                  <SelectItem value='bank_qr'>QR ngân hàng</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='grid gap-3'>
            {lines.map((line, index) => {
              const product = activeProducts.find((item) => item.id === line.productId)
              const variants = product?.variants.filter((variant) => variant.active !== false && variant.id) ?? []
              return (
                <div key={index} className='grid gap-2 rounded-md border p-3 md:grid-cols-[64px_1.2fr_0.8fr_90px_1fr_40px] md:items-end'>
                  <div className='grid gap-2'>
                    <Label>Ảnh</Label>
                    <WorkspaceImagePreview src={product ? productImageUrl(product) : undefined} alt={product?.name ?? 'Ảnh món'} />
                  </div>
                  <div className='grid gap-2'>
                    <Label>Món</Label>
                    <Select value={line.productId} onValueChange={(value) => selectProduct(index, value)}>
                      <SelectTrigger className='w-full'><SelectValue placeholder='Chọn món' /></SelectTrigger>
                      <SelectContent>{activeProducts.map((item) => <SelectItem key={item.id} value={item.id}><span className='flex items-center gap-2'><img src={productImageUrl(item)} alt='' className='size-7 rounded object-cover' />{item.name}</span></SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className='grid gap-2'>
                    <Label>Size</Label>
                    <Select value={line.variantId} onValueChange={(value) => updateLine(index, { variantId: value })} disabled={!product}>
                      <SelectTrigger className='w-full'><SelectValue placeholder='Chọn size' /></SelectTrigger>
                      <SelectContent>{variants.map((variant) => <SelectItem key={variant.id} value={variant.id!}>{variant.name} · {formatVnd(variant.priceVnd)}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className='grid gap-2'>
                    <Label>SL</Label>
                    <Input type='number' min={1} value={line.quantity} onChange={(event) => updateLine(index, { quantity: Number(event.target.value || 1) })} />
                  </div>
                  <div className='grid gap-2'>
                    <Label>Ghi chú món</Label>
                    <Input value={line.note} onChange={(event) => updateLine(index, { note: event.target.value })} placeholder='ít đá, 50% đường...' />
                  </div>
                  <Button type='button' variant='ghost' size='icon' disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_, lineIndex) => lineIndex !== index))}>
                    <Trash2Icon className='size-4' />
                  </Button>
                </div>
              )
            })}
          </div>

          <div className='flex flex-col gap-3 md:flex-row md:items-end md:justify-between'>
            <Button type='button' variant='outline' onClick={() => setLines((current) => [...current, newLine()])}>
              <PlusIcon className='size-4' /> Thêm món
            </Button>
            <div className='grid gap-2 md:w-64'>
              <Label>Chiết khấu</Label>
              <Input type='number' min={0} value={discountAmount} onChange={(event) => setDiscountAmount(Number(event.target.value || 0))} />
            </div>
            <div className='rounded-md border px-4 py-3 text-right'>
              <div className='text-xs text-muted-foreground'>Tổng tạm tính</div>
              <div className='text-xl font-semibold'>{formatVnd(total)}</div>
            </div>
          </div>

          {!openShifts.length && <Textarea readOnly value='Chưa có ca đang mở. Mở ca trước khi lập hóa đơn.' />}
        </div>

        <DialogFooter>
          <Button onClick={submit} disabled={!canSubmit}>
            {createOrder.isPending ? <Loader2Icon className='size-4 animate-spin' /> : <ReceiptTextIcon className='size-4' />}
            Tạo hóa đơn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

