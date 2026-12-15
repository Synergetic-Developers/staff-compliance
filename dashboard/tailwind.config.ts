import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";
import typography from "@tailwindcss/typography";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
      },
      colors: {
        canvas: "var(--color-canvas)",
        ink: { DEFAULT: "var(--color-ink)", muted: "var(--color-ink-muted)" },
        placeholder: "var(--color-placeholder)",
        field: "var(--color-field)",
        brand: { DEFAULT: "var(--color-brand)", hover: "var(--color-brand-hover)" },
        surface: "var(--color-surface)",
        subtle: "var(--color-subtle)",
        "line-input": "var(--color-line-input)",
        body: "var(--color-body)",
        line: "var(--color-line)",
        head: "var(--color-head)",
        low: "var(--color-low)",
        delta: "var(--color-delta)",
        chip: "var(--color-chip)",
        "card-tint": "var(--color-card-tint)",
        "title-icon": "var(--color-title-icon)",
        "bar-high": "var(--color-bar-high)",
        "bar-ok": "var(--color-bar-ok)",
        "bar-low": "var(--color-bar-low)",
        "avatar-bg": "var(--color-avatar-bg)",
        "avatar-fg": "var(--color-avatar-fg)",
        "danger-bg": "var(--color-danger-bg)",
        "danger-fg": "var(--color-danger-fg)",
        "info-bg": "var(--color-info-bg)",
        "info-fg": "var(--color-info-fg)",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
          bg: "var(--color-success-bg)",
          fg: "var(--color-success-fg)",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
          bg: "var(--color-warning-bg)",
          fg: "var(--color-warning-fg)",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [tailwindcssAnimate, typography],
};

export default config;
