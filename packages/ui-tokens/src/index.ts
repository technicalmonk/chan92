export const lightPalette = {
  bg: "#F5F2EA",
  surface: "#FCFBF7",
  surfaceElevated: "#EDE8DC",
  surfaceHover: "#E5DEC9",
  border: "#DDD5C6",
  borderSubtle: "#EAE3D5",
  text: "#181614",
  textMuted: "#4E4840",
  textSubtle: "#746C61",
  accent: "#B83B1D",
  accentStrong: "#181614",
  danger: "#B91C1C",
  success: "#2F6F3E",
} as const;

export const darkPalette = {
  bg: "#141311",
  surface: "#1B1916",
  surfaceElevated: "#25221D",
  surfaceHover: "#2E2A24",
  border: "#2E2A24",
  borderSubtle: "#221F1B",
  text: "#EFECE4",
  textMuted: "#B6AFA3",
  textSubtle: "#8B8478",
  accent: "#E05A3A",
  accentStrong: "#EFECE4",
  danger: "#E5534B",
  success: "#68B26E",
} as const;

/** Default warm-carbon palette for native mobile dark-mode surfaces */
export const palette = darkPalette;

export const formatTheme = {
  reddit: {
    label: "Reddit",
    shortLabel: "r/",
    accent: "#C94A22",
    accentDark: "#F06A42",
    bgTint: "rgba(201, 74, 34, 0.10)",
    borderTint: "rgba(201, 74, 34, 0.28)",
  },
  chan: {
    label: "4chan",
    shortLabel: "/b/",
    accent: "#3D7A37",
    accentDark: "#76B86C",
    bgTint: "rgba(61, 122, 55, 0.10)",
    borderTint: "rgba(61, 122, 55, 0.28)",
  },
  tweet: {
    label: "X Stream",
    shortLabel: "@",
    accent: "#1D6FA5",
    accentDark: "#5CB3E8",
    bgTint: "rgba(29, 111, 165, 0.10)",
    borderTint: "rgba(29, 111, 165, 0.28)",
  },
  blog: {
    label: "Blog",
    shortLabel: "Essay",
    accent: "#9A6312",
    accentDark: "#E3A94B",
    bgTint: "rgba(154, 99, 18, 0.10)",
    borderTint: "rgba(154, 99, 18, 0.28)",
  },
} as const;

export const radii = {
  sm: 6,
  md: 8,
  lg: 10,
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
