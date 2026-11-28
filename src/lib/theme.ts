export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "gr-theme";

/** Browser chrome colour per theme; matches `--gr-ink`. */
export const THEME_COLOR: Record<Theme, string> = { light: "#f5f5f7", dark: "#0b0b0c" };
