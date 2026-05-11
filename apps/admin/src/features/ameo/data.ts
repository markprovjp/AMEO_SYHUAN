export type Role = 'staff' | 'admin'
export type OrderStatus = 'paid' | 'cancelled' | 'pending'
export type SyncStatus = 'synced' | 'pending' | 'failed'
export type PrintStatus = 'printed' | 'pending' | 'failed'
export type ReconcileStatus = 'pending' | 'matched' | 'mismatch' | 'needs_review'

export type Category = { id: string; name: string; sortOrder: number; active: boolean }
export type Product = { id: string; categoryId: string; categoryName?: string; name: string; imageUrl: string; variants: { id?: string; name: string; priceVnd: number; active?: boolean }[]; active: boolean; recommended: boolean; printCupLabel: boolean }
export type Staff = { id: string; displayName: string; username: string; role: Role; active: boolean; lastLogin: string }
export type OrderItem = { name: string; variant: string; quantity: number; unitPriceVnd: number; imageUrl?: string; note?: string }
export type CupLabelPlan = { shouldPrint: boolean; totalLabels: number; reason: string; labels: Array<{ id: string; orderItemId: string; labelNo: number; totalLabels: number; text: string; printedAt?: string | null }> }
export type Order = { id: string; code: string; time: string; staffId: string; shiftId: string; orderType: 'Mang về' | 'Dùng tại quán'; paymentMethod: 'cash' | 'bank_qr'; status: OrderStatus; syncStatus: SyncStatus; printStatus: PrintStatus; reconciliationStatus: ReconcileStatus; discountVnd: number; items: OrderItem[]; cupLabelPlan: CupLabelPlan }
export type Shift = { id: string; code: string; staffId: string; openedAt: string; closedAt?: string; openingCashVnd: number; cashSalesVnd: number; bankQrSalesVnd: number; countedCashVnd?: number; approved: boolean; deltaReason?: string }
export type SyncJob = { id: string; entity: string; entityId: string; sheet: string; status: SyncStatus; attempts: number; lastError?: string; updatedAt: string }
export type AuditLog = { id: string; time: string; actor: string; action: string; entity: string; reason: string; severity: 'info' | 'warning' | 'danger' }

export const roleLabels: Record<Role, string> = {
  staff: 'Nhân viên',
  admin: 'Admin',
}

export function orderTotal(order: Order) {
  return Math.max(0, order.items.reduce((sum, item) => sum + item.unitPriceVnd * item.quantity, 0) - order.discountVnd)
}

export function formatVnd(value: number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)
}

export function staffName(staffIdOrName: string) {
  return staffIdOrName || 'Không rõ'
}

export function categoryName(categoryIdOrName: string) {
  return categoryIdOrName || 'Chưa phân nhóm'
}

const productImagePool = [
  '/product-images/menu_01.gif',
  '/product-images/menu_03.gif',
  '/product-images/menu_05.gif',
  '/product-images/menu_07.png',
  '/product-images/menu_09.png',
  '/product-images/menu_11.png',
  '/product-images/menu_15.png',
  '/product-images/menu_17.png',
  '/product-images/menu_19.png',
  '/product-images/menu_20.png',
  '/product-images/menu_21.png',
  '/product-images/menu_22.png',
  '/product-images/menu_30.png',
  '/product-images/menu_31.jpg',
  '/product-images/menu_32.png',
  '/product-images/menu_33.png',
  '/product-images/menu_34.png',
  '/product-images/menu_35.png',
]

export function productImageUrl(product: Pick<Product, 'id' | 'name' | 'imageUrl'>) {
  if (product.imageUrl?.trim()) return product.imageUrl
  const seed = `${product.id}-${product.name}`.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return productImagePool[seed % productImagePool.length] ?? '/images/logo.jpg'
}
