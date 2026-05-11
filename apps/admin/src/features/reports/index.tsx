import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileDownIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { WorkspacePageHeader } from '@/components/workspace'
import { formatVnd, orderTotal, type Order, type Shift, type SyncJob } from '@/features/ameo/data'
import { dashboardOptions, orderListOptions, shiftListOptions, syncListOptions } from '@/features/ameo/queries'

type ExportSpec = {
  id: string
  label: string
  filename: string
  rows: () => Array<Record<string, string | number>>
}

export function ReportsPage() {
  const { data: summary } = useQuery(dashboardOptions())
  const { data: orders = [], isLoading: ordersLoading } = useQuery(orderListOptions('all'))
  const { data: shifts = [], isLoading: shiftsLoading } = useQuery(shiftListOptions())
  const { data: syncJobs = [], isLoading: syncLoading } = useQuery(syncListOptions())
  const loading = ordersLoading || shiftsLoading || syncLoading

  const exports = useMemo<ExportSpec[]>(() => [
    {
      id: 'daily',
      label: 'Doanh thu theo ngày',
      filename: 'bao-cao-doanh-thu-ngay.csv',
      rows: () => [{
        ngay_xuat: new Date().toLocaleDateString('vi-VN'),
        tong_don: summary?.orders ?? orders.length,
        tong_doanh_thu: summary?.revenue ?? orders.reduce((sum, order) => sum + orderTotal(order), 0),
        qr_cho_doi_soat: summary?.qrPending ?? 0,
        loi_dong_bo: summary?.syncFailed ?? 0,
      }],
    },
    {
      id: 'shift',
      label: 'Doanh thu theo ca',
      filename: 'bao-cao-doanh-thu-ca.csv',
      rows: () => shifts.map((shift) => shiftRow(shift)),
    },
    {
      id: 'orders',
      label: 'Chi tiết hóa đơn',
      filename: 'chi-tiet-hoa-don.csv',
      rows: () => orders.map((order) => orderRow(order)),
    },
    {
      id: 'items',
      label: 'Chi tiết món bán',
      filename: 'chi-tiet-mon-ban.csv',
      rows: () => orders.flatMap((order) => order.items.map((item) => ({
        ma_hoa_don: order.code,
        gio: order.time,
        nhan_vien: order.staffId,
        ten_mon: item.name,
        size: item.variant,
        so_luong: item.quantity,
        don_gia: item.unitPriceVnd,
        thanh_tien: item.unitPriceVnd * item.quantity,
        ghi_chu: item.note ?? '',
      }))),
    },
    {
      id: 'payments',
      label: 'Thanh toán tiền mặt/QR',
      filename: 'thanh-toan-tien-mat-qr.csv',
      rows: () => orders.map((order) => ({
        ma_hoa_don: order.code,
        gio: order.time,
        nhan_vien: order.staffId,
        phuong_thuc: order.paymentMethod === 'bank_qr' ? 'QR ngân hàng' : 'Tiền mặt',
        so_tien: orderTotal(order),
        doi_soat: order.reconciliationStatus,
        trang_thai: order.status,
      })),
    },
    {
      id: 'cash-delta',
      label: 'Lệch tiền cuối ca',
      filename: 'lech-tien-cuoi-ca.csv',
      rows: () => shifts.map((shift) => ({
        ma_ca: shift.code,
        nhan_vien: shift.staffId,
        mo_ca: shift.openedAt,
        dong_ca: shift.closedAt ?? '',
        tien_dau_ca: shift.openingCashVnd,
        tien_mat_ban_hang: shift.cashSalesVnd,
        tien_mat_du_kien: shift.openingCashVnd + shift.cashSalesVnd,
        tien_thuc_dem: shift.countedCashVnd ?? '',
        lech_tien: shift.countedCashVnd === undefined ? '' : shift.countedCashVnd - (shift.openingCashVnd + shift.cashSalesVnd),
        ghi_chu: shift.deltaReason ?? '',
      })),
    },
    {
      id: 'sync',
      label: 'Trạng thái đồng bộ Sheet',
      filename: 'trang-thai-dong-bo-sheet.csv',
      rows: () => syncJobs.map((job) => syncRow(job)),
    },
  ], [orders, shifts, summary, syncJobs])

  function exportCsv(spec: ExportSpec) {
    const rows = spec.rows()
    if (!rows.length) {
      toast.warning('Chưa có dữ liệu để xuất.')
      return
    }
    downloadCsv(spec.filename, rows)
    toast.success(`Đã xuất ${spec.label}.`)
  }

  return (
    <>
      <Header fixed><Search className='me-auto' /><ThemeSwitch /><ConfigDrawer /><ProfileDropdown /></Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <WorkspacePageHeader title='Báo cáo' description='Xuất CSV từ dữ liệu đang lưu trong hệ thống.' />
        <div className='grid gap-4 lg:grid-cols-[1fr_360px]'>
          <Card>
            <CardHeader><CardTitle>Gói xuất báo cáo</CardTitle></CardHeader>
            <CardContent className='grid gap-2'>
              {exports.map((item) => (
                <Button key={item.id} variant='outline' className='justify-start' disabled={loading} onClick={() => exportCsv(item)}>
                  <FileDownIcon className='size-4' />{item.label}
                </Button>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Kiểm soát số liệu</CardTitle></CardHeader>
            <CardContent className='space-y-3'>
              <Info label='Tổng đơn' value={String(summary?.orders ?? orders.length)} />
              <Info label='Tổng doanh thu' value={formatVnd(summary?.revenue ?? orders.reduce((sum, order) => sum + orderTotal(order), 0))} />
              <Info label='QR chờ đối soát' value={String(summary?.qrPending ?? 0)} />
              <Info label='Lỗi đồng bộ' value={String(summary?.syncFailed ?? 0)} />
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  )
}

function orderRow(order: Order) {
  return {
    ma_hoa_don: order.code,
    gio: order.time,
    nhan_vien: order.staffId,
    ca: order.shiftId,
    loai_don: order.orderType,
    thanh_toan: order.paymentMethod === 'bank_qr' ? 'QR ngân hàng' : 'Tiền mặt',
    tong_tien: orderTotal(order),
    chiet_khau: order.discountVnd,
    trang_thai: order.status,
    dong_bo: order.syncStatus,
    doi_soat: order.reconciliationStatus,
  }
}

function shiftRow(shift: Shift) {
  return {
    ma_ca: shift.code,
    nhan_vien: shift.staffId,
    mo_ca: shift.openedAt,
    dong_ca: shift.closedAt ?? '',
    tien_dau_ca: shift.openingCashVnd,
    tien_mat: shift.cashSalesVnd,
    qr_ngan_hang: shift.bankQrSalesVnd,
    tien_thuc_dem: shift.countedCashVnd ?? '',
    da_duyet: shift.approved ? 'Có' : 'Không',
  }
}

function syncRow(job: SyncJob) {
  return {
    ma_job: job.id,
    su_kien: job.entity,
    ma_ghi: job.entityId,
    sheet: job.sheet,
    trang_thai: job.status,
    lan_thu: job.attempts,
    loi_cuoi: job.lastError ?? '',
    cap_nhat: job.updatedAt,
  }
}

function downloadCsv(filename: string, rows: Array<Record<string, string | number>>) {
  const headers = Object.keys(rows[0] ?? {})
  const csv = [headers.join(','), ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(','))].join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function csvCell(value: string | number | undefined) {
  const text = String(value ?? '')
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function Info({ label, value }: { label: string; value: string }) { return <div className='flex items-center justify-between gap-4 text-sm'><span className='text-muted-foreground'>{label}</span><strong>{value}</strong></div> }