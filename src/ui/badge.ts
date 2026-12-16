import type { Theme } from '../core/theme';
import { esc, themeAsset } from './loadTheme';

// Original "rescue team medal": a star-edged round medal with a paw print, the child's age and a name ribbon.
// Drawn from theme values, so the name, age and colors change with the theme.
export const BUILTIN_BADGE = 'builtin:rescue-medal';

export function rescueMedal(t: Theme): string {
  const c = t.colors;
  const name = esc(t.event.childName.toUpperCase());
  const age = esc(String(t.event.age));
  const picture = t.images.medalCenter;
  // With the host's own picture in the middle, the age moves onto the ribbon.
  const label = picture ? `${name} · ${age}` : name;
  const nameSize = label.length > 9 ? 18 : 22;
  const center = picture
    ? `<defs><clipPath id="medal-clip"><circle cx="120" cy="104" r="57"/></clipPath></defs>
  <image href="${esc(themeAsset(picture))}" x="62" y="46" width="116" height="116" clip-path="url(#medal-clip)" preserveAspectRatio="xMidYMid slice"/>`
    : `<circle cx="120" cy="104" r="48" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/>
  <g fill="#fff" stroke="${c.text}" stroke-width="2.5" transform="translate(120 66)">
    <ellipse cx="0" cy="5" rx="9" ry="7.5"/>
    <ellipse cx="-11" cy="-5" rx="3.8" ry="4.8"/>
    <ellipse cx="-4" cy="-11" rx="3.8" ry="4.8"/>
    <ellipse cx="4" cy="-11" rx="3.8" ry="4.8"/>
    <ellipse cx="11" cy="-5" rx="3.8" ry="4.8"/>
  </g>
  <text x="120" y="138" text-anchor="middle" font-family="'Baloo 2', 'Arial Black', sans-serif" font-weight="800"
    font-size="78" fill="#fff" stroke="${c.text}" stroke-width="4" paint-order="stroke">${age}</text>`;
  return `
<svg class="hero-badge" viewBox="0 0 240 250" role="img" aria-label="${name} birthday medal, age ${age}">
  <g stroke="${c.text}" stroke-width="4" stroke-linejoin="round">
    <path d="M78 160 60 232 92 216 108 244 118 172z" fill="${c.primary}"/>
    <path d="M162 160 180 232 148 216 132 244 122 172z" fill="${c.primary}"/>
    <polygon fill="${c.accent}" points="120,8 138,32 167,22 172,52 202,58 190,86 214,106 190,124 200,153 170,156 164,186 136,174 120,198 104,174 76,186 70,156 40,153 50,124 26,106 50,86 38,58 68,52 73,22 102,32"/>
    <circle cx="120" cy="104" r="60" fill="${c.secondary}"/>
  </g>
${center}
  <g stroke="${c.text}" stroke-width="4" stroke-linejoin="round">
    <path d="M14 178h212l-14 18 14 18H14l14-18z" fill="${c.primary}"/>
  </g>
  <text x="120" y="${nameSize > 18 ? 204 : 202}" text-anchor="middle" font-family="'Baloo 2', 'Arial Black', sans-serif"
    font-weight="800" font-size="${nameSize}" letter-spacing="2" fill="#fff">${label}</text>
</svg>`;
}
