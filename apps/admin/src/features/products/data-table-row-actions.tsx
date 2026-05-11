import { EditIcon, EyeIcon } from 'lucide-react'
import { WorkspaceRowActions } from '@/components/workspace'
import type { Category, Product } from '@/features/ameo/data'
import { useCatalog } from './context'

type Props =
  | { type: 'product'; row: Product; onView: () => void }
  | { type: 'category'; row: Category; onView: () => void }

export function CatalogRowActions(props: Props) {
  const { setOpen, setCurrentProduct, setCurrentCategory } = useCatalog()

  return (
    <WorkspaceRowActions
      actions={[
        { label: 'Xem chi tiết', icon: EyeIcon, onClick: props.onView },
        {
          label: props.type === 'product' ? 'Sửa món' : 'Sửa nhóm',
          icon: EditIcon,
          onClick: () => {
            if (props.type === 'product') {
              setCurrentProduct(props.row)
              setOpen('edit-product')
            } else {
              setCurrentCategory(props.row)
              setOpen('edit-category')
            }
          },
        },
      ]}
    />
  )
}
