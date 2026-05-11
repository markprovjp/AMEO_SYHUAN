import {
  Banknote,
  CalendarClock,
  ClipboardList,
  CreditCard,
  Database,
  FileDown,
  FileText,
  History,
  LayoutDashboard,
  Printer,
  ReceiptText,
  Settings,
  ShieldCheck,
  Store,
  Tags,
  Users,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'Admin A MEO',
    email: 'admin@ameo.local',
    avatar: '/images/logo.jpg',
  },
  teams: [
    {
      name: 'A MEO Tea & Coffee',
      logo: Store,
      logoSrc: '/images/logo.jpg',
      plan: 'POS Admin',
    },
  ],
  navGroups: [
    {
      title: 'Vận hành',
      items: [
        { title: 'Tổng quan', url: '/', icon: LayoutDashboard },
        { title: 'Hóa đơn', url: '/orders', icon: ReceiptText },
        { title: 'Ca làm', url: '/shifts', icon: CalendarClock },
        { title: 'Đối soát QR', url: '/qr-reconciliation', icon: CreditCard },
        { title: 'Kết ca và lệch tiền', url: '/cash-control', icon: Banknote },
      ],
    },
    {
      title: 'Quản lý',
      items: [
        { title: 'Menu sản phẩm', url: '/products', icon: ClipboardList },
        { title: 'Nhóm món', url: '/categories', icon: Tags },
        { title: 'Nhân viên', url: '/staff', icon: Users },
        { title: 'Báo cáo', url: '/reports', icon: FileDown },
        { title: 'Đồng bộ bảng', url: '/sync', icon: Database },
        { title: 'Lịch sử thao tác', url: '/audit-log', icon: History },
      ],
    },
    {
      title: 'Cấu hình',
      items: [
        { title: 'Mẫu in bill', url: '/receipt-template', icon: FileText },
        { title: 'Mẫu in tem ly', url: '/cup-label-template', icon: Tags },
        { title: 'Cài đặt máy in', url: '/printer-settings', icon: Printer },
        { title: 'Cài đặt QR ngân hàng', url: '/bank-qr-settings', icon: Settings },
        { title: 'Bảo mật & phân quyền', url: '/security', icon: ShieldCheck },
      ],
    },
  ],
}


