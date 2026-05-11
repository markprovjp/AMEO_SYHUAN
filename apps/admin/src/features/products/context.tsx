import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Category, Product } from '@/features/ameo/data'

type CatalogDialog = 'create-product' | 'edit-product' | 'create-category' | 'edit-category' | null

type CatalogContextValue = {
  open: CatalogDialog
  currentProduct: Product | null
  currentCategory: Category | null
  setOpen: (value: CatalogDialog) => void
  setCurrentProduct: (value: Product | null) => void
  setCurrentCategory: (value: Category | null) => void
}

const CatalogContext = createContext<CatalogContextValue | null>(null)

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<CatalogDialog>(null)
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null)
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null)

  return (
    <CatalogContext.Provider value={{ open, currentProduct, currentCategory, setOpen, setCurrentProduct, setCurrentCategory }}>
      {children}
    </CatalogContext.Provider>
  )
}

export function useCatalog() {
  const context = useContext(CatalogContext)
  if (!context) throw new Error('useCatalog must be used within CatalogProvider')
  return context
}
