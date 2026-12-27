'use client';

import Image from 'next/image';
import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { PROJECT_LINKS } from '@/lib/configs';

export function LandingHeader() {
  const { user, isLoading } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-vellum border-b border-outline-variant">
      <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between max-w-7xl">

        {/* Left: Logo */}
        <Link href="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity min-h-[44px] min-w-[44px]">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-primary overflow-hidden bg-white shadow-sm">
            <Image src="/brand/icon-192.png" alt="Logo" width={40} height={40} className="h-full w-full object-contain" />
          </div>
          <span className="font-serif text-[20px] font-bold text-foreground">
            Sổ Giáo Dân
          </span>
        </Link>

        {/* Center: Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-4">
            {PROJECT_LINKS.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="font-sans text-foreground text-sm font-medium hover:text-primary transition-all duration-200 ease-in-out min-h-[44px] flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-2"
              >
                {link.name}
              </Link>
            ))}
          </nav>

        {/* Right: CTA & Mobile Toggle */}
        <div className="flex items-center gap-2 md:gap-4">
          {isLoading ? (
            <div className="h-[44px] w-[100px] bg-foreground/5 animate-pulse rounded" />
          ) : user ? (
            <Link
              href="/dashboard"
              className="bg-primary text-white font-sans text-sm font-medium px-5 h-[44px] rounded flex items-center justify-center hover:bg-primary/90 transition-all duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-vellum"
            >
              Vào Hệ Thống
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="flex h-[44px] items-center justify-center rounded-sm px-3 text-sm font-medium text-foreground transition-colors duration-200 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:px-4"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="hidden h-[44px] items-center justify-center rounded-sm bg-primary px-5 text-sm font-bold text-white transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-vellum sm:flex"
              >
                Đăng ký sử dụng
              </Link>
            </>
          )}

          <button
            className="lg:hidden flex items-center justify-center h-[44px] w-[44px] text-foreground hover:bg-black/5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? 'Đóng danh mục' : 'Mở danh mục'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-vellum border-b border-outline-variant px-4 py-4 space-y-4 shadow-lg absolute left-0 right-0 top-16">
            <nav className="flex flex-col gap-2">
              {PROJECT_LINKS.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="font-sans text-foreground text-base font-medium hover:text-primary transition-all duration-200 ease-in-out h-[44px] flex items-center border-b border-outline-variant/30 px-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:bg-black/5"
                >
                  {link.name}
                </Link>
              ))}
              {!user && (
                <Link
                  href="/register"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="mt-2 flex h-[48px] items-center justify-center rounded-sm bg-primary text-[15px] font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:hidden"
                >
                  Đăng ký sử dụng
                </Link>
              )}
            </nav>
        </div>
      )}
    </header>
  );
}
