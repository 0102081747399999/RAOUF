/**
 * ARKAN | أركان — Shared Tailwind CSS Configuration
 * IMPORTANT: Loaded AFTER https://cdn.tailwindcss.com so custom tokens apply properly!
 */
tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'obsidian': '#0F1115',
        'on-obsidian': '#FFFFFF',
        'charcoal-slate': '#1A1D24',
        'on-charcoal-slate': '#F9EFE4',
        'pure-white': '#FFFFFF',
        'on-pure-white': '#0F1115',
        'warm-sand': '#EAE0D5',
        'on-warm-sand': '#1F1B14',
        'sand-taupe': '#D4C5B4',
        'on-sand-taupe': '#1F1B14',
        'bronze-gold': '#C5A059',
        'on-bronze-gold': '#0F1115',
        'crimson-accent': '#9E1B32',
        'on-crimson-accent': '#FFFFFF',
        'olive-badge': '#3D4A30',
        'on-olive-badge': '#FFFFFF',
        'surface-soft': '#F9EFE4',
        'on-surface-soft': '#1F1B14',
        'outline-dark': '#2A2E37',
        'outline-light': '#D5CCC0',
        'muted-on-dark': '#B8BAC0',
        'muted-on-light': '#4A443C',
        'success': '#2E6F40',
      },
      fontFamily: {
        'sans': ['"Cairo"', 'sans-serif'],
        'display': ['"Cairo"', 'sans-serif'],
        'headline': ['"Cairo"', 'sans-serif'],
        'title': ['"Cairo"', 'sans-serif'],
        'body': ['"Cairo"', 'sans-serif'],
        'label': ['"Cairo"', 'sans-serif'],
        'mono': ['"JetBrains Mono"', '"Cairo"', 'monospace'],
      }
    }
  }
};
