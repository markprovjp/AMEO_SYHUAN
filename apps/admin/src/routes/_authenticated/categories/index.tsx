import { createFileRoute } from '@tanstack/react-router'
import { CategoriesPage } from '@/features/products'

export const Route = createFileRoute('/_authenticated/categories/')({
  component: CategoriesPage,
})
