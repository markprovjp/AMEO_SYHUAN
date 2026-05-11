import { useMemo } from 'react'

import { useAuthStore } from '@/stores/auth-store'

export type OperatorRole = 'admin' | 'staff'

const adminOnlyPrefixes = [
  '/products',
  '/categories',
  '/staff',
  '/reports',
  '/sync',
  '/audit-log',
  '/receipt-template',
  '/cup-label-template',
  '/printer-settings',
  '/bank-qr-settings',
  '/security',
]

export function normalizeOperatorRole(value?: string | null): OperatorRole {
  return value === 'staff' ? 'staff' : 'admin'
}

export function getOperatorRole(): OperatorRole {
  return normalizeOperatorRole(useAuthStore.getState().auth.user?.role)
}

export function useOperatorRole() {
  const role = useAuthStore((state) => normalizeOperatorRole(state.auth.user?.role))
  return useMemo(() => ({ role }), [role])
}

export function canAccessPath(role: OperatorRole, pathname: string) {
  if (role === 'admin') return true
  return !adminOnlyPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

export function canSeeNavItem(role: OperatorRole, url: string) {
  return canAccessPath(role, url)
}

export const operatorRoleLabels: Record<OperatorRole, string> = {
  admin: 'Admin',
  staff: 'Nhân viên',
}
