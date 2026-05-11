import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

import { useLayout } from '@/context/layout-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
import { orderListOptions, shiftListOptions, staffListOptions, syncListOptions } from '@/features/ameo/queries'
import { canSeeNavItem, useOperatorRole } from '@/features/authz/role-policy'
import { sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'
import { NavUser } from './nav-user'
import { TeamSwitcher } from './team-switcher'
import type { NavGroup as NavGroupData } from './types'

export function AppSidebar() {
  const { collapsible, variant } = useLayout()
  const { role } = useOperatorRole()
  const isAdmin = role === 'admin'
  const { data: orders = [] } = useQuery(orderListOptions('all'))
  const { data: shifts = [] } = useQuery(shiftListOptions())
  const { data: staff = [] } = useQuery({ ...staffListOptions(), enabled: isAdmin })
  const { data: syncJobs = [] } = useQuery({ ...syncListOptions(), enabled: isAdmin })

  const navGroups = useMemo<NavGroupData[]>(() => {
    const badges: Record<string, number> = {
      '/orders': orders.length,
      '/shifts': shifts.filter((shift) => !shift.closedAt).length,
      '/qr-reconciliation': orders.filter((order) => order.paymentMethod === 'bank_qr' && order.reconciliationStatus !== 'matched').length,
      '/cash-control': shifts.filter((shift) => shift.closedAt && !shift.approved).length,
      '/staff': staff.filter((person) => !person.active).length,
      '/sync': syncJobs.filter((job) => job.status === 'failed' || job.status === 'pending').length,
    }

    return sidebarData.navGroups.map((group) => ({
      ...group,
      items: group.items.map((item) => {
        if ('items' in item && item.items) {
          return {
            ...item,
            items: item.items.map((subItem) => ({ ...subItem, badge: badgeText(badges[String(subItem.url)]) })),
          }
        }
        return { ...item, badge: badgeText(badges[String(item.url)]) }
      }).filter((item) => canSeeNavItem(role, String(item.url))),
    })).filter((group) => group.items.length > 0)
  }, [orders, role, shifts, staff, syncJobs])

  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <SidebarHeader>
        <TeamSwitcher teams={sidebarData.teams} />
      </SidebarHeader>
      <SidebarContent>
        {navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={sidebarData.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function badgeText(value: number | undefined) {
  return value && value > 0 ? String(value) : undefined
}
