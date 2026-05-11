import { createFileRoute } from '@tanstack/react-router'
import { SyncPage } from '@/features/sync'

export const Route = createFileRoute('/_authenticated/sync/')({
  component: SyncPage,
})
