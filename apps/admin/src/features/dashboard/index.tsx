import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { BarChart3Icon, BadgeDollarSign, Banknote, CalendarClock, CreditCard, Database, FileDownIcon, PlusIcon, ReceiptText } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { TopNav } from '@/components/layout/top-nav'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { WorkspaceImagePreview, WorkspaceMetricCard } from '@/components/workspace'
import { formatVnd, orderTotal, productImageUrl, type Order } from '@/features/ameo/data'
import { StatusBadge } from '@/features/ameo/display'
import { canAccessPath, useOperatorRole } from '@/features/authz/role-policy'
import { dashboardOptions, orderListOptions, productListOptions, shiftListOptions } from '@/features/ameo/queries'

export function Dashboard() {
  const { data } = useQuery(dashboardOptions())
  const { data: orders = [] } = useQuery(orderListOptions('today'))
  const { data: products = [] } = useQuery(productListOptions())
  const { data: shifts = [] } = useQuery(shiftListOptions())
  const { role } = useOperatorRole()
  const openShifts = shifts.filter((shift) => !shift.closedAt)
  const cashExpected = openShifts.reduce((sum, shift) => sum + shift.openingCashVnd + shift.cashSalesVnd, 0)
  const chartData = useMemo(() => buildHourlySales(orders), [orders])

  return (
    <>
      <Header>
        <TopNav links={topNav} className='me-auto' />
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Tổng quan vận hành</h1>
            <p className='text-muted-foreground'>Doanh thu, ca mở, QR chờ đối soát và đơn chưa lên bảng.</p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button variant='outline' asChild><Link to='/reports'><FileDownIcon className='size-4' />Xuất báo cáo</Link></Button>
            <Button asChild><Link to='/orders'><PlusIcon className='size-4' />Tạo hóa đơn</Link></Button>
          </div>
        </div>
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-6'>
          <WorkspaceMetricCard title='Doanh thu hôm nay' value={formatVnd(data?.revenue ?? 0)} icon={BadgeDollarSign} />
          <WorkspaceMetricCard title='Số đơn hôm nay' value={String(data?.orders ?? orders.length)} icon={ReceiptText} />
          <WorkspaceMetricCard title='Tiền mặt kỳ vọng' value={formatVnd(cashExpected)} icon={Banknote} />
          <WorkspaceMetricCard title='QR chờ đối soát' value={String(data?.qrPending ?? 0)} icon={CreditCard} />
          <WorkspaceMetricCard title='Lỗi đồng bộ' value={String(data?.syncFailed ?? 0)} icon={Database} tone='danger' />
          <WorkspaceMetricCard title='Ca đang mở' value={String(data?.openShifts ?? openShifts.length)} icon={CalendarClock} />
        </div>
        <div className='grid grid-cols-1 gap-4 xl:grid-cols-7'>
          <Card className='xl:col-span-4'>
            <CardHeader>
              <div className='flex items-center justify-between gap-3'>
                <div><CardTitle>Doanh thu theo giờ</CardTitle><CardDescription>Gom từ hóa đơn hôm nay trong PostgreSQL.</CardDescription></div>
                <BarChart3Icon className='size-5 text-muted-foreground' />
              </div>
            </CardHeader>
            <CardContent className='h-[310px]'>
              <ResponsiveContainer width='100%' height='100%'>
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray='3 3' vertical={false} stroke='var(--border)' />
                  <XAxis dataKey='label' tickLine={false} axisLine={false} fontSize={12} tick={{ fill: 'var(--muted-foreground)' }} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} tick={{ fill: 'var(--muted-foreground)' }} tickFormatter={(value) => String(Number(value) / 1000) + 'k'} width={44} />
                  <Tooltip
                    cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                    contentStyle={{ backgroundColor: 'var(--popover)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', color: 'var(--popover-foreground)', boxShadow: 'var(--shadow-lg)' }}
                    itemStyle={{ color: 'var(--popover-foreground)' }}
                    labelStyle={{ color: 'var(--popover-foreground)', fontWeight: 600 }}
                    formatter={(value) => [formatVnd(Number(value)), 'Doanh thu']}
                    labelFormatter={(label) => 'Khung giờ ' + label}
                  />
                  <Bar dataKey='revenue' radius={[6, 6, 0, 0]} fill='var(--chart-2)' />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card className='xl:col-span-3'>
            <CardHeader><CardTitle>Việc cần xử lý</CardTitle><CardDescription>Lối tắt tới các màn hình quản lý có thao tác.</CardDescription></CardHeader>
            <CardContent className='grid gap-2'>
              <TaskLink role={role} to='/qr-reconciliation' label='Đối soát QR' count={data?.qrPending ?? 0} />
              <TaskLink role={role} to='/cash-control' label='Kết ca và lệch tiền' count={openShifts.length} />
              <TaskLink role={role} to='/sync' label='Đồng bộ bảng' count={data?.syncFailed ?? 0} />
              <TaskLink role={role} to='/products' label='Quản lý menu' count={products.length} />
            </CardContent>
          </Card>
        </div>
        <div className='grid grid-cols-1 gap-4 xl:grid-cols-7'>
          <Card className='xl:col-span-4'>
            <CardHeader><CardTitle>Bán hàng hôm nay</CardTitle><CardDescription>Hóa đơn, thanh toán, in bill/tem ly và trạng thái lên bảng.</CardDescription></CardHeader>
            <CardContent className='space-y-3'>
              {orders.map((order) => <div key={order.id} className='grid gap-2 rounded-lg border p-3 md:grid-cols-[170px_1fr_120px_90px_90px] md:items-center'><strong>{order.code}</strong><span>{order.staffId} · {order.orderType}</span><span>{formatVnd(orderTotal(order))}</span><StatusBadge status={order.printStatus} /><StatusBadge status={order.syncStatus} /></div>)}
              {!orders.length && <div className='rounded-lg border p-6 text-center text-sm text-muted-foreground'>Chưa có hóa đơn hôm nay.</div>}
            </CardContent>
          </Card>
          <Card className='xl:col-span-3'>
            <CardHeader><CardTitle>Menu đang bán</CardTitle><CardDescription>Dữ liệu lấy từ PostgreSQL.</CardDescription></CardHeader>
            <CardContent className='space-y-3'>{products.slice(0, 5).map((product) => <div key={product.id} className='flex items-center justify-between gap-3 border-b pb-3 last:border-0'><div className='flex min-w-0 items-center gap-3'><WorkspaceImagePreview src={productImageUrl(product)} alt={product.name} /><span className='truncate font-medium'>{product.name}</span></div><span className='text-sm text-muted-foreground'>{product.variants.filter((variant) => variant.active !== false).map((variant) => formatVnd(variant.priceVnd)).join(' / ')}</span></div>)}</CardContent>
          </Card>
        </div>
      </Main>
    </>
  )
}

function TaskLink({ role, to, label, count }: { role: 'admin' | 'staff'; to: string; label: string; count: number }) {
  if (!canAccessPath(role, to)) return null
  return <Button variant='outline' className='justify-between' asChild><Link to={to}>{label} <span>{count}</span></Link></Button>
}

function buildHourlySales(orders: Order[]) {
  const buckets = Array.from({ length: 12 }, (_, index) => ({ hour: index + 8, label: String(index + 8).padStart(2, '0') + ':00', revenue: 0, cash: 0, qr: 0 }))
  for (const order of orders) {
    const hour = Number(order.time.slice(0, 2))
    const bucket = buckets.find((item) => item.hour === hour) ?? buckets[buckets.length - 1]
    const total = orderTotal(order)
    bucket.revenue += total
    if (order.paymentMethod === 'bank_qr') bucket.qr += total
    else bucket.cash += total
  }
  return buckets
}

const topNav = [
  { title: 'Tổng quan', href: '/', isActive: true, disabled: false },
  { title: 'Hóa đơn', href: '/orders', isActive: false, disabled: false },
  { title: 'Đồng bộ', href: '/sync', isActive: false, disabled: false },
  { title: 'Cài đặt', href: '/printer-settings', isActive: false, disabled: false },
]
