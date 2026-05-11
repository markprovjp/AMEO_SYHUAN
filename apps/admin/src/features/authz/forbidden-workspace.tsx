import { ShieldAlertIcon } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'

export function ForbiddenWorkspace() {
  return (
    <main className='flex min-h-svh items-center justify-center p-6'>
      <Card className='max-w-md'>
        <CardContent className='flex gap-4 p-6'>
          <div className='grid size-10 shrink-0 place-items-center rounded-md bg-muted'>
            <ShieldAlertIcon className='size-5 text-muted-foreground' />
          </div>
          <div className='space-y-1'>
            <h1 className='font-semibold'>Không có quyền truy cập</h1>
            <p className='text-sm text-muted-foreground'>Tài khoản nhân viên chỉ dùng các màn hình vận hành bán hàng và ca làm.</p>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
