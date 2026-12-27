import Link from 'next/link';

const DATA_RULES = [
  { term: 'Tách riêng từng giáo xứ', text: 'Mỗi giáo xứ có vùng dữ liệu riêng. Giáo xứ này không xem được dữ liệu của giáo xứ khác.' },
  { term: 'Phân quyền ba mức', text: 'Người quản trị, người nhập liệu và người chỉ xem. Chỉ quản trị viên được xóa hồ sơ và quản lý tài khoản.' },
  { term: 'Nhật ký hoạt động', text: 'Ai thêm, sửa hay xóa hồ sơ, vào lúc nào, đều được ghi lại.' },
  { term: 'Sao lưu mỗi ngày', text: 'Cơ sở dữ liệu được sao lưu tự động mỗi ngày sang một nơi lưu trữ khác.' },
  { term: 'Tải về được bất cứ lúc nào', text: 'Quản trị viên của giáo xứ xuất toàn bộ dữ liệu ra một tệp Excel để tự lưu giữ.' },
];

const STEPS = [
  { title: 'Gửi đăng ký', text: 'Điền thông tin giáo xứ và người liên hệ.' },
  { title: 'Chúng tôi liên hệ', text: 'Xác nhận với giáo xứ và giải đáp thắc mắc.' },
  { title: 'Nhận tài khoản', text: 'Tài khoản quản trị của giáo xứ được gửi qua email.' },
  { title: 'Bắt đầu nhập sổ', text: 'Tạo giáo khu, rồi nhập từng hộ gia đình và các bí tích.' },
];

const FAQ = [
  {
    q: 'Giáo xứ có phải trả phí không?',
    a: 'Không. Sổ Giáo Dân miễn phí 100% cho các giáo xứ.',
  },
  {
    q: 'Có phải cài phần mềm vào máy không?',
    a: 'Không. Ứng dụng chạy trong trình duyệt trên máy tính, máy tính bảng và điện thoại. Chỉ cần có mạng và tài khoản của giáo xứ.',
  },
  {
    q: 'Nhiều người trong giáo xứ dùng chung được không?',
    a: 'Được. Quản trị viên của giáo xứ tạo tài khoản cho từng người và chọn quyền phù hợp: quản trị, nhập liệu hoặc chỉ xem.',
  },
  {
    q: 'Giáo xứ đang có dữ liệu trong Excel hoặc phần mềm khác thì sao?',
    a: 'Hiện ứng dụng chưa tự nhập được từ Excel hay phần mềm khác, giáo xứ cần nhập lại. Hãy ghi rõ dữ liệu đang có khi đăng ký để chúng tôi tư vấn.',
  },
  {
    q: 'Nếu ngưng sử dụng, giáo xứ có lấy lại được dữ liệu không?',
    a: 'Có. Quản trị viên xuất được toàn bộ dữ liệu ra tệp Excel bất cứ lúc nào, không cần hỏi chúng tôi.',
  },
];

export function StartSection() {
  return (
    <>
      <section id="du-lieu" className="w-full scroll-mt-16 py-16 md:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 md:px-6 lg:grid-cols-12 lg:gap-14">
          <h2 className="text-balance font-serif text-[28px] font-bold leading-tight text-foreground md:text-[38px] lg:col-span-4">
            Dữ liệu của giáo xứ được giữ thế nào
          </h2>
          <dl className="divide-y divide-outline-variant border-y border-outline-variant lg:col-span-8">
            {DATA_RULES.map((r) => (
              <div key={r.term} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
                <dt className="text-base font-bold text-foreground">{r.term}</dt>
                <dd className="max-w-[62ch] text-base leading-relaxed text-foreground/85">{r.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="bat-dau" className="w-full scroll-mt-16 border-t border-outline bg-surface py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <h2 className="text-balance font-serif text-[28px] font-bold leading-tight text-foreground md:text-[38px]">
              Bắt đầu sử dụng
            </h2>
            <Link
              href="/register"
              className="flex min-h-[48px] items-center justify-center rounded-sm bg-primary px-6 text-[15px] font-bold text-white transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Đăng ký sử dụng
            </Link>
          </div>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t-2 border-primary pt-4">
                <h3 className="font-serif text-xl font-bold text-foreground">
                  {i + 1}. {s.title}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-foreground/85">{s.text}</p>
              </li>
            ))}
          </ol>

          <h2 className="mt-20 font-serif text-[26px] font-bold leading-tight text-foreground md:text-[34px]">Câu hỏi thường gặp</h2>
          <div className="mt-6 divide-y divide-outline-variant border-y border-outline-variant">
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-bold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="material-symbols-outlined text-primary transition-transform duration-200 group-open:rotate-180">expand_more</span>
                </summary>
                <p className="max-w-[70ch] pb-5 text-base leading-relaxed text-foreground/85">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
