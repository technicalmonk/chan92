export const palette = {
  bg: "#090B10",
  surface: "#111520",
  surfaceElevated: "#181E2E",
  surfaceHover: "#1F263A",
  border: "#252D42",
  borderSubtle: "#1B2133",
  text: "#F3F5FA",
  textMuted: "#A0AAC2",
  textSubtle: "#6E7891",
  accent: "#E2E8F0",
  accentStrong: "#FFFFFF",
  danger: "#F43F5E",
  success: "#22C55E",
} as const;

export const formatTheme = {
  reddit: {
    label: "Reddit",
    shortLabel: "r/",
    accent: "#FF5C35",
    bgTint: "rgba(255, 92, 53, 0.12)",
    borderTint: "rgba(255, 92, 53, 0.35)",
  },
  chan: {
    label: "4chan",
    shortLabel: "/b/",
    accent: "#6BC45E",
    bgTint: "rgba(107, 196, 94, 0.12)",
    borderTint: "rgba(107, 196, 94, 0.35)",
  },
  tweet: {
    label: "X Stream",
    shortLabel: "@",
    accent: "#38BDF8",
    bgTint: "rgba(56, 189, 248, 0.12)",
    borderTint: "rgba(56, 189, 248, 0.35)",
  },
  blog: {
    label: "Blog",
    shortLabel: "Essay",
    accent: "#F59E0B",
    bgTint: "rgba(245, 158, 11, 0.12)",
    borderTint: "rgba(245, 158, 11, 0.35)",
  },
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;
