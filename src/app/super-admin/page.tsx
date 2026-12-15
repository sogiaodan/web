import { redirect } from 'next/navigation';
import { ADMIN_PATHS } from '@/lib/admin-host';

export default function SuperAdminIndexPage() {
  redirect(ADMIN_PATHS.home);
}
