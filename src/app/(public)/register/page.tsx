import type { Metadata } from 'next';
import { APP_BASE_URL } from '@/lib/configs';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { LandingFooter } from '@/components/landing/LandingFooter';
import RegisterClient from './RegisterClient';

export const metadata: Metadata = {
  metadataBase: new URL(APP_BASE_URL),
  title: 'Đăng ký sử dụng - Sổ Giáo Dân',
  description: 'Gửi thông tin giáo xứ để đăng ký sử dụng Sổ Giáo Dân. Chúng tôi sẽ liên hệ và gửi tài khoản quản trị cho giáo xứ.',
  alternates: { canonical: 'https://sogiaodan.io.vn/register' },
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <LandingHeader />
      <RegisterClient />
      <LandingFooter />
    </main>
  );
}
