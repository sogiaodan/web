import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Shot } from './Shot';

const FEATURES = [
  {
    title: 'Mỗi giáo dân một hồ\u00a0sơ, kèm gia\u00a0phả ba\u00a0đời',
    text: 'Cha mẹ, bạn đời, con cháu và các bí tích đã lãnh nhận nằm trên cùng một trang. Bấm vào một người là mở hồ sơ của người đó.',
    points: [
      'Tìm theo tên thánh, họ tên hoặc bí danh, gõ không dấu cũng ra',
      'Lọc theo giáo khu, giới tính, độ tuổi, tình trạng hôn nhân',
      'Xuất danh sách ra tệp CSV để mở bằng Excel',
    ],
    shot: { name: 'person-family', alt: 'Hồ sơ giáo dân: cha mẹ, bạn đời, gia phả ba đời và tiến trình bí tích', width: 2100, height: 2020 },
  },
  {
    title: 'Sổ gia đình đi theo từng thay đổi trong nhà',
    text: 'Khi người con lập gia đình, tách hộ sẽ chuyển người con cùng vợ hoặc chồng và các cháu sang sổ mới. Sổ của cha mẹ vẫn ghi ai đã ra riêng và đang ở hộ nào.',
    points: [
      'Giữ số sổ và ngày cấp sổ như bản giấy',
      'Ghi nhận hôn phối và lập sổ gia đình mới trong cùng một lần nhập',
      'Theo dõi hộ đang cư trú, đã chuyển xứ hoặc đã giải thể',
    ],
    shot: { name: 'household-book', alt: 'Sổ gia đình: thành viên hiện tại và thành viên đã tách hộ', width: 2140, height: 2250 },
  },
  {
    title: 'Ghi bí tích khớp với sổ giấy',
    text: 'Rửa tội, Rước lễ lần đầu, Thêm sức và Hôn phối đều có số sổ, số trang, số danh bộ, linh mục cử hành và người đỡ đầu hoặc người làm chứng.',
    points: [
      'Nhập theo đợt cho cả lớp: ngày, nơi cử hành và linh mục chỉ điền một lần',
      'Có mục riêng cho hôn phối khác đạo',
      'Không cho ghi hôn phối khi hai người có họ hàng gần hoặc đang có hôn phối khác',
    ],
    shot: { name: 'sacraments', alt: 'Sổ Bí tích: danh sách rửa tội với cha mẹ, người đỡ đầu, linh mục và số sổ', width: 1600, height: 1000 },
  },
  {
    title: 'In giấy chứng nhận từ hồ sơ đã có',
    text: 'Giấy chứng nhận Rửa tội, Thêm sức và chứng chỉ Giáo lý được điền sẵn từ hồ sơ, theo khổ A4. Dòng chữ ký để trống cho cha xứ ký và đóng dấu.',
    points: [
      'Chứng chỉ Giáo lý Hôn nhân và Giáo lý Dự tòng',
      'Cấp được cho cả người ngoài giáo xứ',
      'Tra lại theo tên hoặc số hiệu khi có người xin cấp lại',
    ],
    shot: { name: 'certificate', alt: 'Giấy chứng nhận hoàn thành Giáo lý Hôn nhân, khổ A4', width: 1600, height: 2300 },
    narrow: true,
  },
];

export function FeaturesSection() {
  return (
    <section id="tinh-nang" className="w-full scroll-mt-16 py-16 md:py-24">
      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-4 md:gap-28 md:px-6">
        {FEATURES.map((feature, i) => (
          <div key={feature.title} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
            <div className={cn('lg:col-span-5', i % 2 === 1 && 'lg:order-2')}>
              <h2 className="text-balance font-serif text-[26px] font-bold leading-[1.25] text-foreground md:text-[34px]">
                {feature.title}
              </h2>
              <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-foreground/85">{feature.text}</p>
              <ul className="mt-6 divide-y divide-outline border-y border-outline">
                {feature.points.map((point) => (
                  <li key={point} className="flex gap-3 py-3 text-[15px] leading-relaxed text-foreground">
                    <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-7">
              <Shot
                {...feature.shot}
                sizes="(max-width: 1024px) 100vw, 700px"
                className={feature.narrow ? 'mx-auto max-w-[460px]' : undefined}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
