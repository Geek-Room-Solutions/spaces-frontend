/** The organizer console's own light/dark choice (independent of the public site's theme). */
export const CONSOLE_THEME_COOKIE = "gr-console-theme";
export type ConsoleTheme = "light" | "dark";

export function parseConsoleTheme(value: string | undefined): ConsoleTheme {
  return value === "light" ? "light" : "dark";
}
