import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { FileDownIcon, PlusIcon } from 'lucide-react'

import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ConfigDrawer } from '@/components/config-drawer'
import { Button } from '@/components/ui/button'
import { WorkspacePageHeader } from '@/components/workspace'
import { CreateOrderDialog } from './create-order-dialog'
import { OrdersTable } from './orders-table'

export function OrdersPage({ mode = 'all', onlyQr = false }: { mode?: 'today' | 'all'; onlyQr?: boolean }) {
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <WorkspacePageHeader
          title={onlyQr ? 'Đối soát QR' : mode === 'today' ? 'Bán hàng hôm nay' : 'Hóa đơn'}
          description={onlyQr ? 'Đối chiếu QR với sao kê ngân hàng. Kiểm tra trạng thái thanh toán QR.' : 'Lập hóa đơn, xem lịch sử, in đủ bill + cả lô tem ly liên kết với đơn và theo dõi đồng bộ.'}
          actions={
            <div className='flex flex-wrap gap-2'>
              <Button variant='outline' asChild><Link to='/reports'><FileDownIcon className='size-4' />Xuất báo cáo</Link></Button>
              <Button onClick={() => setCreateOpen(true)}><PlusIcon className='size-4' />Tạo hóa đơn</Button>
            </div>
          }
        />
        <OrdersTable mode={mode} onlyQr={onlyQr} />
      </Main>
      <CreateOrderDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  )
}
