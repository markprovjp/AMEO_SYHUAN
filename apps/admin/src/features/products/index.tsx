import { PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { WorkspacePageHeader } from '@/components/workspace'
import { CatalogProvider, useCatalog } from './context'
import { CategoriesTable } from './categories-table'
import { ProductDialogs } from './product-dialogs'
import { ProductsTable } from './products-table'

export function ProductsPage() { return <CatalogShell kind='products' /> }
export function CategoriesPage() { return <CatalogShell kind='categories' /> }

function CatalogShell({ kind }: { kind: 'products' | 'categories' }) {
  return (
    <CatalogProvider>
      <CatalogContent kind={kind} />
      <ProductDialogs />
    </CatalogProvider>
  )
}

function CatalogContent({ kind }: { kind: 'products' | 'categories' }) {
  const { setOpen, setCurrentProduct, setCurrentCategory } = useCatalog()
  const isProducts = kind === 'products'
  return (
    <>
      <Header fixed><Search className='me-auto' /><ThemeSwitch /><ConfigDrawer /><ProfileDropdown /></Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <WorkspacePageHeader
          title={isProducts ? 'Menu sản phẩm' : 'Nhóm món'}
          description={isProducts ? 'CRUD món, size/variant, giá, trạng thái bán, món đề xuất và tem ly.' : 'Quản lý category rail POS, thứ tự hiển thị và bật/tắt nhóm món.'}
          actions={<Button onClick={() => { setCurrentProduct(null); setCurrentCategory(null); setOpen(isProducts ? 'create-product' : 'create-category') }}><PlusIcon className='size-4' />{isProducts ? 'Thêm món' : 'Thêm nhóm'}</Button>}
        />
        {isProducts ? <ProductsTable /> : <CategoriesTable />}
      </Main>
    </>
  )
}
