import { useEffect, useMemo, useState, type ElementType, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BadgeCheckIcon, PrinterIcon, QrCodeIcon, ReceiptTextIcon, SaveIcon, ShieldCheckIcon, TagIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ThemeSwitch } from '@/components/theme-switch'
import { WorkspaceConfirmDialog, WorkspacePageHeader } from '@/components/workspace'
import { useSaveSetting } from '@/features/ameo/mutations'
import { settingsOptions } from '@/features/ameo/queries'

type SettingsKind = 'receipt' | 'cup' | 'printer' | 'bankQr' | 'security'
type SettingValue = string | number | boolean | null
type Field = { key: string; label: string; type: 'boolean' | 'text' | 'number'; placeholder?: string }

const meta: Record<SettingsKind, { title: string; desc: string; fields: Field[] }> = {
  receipt: {
    title: 'Mẫu in bill',
    desc: 'Cấu hình bill nhiệt 58mm/80mm, nội dung hiển thị và thông tin thanh toán.',
    fields: [
      { key: 'showShopName', label: 'Hiện tên quán', type: 'boolean' },
      { key: 'shopAddress', label: 'Địa chỉ trên bill', type: 'text', placeholder: 'ĐC: 246 Lê Hồng Phong, P. Phước Hải, TP. Nha Trang' },
      { key: 'shopPhone', label: 'Số điện thoại', type: 'text', placeholder: 'ĐT: 0326 941 727' },
      { key: 'showCustomerPoints', label: 'Hiện điểm khách hàng', type: 'boolean' },
      { key: 'footerText', label: 'Dòng cảm ơn cuối bill', type: 'text', placeholder: 'AMEO xin cảm ơn !' },
      { key: 'paperWidth', label: 'Khổ giấy', type: 'text', placeholder: '80mm' },
    ],
  },
  cup: {
    title: 'Mẫu in tem ly',
    desc: 'Tem ly chỉ in cho đơn mang về có từ 2 ly trở lên để dán phân biệt từng ly.',
    fields: [
      { key: 'showProductName', label: 'Hiện tên món', type: 'boolean' },
      { key: 'showVariant', label: 'Hiện size', type: 'boolean' },
      { key: 'showNote', label: 'Hiện ghi chú đường/đá', type: 'boolean' },
      { key: 'showLabelNumber', label: 'Hiện số tem 1/3', type: 'boolean' },
      { key: 'onlyTakeaway', label: 'Chỉ in đơn mang về', type: 'boolean' },
      { key: 'minimumCups', label: 'Số ly tối thiểu mới in', type: 'number', placeholder: '2' },
      { key: 'labelWidthMm', label: 'Rộng tem', type: 'number', placeholder: '50' },
      { key: 'labelHeightMm', label: 'Cao tem', type: 'number', placeholder: '30' },
    ],
  },
  printer: {
    title: 'Cài đặt máy in',
    desc: 'Tách máy in bill và máy in tem ly, cấu hình cách in tại quầy.',
    fields: [
      { key: 'receiptPrinter', label: 'Máy in bill', type: 'text', placeholder: 'iTP5 - Thermal Receipt Printer' },
      { key: 'receiptPrintableWidthMm', label: 'Vùng in bill', type: 'number', placeholder: '72' },
      { key: 'receiptCharsPerLine', label: 'Ký tự mỗi dòng bill', type: 'number', placeholder: '42' },
      { key: 'receiptFeedLines', label: 'Dòng đẩy giấy cuối bill', type: 'number', placeholder: '4' },
      { key: 'cupLabelPrinter', label: 'Máy in tem ly', type: 'text', placeholder: 'Xprinter XP-350B' },
      { key: 'cupLabelWidthMm', label: 'Rộng tem ly', type: 'number', placeholder: '50' },
      { key: 'cupLabelHeightMm', label: 'Cao tem ly', type: 'number', placeholder: '30' },
      { key: 'mode', label: 'Kiểu kết nối', type: 'text', placeholder: 'browser' },
      { key: 'fallbackBrowserPrint', label: 'Cho phép in bằng trình duyệt', type: 'boolean' },
    ],
  },
  bankQr: {
    title: 'Cài đặt QR ngân hàng',
    desc: 'Cấu hình thông tin chuyển khoản dùng khi đơn thanh toán QR.',
    fields: [
      { key: 'enabled', label: 'Bật thanh toán QR', type: 'boolean' },
      { key: 'bankName', label: 'Ngân hàng', type: 'text', placeholder: 'VD: Vietcombank' },
      { key: 'accountMasked', label: 'Số tài khoản hiển thị', type: 'text', placeholder: '****1234' },
      { key: 'transferContent', label: 'Nội dung chuyển khoản', type: 'text', placeholder: 'AMEO {orderCode}' },
      { key: 'requireBankTxnRef', label: 'Bắt buộc mã giao dịch', type: 'boolean' },
    ],
  },
  security: {
    title: 'Bảo mật & phân quyền',
    desc: 'Cấu hình quyền vận hành và thời gian phiên làm việc.',
    fields: [
      { key: 'requireLoginForShift', label: 'Yêu cầu đăng nhập khi mở ca', type: 'boolean' },
      { key: 'allowManagerConfig', label: 'Quản lý được sửa cấu hình', type: 'boolean' },
      { key: 'lockInactiveStaff', label: 'Khóa nhân viên đã nghỉ', type: 'boolean' },
      { key: 'sessionMinutes', label: 'Thời lượng phiên', type: 'number', placeholder: '480' },
    ],
  },
}

export function SettingsOpsPage({ kind }: { kind: SettingsKind }) {
  const item = meta[kind]
  const { data: settings } = useQuery(settingsOptions())
  const saved = settings?.[kind]?.value
  const [values, setValues] = useState<Record<string, SettingValue>>({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [reason, setReason] = useState('')
  const save = useSaveSetting()

  useEffect(() => {
    setValues(Object.fromEntries(item.fields.map((field) => [field.key, saved?.[field.key] ?? defaultValue(field)])))
  }, [item.fields, saved])

  const canSave = useMemo(() => reason.trim().length >= 3 && item.fields.every((field) => values[field.key] !== undefined), [item.fields, reason, values])

  function setValue(key: string, value: SettingValue) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  return (
    <>
      <Header fixed><Search className='me-auto' /><ThemeSwitch /><ConfigDrawer /><ProfileDropdown /></Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <WorkspacePageHeader title={item.title} description={item.desc} />
        <div className='grid gap-4 xl:grid-cols-[1fr_420px]'>
          <Card>
            <CardHeader>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription>{settings?.[kind]?.updatedAt ? `Cập nhật lần cuối: ${new Date(settings[kind].updatedAt!).toLocaleString('vi-VN')}` : 'Đang dùng cấu hình mặc định.'}</CardDescription>
            </CardHeader>
            <CardContent className='grid gap-4'>
              {item.fields.map((field) => (
                <SettingField key={field.key} field={field} value={values[field.key]} onChange={(value) => setValue(field.key, value)} />
              ))}
              <Button className='mt-2 w-fit' onClick={() => setConfirmOpen(true)}><SaveIcon className='size-4' />Lưu cấu hình</Button>
            </CardContent>
          </Card>
          <SettingsPreview kind={kind} values={values} />
        </div>
      </Main>
      <WorkspaceConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title='Lưu cấu hình'
        description={<div className='space-y-3'><p>Lưu thay đổi cho <span className='font-semibold text-foreground'>{item.title}</span>.</p><Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder='Nhập lý do thay đổi...' /></div>}
        confirmLabel='Lưu'
        isPending={save.isPending}
        confirmDisabled={!canSave}
        onConfirm={() => canSave && save.mutate({ key: kind, group: kind, value: values, reason }, { onSuccess: () => { setConfirmOpen(false); setReason('') } })}
      />
    </>
  )
}

function SettingsPreview({ kind, values }: { kind: SettingsKind; values: Record<string, SettingValue> }) {
  if (kind === 'receipt') {
    return <PreviewCard icon={ReceiptTextIcon} title='Preview bill'><ReceiptPreview values={values} /></PreviewCard>
  }
  if (kind === 'cup') {
    return <PreviewCard icon={TagIcon} title='Preview tem ly'><CupLabelPreview values={values} /></PreviewCard>
  }
  if (kind === 'printer') {
    return <PreviewCard icon={PrinterIcon} title='Luồng in'><PrinterPreview values={values} /></PreviewCard>
  }
  if (kind === 'bankQr') {
    return <PreviewCard icon={QrCodeIcon} title='Preview QR'><div className='grid place-items-center rounded-md border bg-muted p-8'><QrCodeIcon className='size-24 text-muted-foreground' /></div><PreviewLine label='Ngân hàng' value={String(values.bankName || 'Chưa nhập')} /><PreviewLine label='Tài khoản' value={String(values.accountMasked || 'Chưa nhập')} /><PreviewLine label='Nội dung' value={String(values.transferContent || 'AMEO {orderCode}')} /><PreviewLine label='Bắt mã GD' value={values.requireBankTxnRef ? 'Có' : 'Không'} /></PreviewCard>
  }
  return <PreviewCard icon={ShieldCheckIcon} title='Ma trận quyền'><PreviewLine label='Admin' value='Toàn quyền quản trị, cấu hình, báo cáo, nhân viên' /><PreviewLine label='Nhân viên' value='Bán hàng, hóa đơn, ca làm, QR/kết ca' /><PreviewLine label='Đăng nhập mở ca' value={values.requireLoginForShift ? 'Bắt buộc' : 'Không bắt buộc'} /><PreviewLine label='Khóa nhân viên nghỉ' value={values.lockInactiveStaff ? 'Bật' : 'Tắt'} /><PreviewLine label='Phiên' value={`${values.sessionMinutes || 480} phút`} /></PreviewCard>
}

function PreviewCard({ icon: Icon, title, children }: { icon: ElementType; title: string; children: ReactNode }) {
  return <Card><CardHeader><CardTitle className='flex items-center gap-2'><Icon className='size-5' />{title}</CardTitle><CardDescription>Cập nhật theo form bên trái trước khi lưu.</CardDescription></CardHeader><CardContent className='grid gap-3'>{children}<div className='flex items-center gap-2 text-xs text-muted-foreground'><BadgeCheckIcon className='size-4' />Lưu sẽ ghi vào PostgreSQL và audit log.</div></CardContent></Card>
}

function ReceiptPreview({ values }: { values: Record<string, SettingValue> }) {
  const address = String(values.shopAddress || 'ĐC: 246 Lê Hồng Phong, P. Phước Hải, TP. Nha Trang')
  const phone = String(values.shopPhone || 'ĐT: 0326 941 727')
  const footer = String(values.footerText || 'AMEO xin cảm ơn !')
  return (
    <div className='rounded-md border bg-[linear-gradient(135deg,#4a382c,#251b16)] p-5 shadow-inner'>
      <div className='mx-auto min-h-[620px] w-[320px] rounded-[2px] bg-[#f8f7eb] px-6 py-10 font-mono text-[13px] leading-tight text-zinc-800 shadow-xl ring-1 ring-black/10'>
        <div className='text-center'>
          {values.showShopName && <img src='/images/logo.jpg' alt='A MEO Tea & Coffee' className='mx-auto mb-2 size-20 object-contain grayscale' />}
          <div className='text-[28px] font-black leading-none tracking-wide'>A MEO</div>
          <div className='text-[14px] font-bold'>_Tea & Coffee_</div>
          <div className='mx-auto mt-2 max-w-[260px] text-[13px] font-bold'>{address}</div>
          <div className='mt-1 text-[14px] font-bold'>{phone}</div>
        </div>

        <div className='mt-5 grid grid-cols-[92px_1fr] items-end gap-3'>
          <div className='w-fit rounded-2xl border border-zinc-700 px-3 py-2 text-[17px] font-bold'>Mang về</div>
          <div className='text-center'>
            <div className='text-[17px] font-black'>PHIẾU TÍNH TIỀN</div>
            <div className='text-[17px] tracking-widest'>HD012034</div>
          </div>
        </div>

        <div className='mt-4 grid grid-cols-[1fr_1.35fr] gap-4 text-[16px]'>
          <div>NV: Văn Hơn</div>
          <div>Giờ in: 07/05/2026 08:48</div>
        </div>

        <div className='mt-3 grid grid-cols-[1.4fr_.8fr_.55fr_1fr] border-b border-dashed border-zinc-500 pb-1 text-[16px] font-black'>
          <div>Tên hàng</div>
          <div className='text-right'>Đ.Giá</div>
          <div className='text-center'>SL</div>
          <div className='text-right'>Thành tiền</div>
        </div>
        <div className='grid grid-cols-[1.4fr_.8fr_.55fr_1fr] border-b border-dashed border-zinc-400 py-2 text-[16px]'>
          <div>Sữa Đá</div>
          <div className='text-right'>20,000</div>
          <div className='text-center'>x 1</div>
          <div className='text-right'>20,000</div>
        </div>

        <ReceiptTotal label='Tổng tiền hàng:' value='20,000' />
        <ReceiptTotal label='Chiết khấu:' value='0' />
        <ReceiptTotal label='Tổng Cộng:' value='20,000' strong />

        {values.showCustomerPoints && (
          <div className='mx-auto mt-3 max-w-[250px] text-center text-[16px]'>Anh/chị: Khách lẻ Tổng điểm: 0 (1 điểm = 1.000 đ)</div>
        )}

        <div className='mt-20 text-center text-[18px] font-black italic'>{footer}</div>
      </div>
    </div>
  )
}

function ReceiptTotal({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className={`mt-2 grid grid-cols-[1fr_1fr] text-[17px] ${strong ? 'font-black' : ''}`}><div>{label}</div><div className='text-right'>{value}</div></div>
}

function CupLabelPreview({ values }: { values: Record<string, SettingValue> }) {
  return (
    <div className='grid gap-3'>
      <div className='rounded-md border bg-muted/40 p-3 text-sm'>
        <div className='font-medium'>Luật in tem</div>
        <div className='text-muted-foreground'>Chỉ in khi đơn mang về và tổng số ly từ {Number(values.minimumCups || 2)} trở lên. Đơn 1 ly không in vì không cần phân biệt.</div>
      </div>
      <div className='mx-auto w-64 rounded-sm bg-white p-4 font-mono text-sm text-black shadow-sm ring-1 ring-border'>
        {values.showLabelNumber && <div className='text-right text-xs'>1/3</div>}
        {values.showProductName && <div className='text-lg font-black'>Sữa Đá</div>}
        {values.showVariant && <div>Size: Ly</div>}
        {values.showNote && <div>Ghi chú: ít đá</div>}
        <div className='mt-3 border-t border-dashed border-black pt-2 text-xs'>HD012034 · Mang về</div>
      </div>
      <PreviewLine label='Máy tem' value='Xprinter XP-350B · USB · 203DPI' />
      <PreviewLine label='Khổ tem' value={`${values.labelWidthMm || 50} x ${values.labelHeightMm || 30} mm`} />
    </div>
  )
}

function PrinterPreview({ values }: { values: Record<string, SettingValue> }) {
  return (
    <div className='grid gap-3'>
      <div className='rounded-md border bg-muted/40 p-3 text-sm'>
        <div className='font-semibold'>Tư vấn triển khai</div>
        <div className='mt-1 text-muted-foreground'>Bill iTP5 ưu tiên in qua IP/LAN nếu cấu hình được. Tem ly Xprinter XP-350B là USB/local, nên dùng trình duyệt mở bản in hoặc Save as PDF rồi in trên laptop/máy tính đang cắm USB. Tất cả lô in giữ trong web/admin, không đẩy rời sang Google Drive.</div>
      </div>
      <PreviewLine label='Máy in bill' value={String(values.receiptPrinter || 'iTP5 - Thermal Receipt Printer')} />
      <PreviewLine label='Thông số bill' value={`80mm · ${values.receiptPrintableWidthMm || 72}mm vùng in · ${values.receiptCharsPerLine || 42} ký tự/dòng`} />
      <PreviewLine label='Lệnh in bill' value='EPSON ESC/POS · USB/RS232/Ethernet' />
      <PreviewLine label='Canh mất chữ' value={`Giữ lề, giới hạn ${values.receiptCharsPerLine || 42} ký tự/dòng, đẩy ${values.receiptFeedLines || 4} dòng cuối bill`} />
      <PreviewLine label='Máy in tem ly' value={String(values.cupLabelPrinter || 'Xprinter XP-350B')} />
      <PreviewLine label='Thông số tem' value={`USB · 203DPI · giấy 20-82mm · tem ${values.cupLabelWidthMm || 50}x${values.cupLabelHeightMm || 30}mm`} />
      <PreviewLine label='Mode' value={String(values.mode || 'browser')} />
      <PreviewLine label='Fallback trình duyệt' value={values.fallbackBrowserPrint ? 'Bật' : 'Tắt'} />
    </div>
  )
}

function PreviewLine({ label, value }: { label: string; value: ReactNode }) {
  return <div className='flex items-start justify-between gap-4 rounded-md border p-3 text-sm'><span className='text-muted-foreground'>{label}</span><span className='text-right font-medium'>{value}</span></div>
}

function SettingField({ field, value, onChange }: { field: Field; value: SettingValue; onChange: (value: SettingValue) => void }) {
  if (field.type === 'boolean') {
    return <label className='flex items-center justify-between rounded-md border p-3 text-sm font-medium'><span>{field.label}</span><Switch checked={Boolean(value)} onCheckedChange={onChange} /></label>
  }
  return (
    <div className='grid gap-2 rounded-md border p-3'>
      <Label>{field.label}</Label>
      <Input type={field.type === 'number' ? 'number' : 'text'} value={String(value ?? '')} placeholder={field.placeholder} onChange={(event) => onChange(field.type === 'number' ? Number(event.target.value || 0) : event.target.value)} />
    </div>
  )
}

function defaultValue(field: Field): SettingValue {
  if (field.type === 'boolean') return true
  if (field.type === 'number') return 0
  return field.placeholder ?? ''
}

