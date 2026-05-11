import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { ameoApi, type CategoryInput, type CloseShiftInput, type CreateOrderInput, type OpenShiftInput, type ProductInput, type SaveSettingInput, type StaffInput } from './api'
import { ameoKeys } from './queries'

function useInvalidateAmeo() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: ameoKeys.all })
    void queryClient.invalidateQueries({ queryKey: ['api-sync-jobs'] })
  }
}


export function useCreateOrder() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: (input: CreateOrderInput) => ameoApi.createOrder(input),
    onSuccess: () => {
      toast.success('Đã tạo hóa đơn và đưa vào hàng đợi đồng bộ.')
      invalidate()
    },
  })
}
export function useCancelOrder() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: ameoApi.cancelOrder,
    onSuccess: () => {
      toast.success('Đã hủy hóa đơn.')
      invalidate()
    },
  })
}

export function useReprintOrder() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: ameoApi.reprintOrder,
    onSuccess: () => {
      toast.success('Đã ghi nhận yêu cầu in lại.')
      invalidate()
    },
  })
}

export function useReconcileQr() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: ameoApi.reconcileQr,
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái đối soát QR.')
      invalidate()
    },
  })
}


export function useOpenShift() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: (input: OpenShiftInput) => ameoApi.openShift(input),
    onSuccess: () => {
      toast.success('Đã mở ca bán hàng.')
      invalidate()
    },
  })
}

export function useCloseShift() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: (input: CloseShiftInput) => ameoApi.closeShift(input),
    onSuccess: () => {
      toast.success('Đã chốt ca.')
      invalidate()
    },
  })
}
export function useApproveShiftDelta() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: ameoApi.approveShiftDelta,
    onSuccess: () => {
      toast.success('Đã duyệt lệch tiền ca.')
      invalidate()
    },
  })
}

export function useRetrySync() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: ameoApi.retrySync,
    onSuccess: () => {
      toast.success('Đã đưa job vào hàng đợi xử lý lại.')
      invalidate()
    },
  })
}

export function useSaveProduct() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: (input: ProductInput) => ameoApi.saveProduct(input),
    onSuccess: () => {
      toast.success('Đã lưu món.')
      invalidate()
    },
  })
}

export function useSaveCategory() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: (input: CategoryInput) => ameoApi.saveCategory(input),
    onSuccess: () => {
      toast.success('Đã lưu nhóm món.')
      invalidate()
    },
  })
}

export function useSaveStaff() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: (input: StaffInput) => ameoApi.saveStaff(input),
    onSuccess: () => {
      toast.success('Đã lưu nhân viên/phân quyền.')
      invalidate()
    },
  })
}

export function useSaveSetting() {
  const invalidate = useInvalidateAmeo()
  return useMutation({
    mutationFn: (input: SaveSettingInput) => ameoApi.saveSetting(input),
    onSuccess: () => {
      toast.success('Đã lưu cấu hình.')
      invalidate()
    },
  })
}





