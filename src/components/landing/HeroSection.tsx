import Image from 'next/image';
import Link from 'next/link';
import { Shot } from './Shot';

export function HeroSection() {
  return (
    <section className="relative w-full overflow-hidden">
      {/* The oxblood field ends behind the screenshot, like a book cover under an open page. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[78%] bg-primary lg:h-[70%]" />

      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-12 md:px-6 md:pb-16 md:pt-16">
        <div className="grid items-end gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <h1 className="text-balance font-serif text-[34px] font-bold leading-[1.15] text-white md:text-[52px]">
            Sổ bộ của giáo xứ, tìm là thấy ngay
          </h1>
          <div>
            <p className="max-w-[60ch] text-base leading-relaxed text-white/90 md:text-lg">
              Sổ Giáo Dân giúp văn phòng giáo xứ ghi và tra cứu giáo dân, sổ gia đình, bí tích, hôn phối và
              chứng chỉ giáo lý, trên máy tính lẫn điện thoại.
            </p>
            <p className="mt-4 text-base font-bold text-white md:text-lg">Miễn phí 100% cho các giáo xứ.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                id="hero-cta-btn"
                href="/register"
                className="flex min-h-[48px] items-center justify-center rounded-sm bg-white px-6 text-[15px] font-bold text-primary transition-colors duration-200 hover:bg-vellum focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
              >
                Đăng ký sử dụng
              </Link>
              <a
                href="#tinh-nang"
                className="flex min-h-[48px] items-center justify-center rounded-sm border border-white/60 px-6 text-[15px] font-bold text-white transition-colors duration-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
              >
                Xem tính năng
              </a>
            </div>
          </div>
        </div>

        <div className="relative mt-10 md:mt-14 lg:pr-24">
          <Shot
            name="hero-household"
            alt="Sổ gia đình trong ứng dụng: chủ hộ, vợ, các thành viên và thông tin sổ"
            width={2000}
            height={1250}
            sizes="(max-width: 1280px) 100vw, 1150px"
            preload
            className="shadow-2xl"
          />
          {/* Decorative: the phone screens have their own section below. */}
          <div className="pointer-events-none absolute -bottom-6 right-0 hidden w-[230px] overflow-hidden rounded-md border border-outline-variant bg-surface shadow-2xl lg:block">
            <Image src="/images/landing/mobile-person.webp" alt="" width={600} height={1231} sizes="230px" className="h-auto w-full" />
          </div>
        </div>
        <p className="mt-4 text-[13px] text-on-surface-variant">
          Hình chụp từ ứng dụng với dữ liệu mẫu, không phải giáo dân có thật. Bấm vào hình để phóng to.
        </p>
      </div>
    </section>
  );
}
