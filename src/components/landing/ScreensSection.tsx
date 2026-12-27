import { Shot } from './Shot';

const SCREENS = [
  { name: 'parishioners', title: 'Danh sách giáo dân', text: 'Tìm, lọc và xuất danh sách.' },
  { name: 'households', title: 'Danh sách hộ giáo', text: 'Theo giáo khu và trạng thái hộ.' },
  { name: 'split', title: 'Tách hộ', text: 'Lập sổ mới cho người con đã lập gia đình.' },
  { name: 'marriages', title: 'Sổ hôn phối', text: 'Chú rể, cô dâu, người làm chứng, số sổ.' },
  { name: 'batch', title: 'Nhập bí tích theo đợt', text: 'Ghi cả lớp trong một lần.' },
  { name: 'catechism', title: 'Chứng chỉ giáo lý', text: 'Hôn nhân và Dự tòng.' },
  { name: 'zones', title: 'Giáo khu', text: 'Trưởng khu, số hộ và số giáo dân.' },
  { name: 'groups', title: 'Hội đoàn', text: 'Trưởng nhóm, thành viên và chức vụ.' },
  { name: 'priests', title: 'Linh mục', text: 'Cha xứ, cha phó và cha khách.' },
  { name: 'sacrament-new', title: 'Ghi nhận bí tích', text: 'Các ô nhập theo thứ tự của sổ giấy.' },
  { name: 'accounts', title: 'Tài khoản và quyền', text: 'Mỗi người một tài khoản riêng.' },
  { name: 'settings', title: 'Cài đặt và xuất Excel', text: 'Tải toàn bộ dữ liệu của giáo xứ.' },
];

const PHONES = [
  { name: 'mobile-parishioners', alt: 'Danh sách giáo dân trên điện thoại' },
  { name: 'mobile-person', alt: 'Hồ sơ giáo dân trên điện thoại' },
  { name: 'mobile-household', alt: 'Sổ gia đình trên điện thoại' },
  { name: 'mobile-batch', alt: 'Nhập bí tích theo đợt trên điện thoại' },
];

export function ScreensSection() {
  return (
    <section id="man-hinh" className="w-full scroll-mt-16 border-y border-outline bg-surface-container py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <h2 className="text-balance font-serif text-[28px] font-bold leading-tight text-foreground md:text-[38px]">
          Xem từng màn hình
        </h2>
        <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-foreground/85">
          Đây là các màn hình giáo xứ dùng mỗi ngày, chụp với dữ liệu mẫu. Bấm vào hình để phóng to.
        </p>

        <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
          {SCREENS.map((s) => (
            <li key={s.name}>
              <Shot name={s.name} alt={`Màn hình ${s.title}`} width={1600} height={1000} sizes="(max-width: 1024px) 50vw, 400px" />
              <h3 className="mt-2 text-[15px] font-bold leading-snug text-foreground sm:mt-3 sm:text-base">{s.title}</h3>
              <p className="mt-0.5 text-[13px] leading-snug text-on-surface-variant sm:text-[15px]">{s.text}</p>
            </li>
          ))}
        </ul>

        <div className="mt-20 grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-4">
            <h2 className="text-balance font-serif text-[26px] font-bold leading-[1.25] text-foreground md:text-[34px]">
              Trên điện thoại cũng làm được đủ việc
            </h2>
            <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-foreground/85">
              Cha xứ xem hồ sơ khi đi thăm gia đình, trưởng khu tra cứu tại chỗ, thư ký nhập liệu ngay sau thánh
              lễ. Mở bằng trình duyệt, không cần cài phần mềm; có thể thêm biểu tượng ra màn hình chính.
            </p>
          </div>
          <ul className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 lg:col-span-8 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
            {PHONES.map((p) => (
              <li key={p.name} className="w-[210px] shrink-0 snap-start lg:w-auto">
                <Shot name={p.name} alt={p.alt} width={600} height={1231} sizes="210px" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
