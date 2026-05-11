import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SaveIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { WorkspaceImagePreview } from '@/components/workspace'
import { productImageUrl } from '@/features/ameo/data'
import { categoryListOptions } from '@/features/ameo/queries'
import { useSaveCategory, useSaveProduct } from '@/features/ameo/mutations'
import { useCatalog } from './context'

export function ProductDialogs() {
  const { open, setOpen, currentProduct, currentCategory } = useCatalog()
  const { data: categories = [] } = useQuery(categoryListOptions())
  const saveProduct = useSaveProduct()
  const saveCategory = useSaveCategory()

  const productOpen = open === 'create-product' || open === 'edit-product'
  const categoryOpen = open === 'create-category' || open === 'edit-category'

  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [variantsText, setVariantsText] = useState('')
  const [active, setActive] = useState(true)
  const [recommended, setRecommended] = useState(false)
  const [printCupLabel, setPrintCupLabel] = useState(true)
  const [reason, setReason] = useState('')

  const [categoryName, setCategoryName] = useState('')
  const [sortOrder, setSortOrder] = useState(1)
  const [categoryActive, setCategoryActive] = useState(true)
  const [categoryReason, setCategoryReason] = useState('')

  useEffect(() => {
    if (!productOpen) return
    setName(currentProduct?.name ?? '')
    setCategoryId(currentProduct?.categoryId ?? categories[0]?.id ?? '')
    setImageUrl(currentProduct?.imageUrl ?? '')
    setVariantsText(currentProduct?.variants.map((variant) => `${variant.name}: ${variant.priceVnd}`).join('\n') ?? 'Ly: 25000')
    setActive(currentProduct?.active ?? true)
    setRecommended(currentProduct?.recommended ?? false)
    setPrintCupLabel(currentProduct?.printCupLabel ?? true)
    setReason('')
  }, [productOpen, currentProduct, categories])

  useEffect(() => {
    if (!categoryOpen) return
    setCategoryName(currentCategory?.name ?? '')
    setSortOrder(currentCategory?.sortOrder ?? 1)
    setCategoryActive(currentCategory?.active ?? true)
    setCategoryReason('')
  }, [categoryOpen, currentCategory])

  const productValid = name.trim().length > 0 && categoryId && variantsText.trim().length > 0 && reason.trim().length >= 3
  const categoryValid = categoryName.trim().length > 0 && categoryReason.trim().length >= 3

  return (
    <>
      <Dialog open={productOpen} onOpenChange={(value) => !value && setOpen(null)}>
        <DialogContent className='sm:max-w-xl'>
          <DialogHeader>
            <DialogTitle>{currentProduct ? 'Sửa món' : 'Thêm món'}</DialogTitle>
            <DialogDescription>Cập nhật thông tin món, giá và trạng thái bán.</DialogDescription>
          </DialogHeader>
          <div className='grid gap-4'>
            <div className='grid gap-2'><Label>Tên món</Label><Input value={name} onChange={(event) => setName(event.target.value)} placeholder='VD: Matcha latte' /></div>
            <div className='grid gap-3 sm:grid-cols-[88px_1fr] sm:items-end'>
              <WorkspaceImagePreview src={productImageUrl({ id: currentProduct?.id ?? name, name, imageUrl })} alt={name || 'Ảnh món'} imageClassName='size-20' />
              <div className='grid gap-2'>
                <Label>Ảnh món</Label>
                <Input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder='/product-images/menu_07.png hoặc URL ảnh' />
              </div>
            </div>
            <div className='grid gap-2'>
              <Label>Nhóm món</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger><SelectValue placeholder='Chọn nhóm món' /></SelectTrigger>
                <SelectContent>{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className='grid gap-2'><Label>Size/Giá</Label><Textarea value={variantsText} onChange={(event) => setVariantsText(event.target.value)} rows={4} placeholder={'M: 25000\nL: 30000'} /></div>
            <div className='grid gap-3 sm:grid-cols-3'>
              <Toggle label='Đang bán' checked={active} onCheckedChange={setActive} />
              <Toggle label='Đề xuất POS' checked={recommended} onCheckedChange={setRecommended} />
              <Toggle label='In tem ly' checked={printCupLabel} onCheckedChange={setPrintCupLabel} />
            </div>
            <div className='grid gap-2'><Label>Ghi chú</Label><Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder='Nhập ghi chú thay đổi...' /></div>
          </div>
          <DialogFooter>
            <Button disabled={!productValid || saveProduct.isPending} onClick={() => saveProduct.mutate({ id: currentProduct?.id, name, categoryId, imageUrl, variantsText, active, recommended, printCupLabel, reason }, { onSuccess: () => setOpen(null) })}>
              <SaveIcon className='size-4' /> Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={categoryOpen} onOpenChange={(value) => !value && setOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{currentCategory ? 'Sửa nhóm món' : 'Thêm nhóm món'}</DialogTitle>
            <DialogDescription>Nhóm món điều khiển category rail trên POS.</DialogDescription>
          </DialogHeader>
          <div className='grid gap-4'>
            <div className='grid gap-2'><Label>Tên nhóm</Label><Input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /></div>
            <div className='grid gap-2'><Label>Thứ tự</Label><Input type='number' value={sortOrder} onChange={(event) => setSortOrder(Number(event.target.value || 0))} /></div>
            <Toggle label='Hiện trên POS' checked={categoryActive} onCheckedChange={setCategoryActive} />
            <div className='grid gap-2'><Label>Ghi chú</Label><Textarea value={categoryReason} onChange={(event) => setCategoryReason(event.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button disabled={!categoryValid || saveCategory.isPending} onClick={() => saveCategory.mutate({ id: currentCategory?.id, name: categoryName, sortOrder, active: categoryActive, reason: categoryReason }, { onSuccess: () => setOpen(null) })}>
              <SaveIcon className='size-4' /> Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function Toggle({ label, checked, onCheckedChange }: { label: string; checked: boolean; onCheckedChange: (checked: boolean) => void }) {
  return <label className='flex items-center justify-between gap-3 rounded-md border p-3 text-sm font-medium'><span>{label}</span><Switch checked={checked} onCheckedChange={onCheckedChange} /></label>
}



