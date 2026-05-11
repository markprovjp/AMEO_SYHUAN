import { createFileRoute } from '@tanstack/react-router'
import { SettingsOpsPage } from '@/features/settings-ops'

export const Route = createFileRoute('/_authenticated/receipt-template/')({
  component: () => <SettingsOpsPage kind='receipt' />,
})
