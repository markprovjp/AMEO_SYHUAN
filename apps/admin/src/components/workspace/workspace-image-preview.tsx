import { ImageIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

type WorkspaceImagePreviewProps = {
  src?: string
  alt: string
  className?: string
  imageClassName?: string
}

const fallbackSrc = '/images/logo.jpg'

export function WorkspaceImagePreview({ src, alt, className, imageClassName }: WorkspaceImagePreviewProps) {
  const imageSrc = src?.trim() || fallbackSrc

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type='button'
          variant='ghost'
          className={cn('h-auto rounded-md p-0 focus-visible:ring-2', className)}
          aria-label={`Xem ảnh ${alt}`}
        >
          <img
            src={imageSrc}
            alt={alt}
            loading='lazy'
            className={cn('size-12 rounded-md border object-cover', imageClassName)}
            onError={(event) => { event.currentTarget.src = fallbackSrc }}
          />
        </Button>
      </DialogTrigger>
      <DialogContent className='max-w-3xl p-3'>
        <DialogTitle className='sr-only'>{alt}</DialogTitle>
        <div className='overflow-hidden rounded-lg border bg-muted'>
          <img
            src={imageSrc}
            alt={alt}
            className='max-h-[78vh] w-full object-contain'
            onError={(event) => { event.currentTarget.src = fallbackSrc }}
          />
        </div>
        <div className='flex items-center gap-2 px-1 text-sm text-muted-foreground'>
          <ImageIcon className='size-4' />
          <span className='truncate'>{alt}</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
