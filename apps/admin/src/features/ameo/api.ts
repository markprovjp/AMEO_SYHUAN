import type { AuditLog, Category, Product, Role, Shift, Staff, SyncJob, Order } from './data'
import { useAuthStore } from '@/stores/auth-store'
import { productImageUrl } from './data'

const apiBase = import.meta.env.VITE_API_ORIGIN ?? 'http://localhost:3000'

type ProductInput = {
  id?: string
  name: string
  categoryId: string
  imageUrl: string
  variantsText: string
  active: boolean
  recommended: boolean
  printCupLabel: boolean
  reason: string
}

type CategoryInput = {
  id?: string
  name: string
  sortOrder: number
  active: boolean
  reason: string
}

type StaffInput = {
  id?: string
  displayName: string
  username: string
  password?: string
  role: Role
  active: boolean
  reason: string
}

type CreateOrderInput = {
  shiftId: string
  orderType: 'takeaway' | 'dine_in'
  paymentMethod: 'cash' | 'bank_qr'
  discountAmount: number
  items: Array<{ productId: string; variantId: string; quantity: number; note?: string }>
}

type SaveSettingInput = {
  key: string
  group: 'receipt' | 'cup' | 'printer' | 'bankQr' | 'security'
  value: Record<string, string | number | boolean | null>
  reason: string
}

type OpenShiftInput = { staffId: string; openingCashVnd: number; reason: string }
type CloseShiftInput = { id: string; countedCashVnd: number; reason: string }

type SettingsResponse = Record<string, { key: string; group: string; value: Record<string, string | number | boolean | null>; updatedAt: string | null }>
type LoginResponse = { accessToken: string; expiresIn: number; user: { id: string; username: string; displayName: string; role: Role } }

export type { CategoryInput, CloseShiftInput, CreateOrderInput, OpenShiftInput, ProductInput, SaveSettingInput, SettingsResponse, StaffInput }

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = useAuthStore.getState().auth.accessToken
  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(init?.headers ?? {}) },
  })
  if (!response.ok) {
    const message = await response.text().catch(() => '')
    if (response.status === 401) {
      useAuthStore.getState().auth.reset()
      if (typeof window !== 'undefined') {
        const redirect = window.location.pathname + window.location.search
        const safeRedirect = redirect.startsWith('/sign-in') ? '/' : redirect
        window.location.assign(`/sign-in?redirect=${encodeURIComponent(safeRedirect)}`)
      }
    }
    throw new Error(message || `API ${response.status}`)
  }
  return response.json() as Promise<T>
}

function parseVariants(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, rawPrice] = line.split(':').map((part) => part.trim())
      return { name: name || 'Ly', priceVnd: Number(rawPrice?.replace(/\D/g, '') || 0) }
    })
    .filter((variant) => variant.priceVnd > 0)
}

function syncStatus(status?: string): SyncJob['status'] {
  if (status === 'succeeded' || status === 'synced') return 'synced'
  if (status === 'failed' || status === 'blocked') return 'failed'
  return 'pending'
}

function orderStatus(status?: string): Order['status'] {
  if (status === 'cancelled') return 'cancelled'
  if (status === 'paid') return 'paid'
  return 'pending'
}

function orderType(value?: string): Order['orderType'] {
  return value === 'dine_in' ? 'Dùng tại quán' : 'Mang về'
}

function mapProduct(row: any): Product {
  return {
    id: row.id,
    categoryId: row.categoryId,
    categoryName: row.category?.name,
    name: row.name,
    imageUrl: row.imageUrl ?? '',
    active: Boolean(row.active),
    recommended: Boolean(row.recommended),
    printCupLabel: Boolean(row.printCupLabel),
    variants: (row.variants ?? []).map((variant: any) => ({ id: variant.id, name: variant.name, priceVnd: variant.priceVnd, active: variant.active })),
  }
}

function mapCategory(row: any): Category {
  return { id: row.id, name: row.name, sortOrder: row.sortOrder ?? 0, active: Boolean(row.active) }
}

function mapStaff(row: any): Staff {
  return {
    id: row.id,
    displayName: row.displayName,
    username: row.username,
    role: row.role === 'staff' ? 'staff' : 'admin',
    active: Boolean(row.active),
    lastLogin: row.updatedAt ? new Date(row.updatedAt).toLocaleString('vi-VN') : 'Chưa có',
  }
}

function mapOrder(row: any): Order {
  const payment = row.payments?.[0]
  const latestSync = row.syncJobs?.[0]
  const receipt = row.receipts?.[0]
  return {
    id: row.id,
    code: row.orderCode,
    time: row.createdAt ? new Date(row.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '',
    staffId: row.staff?.displayName ?? row.shift?.staff?.displayName ?? row.staffId,
    shiftId: row.shift?.shiftCode ?? row.shiftId,
    orderType: orderType(row.orderType),
    paymentMethod: payment?.method ?? 'cash',
    status: orderStatus(row.status),
    syncStatus: syncStatus(latestSync?.status),
    printStatus: receipt?.printedAt ? 'printed' : 'pending',
    reconciliationStatus: payment?.reconciliationStatus ?? 'pending',
    discountVnd: row.discountAmountVnd ?? 0,
    items: (row.items ?? []).map((item: any) => ({
      name: item.productNameSnapshot,
      variant: item.variantNameSnapshot,
      quantity: item.quantity,
      unitPriceVnd: item.unitPriceVnd,
      imageUrl: productImageUrl({ id: item.productId, name: item.productNameSnapshot, imageUrl: item.product?.imageUrl ?? '' }),
      note: item.note,
    })),
    cupLabelPlan: {
      shouldPrint: Boolean(row.cupLabelPlan?.shouldPrint),
      totalLabels: row.cupLabelPlan?.totalLabels ?? 0,
      reason: row.cupLabelPlan?.reason ?? 'Chưa có quyết định in tem ly.',
      labels: (row.cupLabelPlan?.labels ?? []).map((label: any) => ({
        id: label.id,
        orderItemId: label.orderItemId,
        labelNo: label.labelNo,
        totalLabels: label.totalLabels,
        text: label.text,
        printedAt: label.printedAt,
      })),
    },
  }
}

function mapShift(row: any): Shift {
  return {
    id: row.id,
    code: row.shiftCode,
    staffId: row.staff?.displayName ?? row.staffId,
    openedAt: row.openedAt ? new Date(row.openedAt).toLocaleString('vi-VN') : '',
    closedAt: row.closedAt ? new Date(row.closedAt).toLocaleString('vi-VN') : undefined,
    openingCashVnd: row.openingCashVnd ?? 0,
    cashSalesVnd: row.cashSalesVnd ?? 0,
    bankQrSalesVnd: row.bankQrSalesVnd ?? 0,
    countedCashVnd: row.countedCashVnd ?? undefined,
    approved: Boolean(row.approvedAt),
    deltaReason: row.deltaReason ?? undefined,
  }
}

function mapSyncJob(row: any): SyncJob {
  return {
    id: row.id,
    entity: row.eventType,
    entityId: row.idempotencyKey,
    sheet: row.targetSheet,
    status: syncStatus(row.status),
    attempts: row.attemptCount ?? 0,
    lastError: typeof row.lastError?.message === 'string' ? row.lastError.message : undefined,
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toLocaleString('vi-VN') : '',
  }
}

function mapAudit(row: any): AuditLog {
  return {
    id: row.id,
    time: row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '',
    actor: row.actor?.displayName ?? 'Hệ thống',
    action: actionLabel(row.action),
    entity: `${row.entityType}:${row.entityId}`,
    reason: row.reason ?? '',
    severity: row.action?.includes('cancel') || row.action?.includes('reconcile') ? 'warning' : 'info',
  }
}

function actionLabel(action: string) {
  const labels: Record<string, string> = {
    order_create: 'Tạo hóa đơn',
    order_cancel: 'Hủy hóa đơn',
    receipt_reprint: 'In lại hóa đơn',
    qr_confirm: 'Xác nhận QR',
    qr_reconcile: 'Đối soát QR',
    price_update: 'Cập nhật menu',
    login: 'Cập nhật nhân viên',
    shift_close: 'Chốt ca',
    cash_movement: 'Duyệt lệch tiền',
    sync_config_update: 'Cập nhật cấu hình',
  }
  return labels[action] ?? action
}

export const ameoApi = {
  login: (input: { username: string; password: string }) => fetchJson<LoginResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
  listOrders: async (mode?: 'today' | 'all' | 'qr') => {
    const path = mode === 'qr' ? '/orders?paymentMethod=bank_qr' : mode === 'today' ? '/orders?businessDate=today' : '/orders'
    const rows = await fetchJson<any[]>(path)
    const orders = rows.map(mapOrder)
    if (mode === 'today') return orders.filter((order) => order.status !== 'cancelled')
    return orders
  },
  getOrder: async (id: string) => {
    const rows = await fetchJson<any[]>('/orders')
    return rows.map(mapOrder).find((order) => order.id === id) ?? null
  },
  listProducts: async () => (await fetchJson<any[]>('/catalog/products')).map(mapProduct),
  listCategories: async () => (await fetchJson<any[]>('/catalog/categories')).map(mapCategory),
  listStaff: async () => (await fetchJson<any[]>('/users')).map(mapStaff),
  listShifts: async () => (await fetchJson<any[]>('/admin/shifts')).map(mapShift),
  listSyncJobs: async () => (await fetchJson<any[]>('/admin/sync-jobs')).map(mapSyncJob),
  listAudit: async () => (await fetchJson<any[]>('/admin/history')).map(mapAudit),
  listSettings: () => fetchJson<SettingsResponse>('/admin/settings'),
  summary: () => fetchJson<{ revenue: number; orders: number; qrPending: number; syncFailed: number; openShifts: number }>('/admin/reports/daily-summary'),
  createOrder: (input: CreateOrderInput) => fetchJson('/orders', { method: 'POST', body: JSON.stringify(input) }),
  cancelOrder: ({ id, reason }: { id: string; reason: string }) => fetchJson(`/orders/${id}/cancel`, { method: 'PATCH', body: JSON.stringify({ reason }) }),
  reprintOrder: ({ id, reason }: { id: string; reason: string }) => fetchJson(`/orders/${id}/reprint`, { method: 'POST', body: JSON.stringify({ reason }) }),
  reconcileQr: ({ id, status, reason }: { id: string; status: 'matched' | 'mismatch'; reason: string }) => fetchJson(`/orders/${id}/qr-reconciliation`, { method: 'PATCH', body: JSON.stringify({ status, reason }) }),
  openShift: (input: OpenShiftInput) => fetchJson('/admin/shifts', { method: 'POST', body: JSON.stringify(input) }),
  approveShiftDelta: ({ id, reason }: { id: string; reason: string }) => fetchJson(`/admin/shifts/${id}/approve-delta`, { method: 'PATCH', body: JSON.stringify({ reason }) }),
  closeShift: ({ id, countedCashVnd, reason }: CloseShiftInput) => fetchJson(`/admin/shifts/${id}/close`, { method: 'PATCH', body: JSON.stringify({ countedCashVnd, reason }) }),
  retrySync: ({ id }: { id: string; reason: string }) => fetchJson(`/admin/sync-jobs/${id}/retry`, { method: 'POST', body: JSON.stringify({}) }),
  saveProduct: (input: ProductInput) => {
    const body = JSON.stringify({ ...input, variants: parseVariants(input.variantsText) })
    return fetchJson(input.id ? `/catalog/products/${input.id}` : '/catalog/products', { method: input.id ? 'PATCH' : 'POST', body })
  },
  saveCategory: (input: CategoryInput) => fetchJson(input.id ? `/catalog/categories/${input.id}` : '/catalog/categories', { method: input.id ? 'PATCH' : 'POST', body: JSON.stringify(input) }),
  saveStaff: (input: StaffInput) => fetchJson(input.id ? `/users/${input.id}` : '/users', { method: input.id ? 'PATCH' : 'POST', body: JSON.stringify(input) }),
  saveSetting: ({ key, group, value, reason }: SaveSettingInput) => fetchJson(`/admin/settings/${key}`, { method: 'PATCH', body: JSON.stringify({ group, value, reason }) }),
}
