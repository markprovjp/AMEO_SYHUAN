import { Fragment, type ComponentType } from 'react'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type RowAction = {
  label: string
  icon?: ComponentType<{ className?: string }>
  onClick: () => void
  variant?: 'default' | 'destructive'
  separator?: boolean
}

type WorkspaceRowActionsProps = {
  actions: RowAction[]
}

export function WorkspaceRowActions({ actions }: WorkspaceRowActionsProps) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' className='flex size-8 p-0 data-[state=open]:bg-muted'>
          <DotsHorizontalIcon className='size-4' />
          <span className='sr-only'>Mở menu thao tác</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-[188px] rounded-xl'>
        {actions.map((action, index) => (
          <Fragment key={`${action.label}-${index}`}>
            {action.separator && <DropdownMenuSeparator />}
            <DropdownMenuItem
              onClick={action.onClick}
              className={
                action.variant === 'destructive'
                  ? 'text-destructive focus:text-destructive'
                  : undefined
              }
            >
              {action.label}
              {action.icon && (
                <DropdownMenuShortcut>
                  <action.icon className='size-4' />
                </DropdownMenuShortcut>
              )}
            </DropdownMenuItem>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
