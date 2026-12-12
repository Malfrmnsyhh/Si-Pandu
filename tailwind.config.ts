import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

const scale = (prefix: string) => ({
  100: `rgb(var(--color-${prefix}-100) / <alpha-value>)`,
  200: `rgb(var(--color-${prefix}-200) / <alpha-value>)`,
  300: `rgb(var(--color-${prefix}-300) / <alpha-value>)`,
  400: `rgb(var(--color-${prefix}-400) / <alpha-value>)`,
  500: `rgb(var(--color-${prefix}-500) / <alpha-value>)`,
  600: `rgb(var(--color-${prefix}-600) / <alpha-value>)`,
  700: `rgb(var(--color-${prefix}-700) / <alpha-value>)`,
  800: `rgb(var(--color-${prefix}-800) / <alpha-value>)`,
  900: `rgb(var(--color-${prefix}-900) / <alpha-value>)`,
});

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-plus-jakarta-sans)', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        // Si Pandu v2.0 Design System Scales (linked to CSS custom properties in globals.css)
        'baltic-blue': scale('baltic-blue'),
        'tropical-teal': scale('tropical-teal'),
        // Named brand-emerald so Tailwind's default emerald-50..950 used in /dashboard & /portal has zero regression
        'brand-emerald': scale('emerald'),
        'light-green': scale('light-green'),
        'tea-green': scale('tea-green'),

        // Semantic Brand Aliases
        brand: {
          ink: 'rgb(var(--color-baltic-blue-100) / <alpha-value>)',
          muted: 'rgb(var(--color-baltic-blue-300) / <alpha-value>)',
          ocean: 'rgb(var(--color-baltic-blue-500) / <alpha-value>)',
          teal: 'rgb(var(--color-tropical-teal-500) / <alpha-value>)',
          emerald: 'rgb(var(--color-emerald-500) / <alpha-value>)',
          lime: 'rgb(var(--color-light-green-500) / <alpha-value>)',
          surface: 'rgb(var(--color-tea-green-900) / <alpha-value>)',
        },

        // shadcn/ui semantic colors
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
