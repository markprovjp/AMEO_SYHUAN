import { createFileRoute, Navigate } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/sales-today/')({
  component: () => <Navigate to='/orders' replace />,
})
