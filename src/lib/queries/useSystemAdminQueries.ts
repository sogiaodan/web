'use client';

import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { systemAdminApi } from '@/lib/system-admin-api';
import {
  SystemAdminStats,
  ChurchListItem,
  ChurchDetail,
  UpdateChurchRequest,
  UpdateChurchResponse,
  ToggleChurchStatusRequest,
  ToggleChurchStatusResponse,
  ChurchOnboardingRequest,
  ChurchOnboardingResponse,
  ContactRequest,
  UpdateContactRequestStatusRequest,
  UpdateContactRequestStatusResponse,
  SystemNotification,
  CreateSystemNotificationRequest,
  UpdateSystemNotificationRequest,
  AuditLogQuery,
  AuditLogListResponse,
  StorageOverview,
  InfraOverview,
  InfraExpiryKey,
} from '@/types/system-admin';

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const systemAdminKeys = {
  all: ['system-admin'] as const,
  stats: () => [...systemAdminKeys.all, 'stats'] as const,
  churches: (params?: { search?: string; status?: 'ACTIVE' | 'INACTIVE' }) =>
    [...systemAdminKeys.all, 'churches', params ?? {}] as const,
  churchDetail: (id: string) => [...systemAdminKeys.all, 'churches', id] as const,
  contactRequests: () => [...systemAdminKeys.all, 'contact-requests'] as const,
  notifications: () => [...systemAdminKeys.all, 'notifications'] as const,
  auditLogs: (params?: AuditLogQuery) => [...systemAdminKeys.all, 'audit-logs', params ?? {}] as const,
  storage: () => [...systemAdminKeys.all, 'storage'] as const,
  infrastructure: () => [...systemAdminKeys.all, 'infrastructure'] as const,
};

// ─── Dashboard Stats ──────────────────────────────────────────────────────────

export function useSystemAdminStatsQuery(
  options?: Omit<UseQueryOptions<SystemAdminStats, Error, SystemAdminStats, readonly unknown[]>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<SystemAdminStats, Error>({
    queryKey: systemAdminKeys.stats(),
    queryFn: () => systemAdminApi.getStats(),
    staleTime: 30000,
    ...options,
  });
}

// ─── Churches List ────────────────────────────────────────────────────────────

export function useChurchesQuery(
  params?: { search?: string; status?: 'ACTIVE' | 'INACTIVE' },
  options?: Omit<UseQueryOptions<ChurchListItem[], Error, ChurchListItem[], readonly unknown[]>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<ChurchListItem[], Error>({
    queryKey: systemAdminKeys.churches(params),
    queryFn: () => systemAdminApi.getChurches(params),
    staleTime: 30000,
    ...options,
  });
}

// ─── Church Detail ────────────────────────────────────────────────────────────

export function useChurchDetailQuery(
  id: string,
  options?: Omit<UseQueryOptions<ChurchDetail, Error, ChurchDetail, readonly unknown[]>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<ChurchDetail, Error>({
    queryKey: systemAdminKeys.churchDetail(id),
    queryFn: () => systemAdminApi.getChurchById(id),
    enabled: !!id,
    staleTime: 30000,
    ...options,
  });
}

// ─── Onboard Church ───────────────────────────────────────────────────────────

export function useOnboardChurchMutation() {
  const queryClient = useQueryClient();
  return useMutation<ChurchOnboardingResponse, Error, ChurchOnboardingRequest>({
    mutationFn: (data) => systemAdminApi.createChurch(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.churches() });
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.stats() });
      toast.success('Khởi tạo giáo xứ thành công!');
      if (res?.email_sent === false) {
        toast.warning('Không gửi được email thông tin tài khoản. Hãy gửi mật khẩu cho quản trị giáo xứ theo cách khác.', { duration: 10000 });
      }
    },
    onError: (error: unknown) => {
      const apiErr = error as { status?: number; message?: string };
      if (apiErr.status === 409) {
        toast.error('Schema name hoặc email đã tồn tại. Vui lòng kiểm tra lại.');
      } else {
        toast.error(apiErr.message || 'Lỗi khi khởi tạo thực thể giáo xứ.');
      }
    },
  });
}

// ─── Update Church ────────────────────────────────────────────────────────────

export function useUpdateChurchMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation<UpdateChurchResponse, Error, UpdateChurchRequest>({
    mutationFn: (data) => systemAdminApi.updateChurch(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.churchDetail(id) });
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.churches() });
      toast.success('Cập nhật thông tin giáo xứ thành công!');
    },
    onError: (error: unknown) => {
      toast.error((error as Error).message || 'Lỗi cập nhật thông tin giáo xứ.');
    },
  });
}

// ─── Toggle Church Status ─────────────────────────────────────────────────────

export function useToggleChurchStatusMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation<ToggleChurchStatusResponse, Error, ToggleChurchStatusRequest>({
    mutationFn: (data) => systemAdminApi.toggleChurchStatus(id, data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.churchDetail(id) });
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.churches() });
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.stats() });
      const label = result.status === 'ACTIVE' ? 'kích hoạt' : 'vô hiệu hóa';
      toast.success(`Giáo xứ đã được ${label} thành công.`);
    },
    onError: (error: unknown) => {
      toast.error((error as Error).message || 'Lỗi cập nhật trạng thái giáo xứ.');
    },
  });
}

// ─── Contact Requests ─────────────────────────────────────────────────────────

export function useSystemAdminContactRequestsQuery(
  options?: Omit<UseQueryOptions<ContactRequest[], Error, ContactRequest[], readonly unknown[]>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<ContactRequest[], Error>({
    queryKey: systemAdminKeys.contactRequests(),
    queryFn: () => systemAdminApi.getContactRequests(),
    staleTime: 30000,
    ...options,
  });
}

export function useUpdateContactRequestStatusMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation<UpdateContactRequestStatusResponse, Error, UpdateContactRequestStatusRequest>({
    mutationFn: (data) => systemAdminApi.updateContactRequestStatus(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.contactRequests() });
      toast.success('Cập nhật trạng thái yêu cầu liên hệ thành công!');
    },
    onError: (error: unknown) => {
      toast.error((error as Error).message || 'Lỗi cập nhật trạng thái yêu cầu liên hệ.');
    },
  });
}

// ─── System Notifications ─────────────────────────────────────────────────────

export function useSystemAdminNotificationsQuery(
  options?: Omit<UseQueryOptions<SystemNotification[], Error, SystemNotification[], readonly unknown[]>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<SystemNotification[], Error>({
    queryKey: systemAdminKeys.notifications(),
    queryFn: () => systemAdminApi.getNotifications(),
    staleTime: 30_000,
    ...options,
  });
}

export function useCreateSystemNotificationMutation() {
  const queryClient = useQueryClient();
  return useMutation<{ id: string }, Error, CreateSystemNotificationRequest>({
    mutationFn: (data) => systemAdminApi.createNotification(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.notifications() });
      toast.success('Tạo thông báo hệ thống thành công!');
    },
    onError: (error: unknown) => {
      toast.error((error as Error).message || 'Lỗi khi tạo thông báo hệ thống.');
    },
  });
}

export function useUpdateSystemNotificationMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation<{ id: string }, Error, UpdateSystemNotificationRequest>({
    mutationFn: (data) => systemAdminApi.updateNotification(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.notifications() });
      toast.success('Cập nhật thông báo hệ thống thành công!');
    },
    onError: (error: unknown) => {
      toast.error((error as Error).message || 'Lỗi khi cập nhật thông báo hệ thống.');
    },
  });
}

export function useDeleteSystemNotificationMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation<null, Error, void>({
    mutationFn: () => systemAdminApi.deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: systemAdminKeys.notifications() });
      toast.success('Xóa thông báo hệ thống thành công!');
    },
    onError: (error: unknown) => {
      toast.error((error as Error).message || 'Lỗi khi xóa thông báo hệ thống.');
    },
  });
}

// ─── Audit Logs ───────────────────────────────────────────────────────────────

export function useSystemAdminAuditLogsQuery(
  params?: AuditLogQuery,
  options?: Omit<UseQueryOptions<AuditLogListResponse, Error, AuditLogListResponse, readonly unknown[]>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<AuditLogListResponse, Error>({
    queryKey: systemAdminKeys.auditLogs(params),
    queryFn: () => systemAdminApi.getAuditLogs(params),
    staleTime: 30_000,
    ...options,
  });
}

// ─── Storage & data ───────────────────────────────────────────────────────────

/** Server caches 10 min; refresh() asks it to recompute (lists every R2 object). */
export function useStorageOverviewQuery() {
  const queryClient = useQueryClient();
  const query = useQuery<StorageOverview, Error>({
    queryKey: systemAdminKeys.storage(),
    queryFn: () => systemAdminApi.getStorageOverview(),
    staleTime: 5 * 60_000,
  });
  const refresh = useMutation<StorageOverview, Error>({
    mutationFn: () => systemAdminApi.getStorageOverview(true),
    onSuccess: (data) => queryClient.setQueryData(systemAdminKeys.storage(), data),
    onError: () => toast.error('Không thể làm mới số liệu dung lượng'),
  });
  return { ...query, refresh: refresh.mutate, isRefreshing: refresh.isPending };
}

// ─── Infrastructure ───────────────────────────────────────────────────────────

/** Expiry dates (GHCR token, domain) and external services. */
export function useInfrastructureQuery() {
  return useQuery<InfraOverview, Error>({
    queryKey: systemAdminKeys.infrastructure(),
    queryFn: () => systemAdminApi.getInfrastructure(),
    staleTime: 5 * 60_000,
  });
}

export function useUpdateInfraExpiryMutation() {
  const queryClient = useQueryClient();
  return useMutation<InfraOverview, Error, { key: InfraExpiryKey; expiresAt: string }>({
    mutationFn: ({ key, expiresAt }) => systemAdminApi.updateInfraExpiry(key, expiresAt),
    onSuccess: (data) => {
      queryClient.setQueryData(systemAdminKeys.infrastructure(), data);
      toast.success('Đã cập nhật ngày hết hạn');
    },
    onError: (err) => toast.error(err.message || 'Không thể cập nhật ngày hết hạn'),
  });
}
