import { useState, type ReactNode } from 'react'
import { Trash2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { WorkspaceConfirmDialog } from './workspace-confirm-dialog'

export interface WorkspaceDetailSheetProps {
  open: boolean
  onOpenChange: (value: boolean) => void
  title: string
  subtitle?: string
  status?: ReactNode
  primaryActions?: ReactNode
  onDelete?: () => void
  deleteItemName?: string
  isPendingDelete?: boolean
  children: ReactNode
}

export function WorkspaceDetailSheet({
  open,
  onOpenChange,
  title,
  subtitle,
  status,
  primaryActions,
  onDelete,
  deleteItemName,
  isPendingDelete = false,
  children,
}: WorkspaceDetailSheetProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className='flex w-full flex-col gap-0 p-0 sm:max-w-[520px]' side='right'>
          <SheetHeader className='shrink-0 border-b px-6 pb-4 pt-6'>
            <div className='min-w-0'>
              <SheetTitle className='truncate text-base font-semibold leading-snug'>{title}</SheetTitle>
              {subtitle && <p className='mt-0.5 text-xs text-muted-foreground'>{subtitle}</p>}
              {status && <div className='mt-2'>{status}</div>}
            </div>
            {primaryActions && <div className='mt-3 flex flex-wrap items-center gap-2'>{primaryActions}</div>}
          </SheetHeader>

          <ScrollArea className='flex-1'>
            <div className='space-y-6 px-6 py-5'>{children}</div>
          </ScrollArea>

          {onDelete && (
            <div className='shrink-0 border-t px-6 py-4'>
              <Button
                variant='destructive'
                size='sm'
                className='w-full'
                onClick={() => setConfirmDelete(true)}
                disabled={isPendingDelete}
              >
                <Trash2Icon className='mr-2 size-4' />
                Xóa
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {onDelete && (
        <WorkspaceConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title='Xác nhận thao tác nguy hiểm'
          description={
            deleteItemName ? (
              <>
                Xóa <span className='font-semibold text-foreground'>{deleteItemName}</span>?
              </>
            ) : (
              'Xác nhận thao tác này.'
            )
          }
          confirmLabel='Xác nhận'
          variant='destructive'
          isPending={isPendingDelete}
          onConfirm={() => {
            onDelete()
            setConfirmDelete(false)
          }}
        />
      )}
    </>
  )
}

export interface WorkspaceDetailSectionProps {
  title?: string
  children: ReactNode
  className?: string
}

export function WorkspaceDetailSection({ title, children, className }: WorkspaceDetailSectionProps) {
  return (
    <section className={cn('space-y-1', className)}>
      {title && (
        <p className='mb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground'>
          {title}
        </p>
      )}
      {children}
    </section>
  )
}

export interface WorkspaceDetailFieldProps {
  label: string
  value?: ReactNode
  stacked?: boolean
  className?: string
}

export function WorkspaceDetailField({ label, value, stacked = false, className }: WorkspaceDetailFieldProps) {
  const empty = <span className='text-xs italic text-muted-foreground/50'>Chưa có</span>

  if (stacked) {
    return (
      <div className={cn('space-y-1 py-2 text-sm', className)}>
        <span className='text-xs text-muted-foreground'>{label}</span>
        <div className='font-medium'>{value ?? empty}</div>
      </div>
    )
  }

  return (
    <div className={cn('flex items-start justify-between gap-4 border-b border-dashed border-border/40 py-2 text-sm last:border-0', className)}>
      <span className='min-w-[120px] shrink-0 text-muted-foreground'>{label}</span>
      <span className='text-right font-medium'>{value ?? empty}</span>
    </div>
  )
}

