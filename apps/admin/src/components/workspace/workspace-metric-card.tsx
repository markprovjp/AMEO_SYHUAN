import type { ElementType } from 'react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type WorkspaceMetricCardProps = {
  title: string
  value: string
  icon?: ElementType
  tone?: 'default' | 'danger'
}

export function WorkspaceMetricCard({ title, value, icon: Icon, tone = 'default' }: WorkspaceMetricCardProps) {
  return (
    <Card className={cn(tone === 'danger' && 'border-destructive/40')}>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium'>{title}</CardTitle>
        {Icon && <Icon className='size-4 text-muted-foreground' />}
      </CardHeader>
      <CardContent>
        <div className='text-2xl font-bold'>{value}</div>
      </CardContent>
    </Card>
  )
}
