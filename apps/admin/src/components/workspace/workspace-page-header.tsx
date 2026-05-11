import { RefreshCcwIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'

type WorkspacePageHeaderProps = {
  title: string
  description: string
  total?: number
  totalUnit?: string
  onRefresh?: () => void
  actions?: React.ReactNode
}

export function WorkspacePageHeader({
  title,
  description,
  total,
  totalUnit = 'mục',
  onRefresh,
  actions,
}: WorkspacePageHeaderProps) {
  const descWithCount = total !== undefined ? `${description} (${total} ${totalUnit})` : description

  return (
    <div className='flex flex-wrap items-end justify-between gap-3'>
      <div className='space-y-1'>
        <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
        <p className='text-sm text-muted-foreground'>{descWithCount}</p>
      </div>
      <div className='flex items-center gap-2'>
        {actions}
        {onRefresh && (
          <Button variant='outline' onClick={onRefresh}>
            <RefreshCcwIcon className='size-4' />
            Làm mới
          </Button>
        )}
      </div>
    </div>
  )
}
