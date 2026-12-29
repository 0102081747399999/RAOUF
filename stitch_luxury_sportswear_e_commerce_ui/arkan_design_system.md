---
name: "ARKAN | أركان — Luxury Athletic Design System"
description: "High-contrast Arabic RTL luxury sportswear design system pairing deep obsidian and charcoal surfaces with pure white and warm sand sections, bronze-gold CTAs, and crimson accents."
---

## Overview

**ARKAN | أركان** is a luxury athletic and performance streetwear design system built for full Arabic right-to-left (`dir="rtl"`) e-commerce experiences. It balances bold architectural contrast—alternating deep obsidian and charcoal slate bands with crisp pure white and warm sand sections—so dark and light garments pop with studio clarity. Muted bronze-gold drives primary calls to action and active states, while deep crimson and dark olive mark limited drops, badges, and key garment colorways.

## Colors

The palette preserves exact brand hexes for alternating dark/light editorial sections and garment color swatches, avoiding washed-out mid-tones.

- **Obsidian (`#0F1115`) & Charcoal Slate (`#1A1D24`):** Primary dark canvas for the header, hero banner, and featured men's and compression collections.
- **Pure White (`#FFFFFF`) & Warm Sand (`#EAE0D5` / `#D4C5B4`):** High-contrast light surfaces used to frame crimson, olive, black, and white garments cleanly.
- **Bronze Gold (`#C5A059`):** Primary CTA fill and active state highlight.
- **Crimson Accent (`#9E1B32`) & Dark Olive (`#3D4A30`):** Promotional badges ("جديد", "الأكثر مبيعاً"), urgency tags, and core apparel swatches.

```yaml
colors:
  obsidian: "#0F1115"
  on-obsidian: "#FFFFFF"
  charcoal-slate: "#1A1D24"
  on-charcoal-slate: "#F9EFE4"
  pure-white: "#FFFFFF"
  on-pure-white: "#0F1115"
  warm-sand: "#EAE0D5"
  on-warm-sand: "#1F1B14"
  sand-taupe: "#D4C5B4"
  on-sand-taupe: "#1F1B14"
  bronze-gold: "#C5A059"
  on-bronze-gold: "#0F1115"
  crimson-accent: "#9E1B32"
  on-crimson-accent: "#FFFFFF"
  olive-badge: "#3D4A30"
  on-olive-badge: "#FFFFFF"
  surface-soft: "#F9EFE4"
  on-surface-soft: "#1F1B14"
  outline-dark: "#2F3035"
  outline-light: "#CEC5BA"
  muted-on-dark: "#AAABB0"
  muted-on-light: "#4C463E"
  success: "#2E6F40"
  on-success: "#FFFFFF"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
```

## Typography

**Cairo** leads all Arabic and Latin headlines, navigation items, prices, and action labels with geometric authority. **Readex Pro** handles product descriptions, sizing tables, and checkout helper copy for effortless RTL legibility. **JetBrains Mono** formats SKU codes and tabular sizing specs.

```yaml
typography:
  display-lg:
    fontFamily: "Cairo"
    fontSize: 56px
    fontWeight: 800
    lineHeight: 64px
    letterSpacing: 0px
  display-lg-mobile:
    fontFamily: "Cairo"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: 0px
  display-md:
    fontFamily: "Cairo"
    fontSize: 44px
    fontWeight: 800
    lineHeight: 52px
    letterSpacing: 0px
  display-md-mobile:
    fontFamily: "Cairo"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Cairo"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: 0px
  headline-lg-mobile:
    fontFamily: "Cairo"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Cairo"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Cairo"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Cairo"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Readex Pro"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Readex Pro"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Cairo"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Cairo"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Cairo"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The storefront uses a **12-column desktop grid** (max-width `1280px` with `32px` page margins and `24px` card gutters) and collapses cleanly to a **4-column mobile grid** (`16px` margins). Full-bleed alternating section bands (`obsidian`, `pure-white`, `warm-sand`, `charcoal-slate`) create a deliberate editorial rhythm with generous `64px` vertical section breathing room. Always set `dir="rtl"` and `lang="ar"` on `<html>`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 32px
```

## Elevation & Depth

Depth is achieved through **crisp tonal contrast** and **low-contrast structural outlines** (`1px` borders in `outline-dark` on dark cards and `outline-light` on light cards) rather than heavy drop shadows. Overlays and slide-over drawers use solid `obsidian` or `pure-white` surfaces with crisp borders—no glassmorphic blur.

## Shapes

Product cards and editorial showcase containers use **smooth `16px` rounded corners (`rounded-lg`)** as requested, while interactive swatches, pills, and primary CTA buttons use `full` pill or `12px` (`md`) radii for tactile precision.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and athletic: swatch selection, quick-add hover states, and cart drawer transitions use crisp `150ms–250ms` easing without bouncy or decorative loops.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Confident, refined, and performance-driven Arabic copy (e.g., "أداء بلا حدود"، "خامات مصممة للحركة"). Zero clutter or generic filler.
- **Terminology:** Consistent Egyptian/MENA luxury sportswear terms: "تيشيرتات رياضية"، "شورتات مخططة"، "استريتشات ضاغطة"، "أضف للسلة"، "وصلنا حديثاً"، "الأكثر مبيعاً".
- **Currency & Numbers:** Display prices in Egyptian Pounds (`ج.م`) with `tabular-nums` for clean alignment.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
