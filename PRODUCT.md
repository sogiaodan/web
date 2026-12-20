# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: the parish office (thư ký / văn phòng giáo xứ).** Office staff or volunteers who enter and look up records every day: new parishioners, households, sacraments after a ceremony, marriages, catechism certificates. They are not technical and often move between a paper register and the screen.
- **Secondary:** the parish priest and assistant priests, who mostly look up, review and export; zone heads and parish council members who look things up; the platform operator (Quản trị hệ thống) in the separate system-admin portal.
- Roles inside a parish: ADMIN, EDITOR (create, edit, export) and VIEWER (read only). The UI only hides controls; the API enforces.

## Product Purpose

Sổ Giáo Dân is the parish register of a Vietnamese Catholic parish, digitised: parishioners, households (sổ gia đình), zones, sacraments, marriages, catechism certificates, parish groups and priests. It replaces the paper books and spreadsheets a parish office keeps, so a record can be found in seconds and stays consistent across households, sacraments and family links.

Success: the office can record a ceremony or a family change in one sitting without errors, find any person or household quickly, and trust that the digital record matches the paper book.

## Positioning

Built for the Vietnamese Catholic parish specifically: its vocabulary (Tên Thánh, Hộ giáo, Giáo khu, Hôn phối khác đạo, Chuẩn hôn), its paper-register references (Số Sổ, Số Trang, Số Danh Bộ) and its workflows (batch entry for one ceremony, splitting a household), in Vietnamese. Each parish is a separate tenant with its own data.

## Operating Context

- Used in the parish office on a desktop and on phones about equally: data entry happens on both, so every screen must work fully on mobile (tables have a card layout on mobile).
- Records are often typed from a paper register or a handwritten form, so fields mirror the paper book.
- Light theme only. All user-facing text is Vietnamese with full diacritics; dates show as dd/MM/yyyy.
- Certificates (chứng chỉ giáo lý) are printed from the app at a fixed size.

## Capabilities and Constraints

- Areas: Giáo dân, Hộ giáo, Giáo khu, Bí tích (Rửa tội, Rước lễ lần đầu, Thêm sức, Xức dầu, Truyền chức), Hôn phối, Chứng chỉ Giáo lý, Hội đoàn, Linh mục, Nhật ký hoạt động, parish settings and accounts; a public landing page; a system-admin portal on `admin.*`.
- Terminology follows `docs/domain.md` in the platform repo; use those exact Vietnamese terms in the UI.
- The data is personal (real parishioners in production). Never use real records in designs, mocks, screenshots or examples; use synthetic data. Design reviews run on localhost or staging, never production.
- Households and household heads cannot be deleted, only dissolved; parishioner delete is not exposed in the UI.

## Brand Commitments

- Product name shown to users: "Sổ Giáo Dân".
- Voice: respectful, plain Vietnamese suited to a parish office; no slang, no English labels in the UI.
- Brand assets: `public/brand/` (icons, manifest).

## Evidence on Hand

- Staging holds synthetic sample parishes and records only. There are no testimonials, metrics or case studies to quote: do not invent them.

## Product Principles

1. **The record must be right.** Accuracy and consistency with the paper register come before speed or flourish.
2. **Find it fast.** Any person, household or sacrament should be one search or one filter away.
3. **Plain for non-technical staff.** Clear Vietnamese labels, predictable layouts, nothing to learn twice.
4. **Equal on desktop and phone.** No task is desktop-only.
5. **Privacy by default.** Personal data is shown only where the task needs it.

## Accessibility & Inclusion

WCAG 2.2 AA: text contrast at least 4.5:1 on every surface (including `surface-container`), visible keyboard focus. Many users are older: no text smaller than 11px (print-only certificate layouts excepted), comfortable touch targets on mobile (about 44px), and readable placeholders.
