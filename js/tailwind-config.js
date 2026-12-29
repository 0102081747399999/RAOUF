/**
 * RAOUF STORE — Shared Tailwind CSS Configuration
 * Loaded AFTER https://cdn.tailwindcss.com
 */
tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'obsidian': '#0B0D11',
        'on-obsidian': '#FFFFFF',
        'charcoal-slate': '#151821',
        'on-charcoal-slate': '#F9EFE4',
        'pure-white': '#FFFFFF',
        'on-pure-white': '#0B0D11',
        'warm-sand': '#EAE0D5',
        'on-warm-sand': '#1F1B14',
        'sand-taupe': '#D4C5B4',
        'on-sand-taupe': '#1F1B14',
        'bronze-gold': '#D4AF61',
        'on-bronze-gold': '#0B0D11',
        'crimson-accent': '#B01E38',
        'on-crimson-accent': '#FFFFFF',
        'olive-badge': '#3D4A30',
        'on-olive-badge': '#FFFFFF',
        'surface-soft': '#F7F1E8',
        'on-surface-soft': '#1F1B14',
        'outline-dark': '#262B36',
        'outline-light': '#D5CCC0',
        'muted-on-dark': '#C9CCD4',
        'muted-on-light': '#4A443C',
        'success': '#2E6F40',
      },
      fontFamily: {
        'sans': ['"Cairo"', 'sans-serif'],
        'display': ['"Montserrat"', '"Cairo"', 'sans-serif'],
        'headline': ['"Cairo"', 'sans-serif'],
        'title': ['"Cairo"', 'sans-serif'],
        'body': ['"Cairo"', 'sans-serif'],
        'label': ['"Cairo"', 'sans-serif'],
        'mono': ['"JetBrains Mono"', '"Montserrat"', 'monospace'],
      }
    }
  }
};
