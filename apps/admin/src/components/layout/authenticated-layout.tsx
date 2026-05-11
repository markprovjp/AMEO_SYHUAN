import { Outlet, useLocation, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { SkipToMain } from '@/components/skip-to-main'
import { ForbiddenWorkspace } from '@/features/authz/forbidden-workspace'
import { canAccessPath, useOperatorRole } from '@/features/authz/role-policy'
import { useAuthStore } from '@/stores/auth-store'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  const location = useLocation()
  const navigate = useNavigate()
  const accessToken = useAuthStore((state) => state.auth.accessToken)
  const { role } = useOperatorRole()
  const allowed = canAccessPath(role, location.pathname)
  const redirectPath = `${location.pathname}${location.searchStr}`
  const isAuthRoute = location.pathname.startsWith('/sign-in')

  useEffect(() => {
    if (!accessToken && !isAuthRoute) {
      navigate({ to: '/sign-in', search: { redirect: redirectPath }, replace: true })
    }
  }, [accessToken, isAuthRoute, navigate, redirectPath])

  if (!accessToken) return null
  return (
    <SearchProvider>
      <LayoutProvider>
        <SidebarProvider defaultOpen={defaultOpen}>
          <SkipToMain />
          <AppSidebar />
          <SidebarInset
            className={cn(
              // Set content container, so we can use container queries
              '@container/content',

              // If layout is fixed, set the height
              // to 100svh to prevent overflow
              'has-data-[layout=fixed]:h-svh',

              // If layout is fixed and sidebar is inset,
              // set the height to 100svh - spacing (total margins) to prevent overflow
              'peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100svh-(var(--spacing)*4))]'
            )}
          >
            {allowed ? (children ?? <Outlet />) : <ForbiddenWorkspace />}
          </SidebarInset>
        </SidebarProvider>
      </LayoutProvider>
    </SearchProvider>
  )
}
