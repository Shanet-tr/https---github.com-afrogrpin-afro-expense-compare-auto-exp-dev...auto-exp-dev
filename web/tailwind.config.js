/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  'rgba(var(--theme-primary-rgb), 0.1)',
          100: 'rgba(var(--theme-primary-rgb), 0.2)',
          500: 'var(--theme-primary)',
          600: 'var(--theme-primary)',
          700: 'var(--theme-accent)',
        },
        theme: {
          bg:      'var(--theme-bg)',
          sidebar: 'var(--theme-sidebar)',
          header:  'var(--theme-header)',
          card:    'var(--theme-card)',
          text:    'var(--theme-text)',
          muted:   'var(--theme-text-muted)',
          border:  'var(--theme-border)',
          success: 'var(--theme-success)',
          warning: 'var(--theme-warning)',
          danger:  'var(--theme-danger)',
          input:   'var(--theme-input)',
        },
      },
    },
  },
  plugins: [],
}
