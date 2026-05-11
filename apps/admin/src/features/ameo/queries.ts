import { queryOptions } from '@tanstack/react-query'
import { ameoApi } from './api'

export const ameoKeys = {
  all: ['ameo-admin'] as const,
  dashboard: () => [...ameoKeys.all, 'dashboard'] as const,
  orders: (mode: 'today' | 'all' | 'qr' = 'all') => [...ameoKeys.all, 'orders', mode] as const,
  products: () => [...ameoKeys.all, 'products'] as const,
  categories: () => [...ameoKeys.all, 'categories'] as const,
  staff: () => [...ameoKeys.all, 'staff'] as const,
  shifts: () => [...ameoKeys.all, 'shifts'] as const,
  sync: () => [...ameoKeys.all, 'sync'] as const,
  audit: () => [...ameoKeys.all, 'audit'] as const,
  settings: () => [...ameoKeys.all, 'settings'] as const,
}

export function dashboardOptions() {
  return queryOptions({ queryKey: ameoKeys.dashboard(), queryFn: () => ameoApi.summary() })
}

export function orderListOptions(mode: 'today' | 'all' | 'qr' = 'all') {
  return queryOptions({ queryKey: ameoKeys.orders(mode), queryFn: () => ameoApi.listOrders(mode) })
}

export function productListOptions() {
  return queryOptions({ queryKey: ameoKeys.products(), queryFn: () => ameoApi.listProducts() })
}

export function categoryListOptions() {
  return queryOptions({ queryKey: ameoKeys.categories(), queryFn: () => ameoApi.listCategories() })
}

export function staffListOptions() {
  return queryOptions({ queryKey: ameoKeys.staff(), queryFn: () => ameoApi.listStaff() })
}

export function shiftListOptions() {
  return queryOptions({ queryKey: ameoKeys.shifts(), queryFn: () => ameoApi.listShifts() })
}

export function syncListOptions() {
  return queryOptions({ queryKey: ameoKeys.sync(), queryFn: () => ameoApi.listSyncJobs() })
}

export function auditListOptions() {
  return queryOptions({ queryKey: ameoKeys.audit(), queryFn: () => ameoApi.listAudit() })
}

export function settingsOptions() {
  return queryOptions({ queryKey: ameoKeys.settings(), queryFn: () => ameoApi.listSettings() })
}


