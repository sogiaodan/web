---
name: Sổ Giáo Dân
description: The parish register of a Vietnamese Catholic parish, digitised.
colors:
  vellum: "#FDFBF7"
  surface: "#FFFFFF"
  surface-container-low: "#FAF8F5"
  surface-container: "#F5F5F4"
  ink: "#1C1917"
  ink-muted: "#736C67"
  outline: "#E7E5E4"
  outline-variant: "#D6D3D1"
  oxblood: "#8B2635"
  oxblood-wash: "#FAF6F6"
  success: "#166534"
  success-bg: "#F0FDF4"
  amber: "#B45309"
  amber-bg: "#FFFBEB"
  error: "#B91C1C"
  error-bg: "#FEF2F2"
typography:
  display:
    fontFamily: "Lora, ui-serif, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "Lora, ui-serif, Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Lora, ui-serif, Georgia, serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Work Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Work Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.12em"
rounded:
  sm: "2px"
  md: "4px"
  full: "9999px"
spacing:
  field-x: "16px"
  field-y: "12px"
  card: "24px"
components:
  button-primary:
    backgroundColor: "{colors.oxblood}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    padding: "0 24px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "40px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "{spacing.card}"
  nav-item-active:
    backgroundColor: "{colors.oxblood-wash}"
    textColor: "{colors.oxblood}"
  field-label:
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
---

# Design System: Sổ Giáo Dân

## Overview

**Creative North Star: "The Parish Register" (Sổ bộ giáo xứ)**

The interface is the parish's register book brought onto a screen: warm vellum paper, ink-dark serif headings, a single oxblood accent like the red rubric of a liturgical book, and ruled lines instead of heavy boxes. It should feel orderly, dignified and permanent, the way a well-kept sổ bộ does, while staying a practical tool that a parish office uses all day on a desktop and on a phone.

Restraint carries the identity. One accent colour, quiet surfaces, small corners and light shadows let the records themselves be the content. Nothing glows, bounces or competes for attention; status and errors use colour only where they mean something.

**Key Characteristics:**
- Warm vellum page (#FDFBF7) with white record cards on top.
- Lora serif for headings, Work Sans for everything you read and type.
- One accent: oxblood (#8B2635) for primary actions, active navigation and required marks.
- Ruled, ledger-like structure: thin warm-grey borders, uppercase tracked labels.
- Small corners (2 to 4px); pills only for avatars, chips and badges.

## Colors

A warm, paper-and-ink palette with one oxblood accent and muted semantic colours.

### Primary
- **Oxblood** (#8B2635): primary buttons, active navigation, links, focus rings, the required-field asterisk, brand mark. Hover is oxblood at 90% opacity; washes use oxblood at 5 to 10% (icon tiles, corner accents).
- **Oxblood Wash** (#FAF6F6): background of the active sidebar item.

### Neutral
- **Vellum** (#FDFBF7): the page background behind everything.
- **Surface** (#FFFFFF): cards, inputs, tables, dialogs.
- **Surface Container Low** (#FAF8F5) and **Surface Container** (#F5F5F4): grouped panels, table headers, hover states.
- **Ink** (#1C1917): body text and headings.
- **Ink Muted** (#736C67): secondary text, labels, placeholders, table headers. Chosen to keep 4.5:1 on every surface, including Surface Container.
- **Outline** (#E7E5E4) and **Outline Variant** (#D6D3D1): rules, card borders, input borders.

### Semantic
- **Success** (#166534 on #F0FDF4): residing / active status, confirmations.
- **Amber** (#B45309 on #FFFBEB): absent / dissolved status, warnings.
- **Error** (#B91C1C on #FEF2F2): validation errors, destructive actions.

### Named Rules
**The Vellum Rule.** The cream page is the brand, not a default: keep the vellum background and white cards; a detector's "cream palette" warning does not apply here.

**The One Rubric Rule.** Oxblood is the only accent. Do not add a second brand colour, gradients or tinted backgrounds beyond the 5 to 10% washes.

## Typography

**Display Font:** Lora (with Georgia, serif), dignified and bookish, for page titles and section headings.
**Body Font:** Work Sans (with system sans-serif), plain and legible, for UI text, tables and forms.

### Hierarchy
- **Display** (Lora 700, 30px on desktop, 24px on mobile, line-height 1.2): page titles.
- **Headline** (Lora 700, 24px): large section or record headers.
- **Title** (Lora 700, 16px): card and form section headers (`SectionHeader`).
- **Body** (Work Sans 400, 14px, line-height 1.5): all running text, table cells, inputs; 16px on mobile inputs.
- **Label** (Work Sans 700, 11px, uppercase, tracking 0.12em): field labels, table headers, small metadata.

**The 11px Floor Rule.** No UI text below 11px. Only the fixed-size print layouts (catechism certificates) may go smaller.

## Layout

A left sidebar for navigation and a content column of cards on the vellum page. Forms are grouped into cards with a `SectionHeader`, fields in one or two columns. Tables become stacked cards on mobile; every task must be completable on a phone. Spacing follows Tailwind's 4px scale: 16px inside fields horizontally, 12px vertically, 24px inside cards.

### Public pages (landing, /register)

The same world at reading size, because visitors read rather than operate: section headings Lora 700 at 26 to 38px (hero 34px on phones, 52px on desktop), running text 16px, form and list text 15px, notes 13px. The hero and the closing call to action are full oxblood fields; everything between stays on vellum, white or Surface Container. The product is shown, not described: real screens (`Shot`, press to enlarge) from staging with synthetic records and the parish renamed "Giáo xứ Mẫu", never from production. Claims on these pages must be true of the shipped app; no invented numbers or testimonials.

## Elevation & Depth

Mostly flat with tonal layering: white cards on vellum, separated by thin Outline borders.

**Shadow Vocabulary:**
- `shadow-sm` (Tailwind default): cards and primary buttons, a barely-there lift.
- `shadow-xl` / `shadow-2xl`: modal dialogs and drawers only.

**The Ruled Page Rule.** Separate with lines and tone, not with heavy shadows or thick borders.

## Shapes

Small, precise corners: 2px (`rounded-sm`) for buttons, 4px (`rounded`, `rounded-md`) for cards and inputs. Full rounding only for avatars, chips and status badges. The signature form is the **corner accent**: a small oxblood triangle (10% or 5% opacity) cut into the top-right corner of feature cards, like a ribbon marker in a book.

## Components

**Buttons.** Primary: oxblood background, white bold 14px text, 2px corners, 48px tall (44px in dense toolbars), `shadow-sm`, hover at 90% opacity, focus ring oxblood with offset, disabled at 50% opacity. Secondary: white with an Outline border and Ink Muted text, hover Surface Container. Destructive actions use Error.

**Inputs.** White, Outline border, 4px corners, 12px by 16px padding, 14px Work Sans in Ink (16px below `md`, so iOS Safari does not zoom into the field); focus shows a 1px oxblood ring; errors switch the border to Error and show `FieldError` (icon plus 12px Error text). Labels above the field use the Label style; required fields add an oxblood asterisk. Every label points at its control (`htmlFor`/`id`), and an invalid control carries `aria-invalid` and `aria-describedby` to its error. A failed submit names the fields to fix and moves the caret to the first one. Forms set `noValidate` and validate themselves, so browser bubbles never appear. A choice with no safe default (Giới tính) starts empty and is asked first, because it decides which saints' names are offered.

**Search pickers.** Linking a person or household is a combobox: type at least two letters, arrow keys move through the results, Enter picks, Escape closes. "No results" and "search failed" are different messages, and "no results" may offer the next step (add the person). Text typed without picking a result links nobody, so submit flags it ("Chưa chọn từ danh sách gợi ý") instead of dropping it.

**Cards.** White, Outline border, 4px corners, 24px padding, optional `shadow-sm`. Feature cards may carry the corner accent.

**Navigation.** Sidebar items in Ink Muted; the active item gets the Oxblood Wash background, oxblood semibold text and a 4px oxblood right border. Icons are Material Symbols (outlined).

**Tables.** Header row in Label style on Surface Container Low, rows separated by Outline rules, hover Surface Container. On mobile each row renders as a card.

**Status badges.** Small uppercase bold 11px text on the matching semantic background with a 20% border: Success for residing, Amber for absent or dissolved, neutral grey for moved.

**Dialogs.** Hand-written `fixed inset-0` overlays: a white panel with `shadow-2xl` over a dimmed page, `role="dialog"` (or `alertdialog`) with `aria-modal` and a labelled title; focus moves in on open, Tab stays inside, Escape closes (not while saving) and focus returns to the trigger. A failed save keeps the dialog open and says why.

**Leaving a form.** A form with unsaved input asks before Hủy, the back arrow, any in-app link (breadcrumb, sidebar) or closing the tab ("Bỏ thông tin đang nhập?"), with "Tiếp tục nhập" as the default. A failed save keeps asking; only a save that went through lets the page go.

## Do's and Don'ts

### Do:
- **Do** use the token classes from `src/app/globals.css` (`text-on-surface-variant`, `border-outline`, `bg-surface-container`), not raw hex values.
- **Do** keep every label and message in Vietnamese with the exact terms from the domain glossary.
- **Do** keep text at 11px or larger and contrast at 4.5:1 or better.
- **Do** give every table a mobile card layout and keep touch targets around 44px.
- **Do** use Lora only for headings and Work Sans for everything else.

### Don't:
- **Don't** add dark mode, gradients, glows or a second accent colour.
- **Don't** use corners larger than 4px on cards, buttons or inputs.
- **Don't** use English labels or abbreviations in the UI.
- **Don't** use heavy shadows outside dialogs and drawers.
- **Don't** put real parishioner data in mocks, screenshots or examples.
