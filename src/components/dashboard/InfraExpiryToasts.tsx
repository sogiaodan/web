'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useInfrastructureQuery } from '@/lib/queries/useSystemAdminQueries';
import { ADMIN_PATHS } from '@/lib/admin-host';
import { expiryLabel, formatIsoDate } from '@/lib/infra-expiry';

/**
 * On the portal home: one toast per item that expires within the warning
 * window (or already has), pointing to the infrastructure page. Renders nothing.
 */
export default function InfraExpiryToasts() {
  const { data } = useInfrastructureQuery();
  const router = useRouter();
  const shown = useRef(false);

  useEffect(() => {
    if (!data || shown.current) return;
    shown.current = true;
    for (const item of data.expiries) {
      if (item.level === 'ok') continue;
      const show = item.level === 'expired' ? toast.error : toast.warning;
      show(`${item.name}: ${expiryLabel(item)}`, {
        id: `infra-expiry-${item.key}`,
        description: `Hết hạn ${formatIsoDate(item.expiresAt)}. Gia hạn rồi cập nhật ngày mới.`,
        duration: 20_000,
        action: { label: 'Xem', onClick: () => router.push(ADMIN_PATHS.infrastructure) },
      });
    }
  }, [data, router]);

  return null;
}
