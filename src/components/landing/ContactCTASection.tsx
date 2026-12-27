'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { ContactFormModal } from './ContactFormModal';

export function ContactCTASection() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <section id="lien-he" className="w-full scroll-mt-16 bg-primary py-16 md:py-24">
        <div className="container mx-auto px-4 max-w-4xl flex flex-col items-center justify-center text-center">
          <h2 className="font-serif text-[24px] md:text-[36px] font-bold text-white mb-4 leading-tight">
            Đưa sổ bộ của giáo xứ lên Sổ Giáo Dân
          </h2>
          <p className="font-sans text-[15px] md:text-[18px] text-white/90 mb-10 max-w-2xl leading-relaxed">
            Gửi đăng ký để giáo xứ có tài khoản, hoặc nhắn cho chúng tôi nếu quý cha và quý vị muốn hỏi thêm trước.
          </p>

          <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/register"
              className="flex min-h-[48px] items-center justify-center rounded-sm bg-white px-8 text-[15px] font-bold text-primary transition-colors duration-200 hover:bg-vellum focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              Đăng ký sử dụng
            </Link>
            <button
              id="open-contact-modal-btn"
              type="button"
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-sm border border-white/60 px-8 text-[15px] font-bold text-white transition-colors duration-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
              onClick={() => setIsModalOpen(true)}
            >
              <MessageCircle aria-hidden="true" className="h-5 w-5" />
              Gửi câu hỏi
            </button>
          </div>
        </div>
      </section>

      <ContactFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
