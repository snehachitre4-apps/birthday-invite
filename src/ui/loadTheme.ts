import { parseTheme, type Theme } from '../core/theme';

// Themes live in public/themes/<id>/ so new pictures can be dropped in without touching code.
export const THEME_ID = (import.meta.env.VITE_THEME as string | undefined) || 'pup-rescue';
export const themeBase = `${import.meta.env.BASE_URL}themes/${THEME_ID}/`;
export const themeAsset = (path: string) => themeBase + path.replace(/^\/+/, '');

export async function loadTheme(): Promise<Theme> {
  const res = await fetch(themeAsset('theme.json'));
  if (!res.ok) throw new Error(`Theme "${THEME_ID}" not found`);
  const theme = parseTheme(await res.json());
  applyTheme(theme);
  return theme;
}

/** Turns theme colors and fonts into CSS variables, and loads the theme's stylesheet and fonts. */
function applyTheme(t: Theme) {
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(t.colors)) root.setProperty(`--c-${k}`, v);
  root.setProperty('--font-heading', `'${t.fonts.heading}', system-ui, sans-serif`);
  root.setProperty('--font-body', `'${t.fonts.body}', system-ui, sans-serif`);
  root.setProperty('--pattern', `url("${themeAsset(t.images.pattern)}")`);
  addStylesheet(t.fonts.googleFontsUrl);
  addStylesheet(themeAsset('theme.css'));
}

function addStylesheet(href: string) {
  if (!href) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.append(link);
}

/** Escapes text before it goes into innerHTML. */
export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
