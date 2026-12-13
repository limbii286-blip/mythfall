import { MythologyTraitId } from '../data/types';

function encodeSvg(svg: string): string {
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}")`;
}

export const BANNER_ART_URL = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675">
  <defs>
    <radialGradient id="nebula" cx="50%" cy="42%" r="60%">
      <stop offset="0%" stop-color="#312e81" stop-opacity="0.9"/>
      <stop offset="55%" stop-color="#111633" stop-opacity="0.96"/>
      <stop offset="100%" stop-color="#070914" stop-opacity="1"/>
    </radialGradient>
    <radialGradient id="sun" cx="50%" cy="34%" r="22%">
      <stop offset="0%" stop-color="#fde047" stop-opacity="0.55"/>
      <stop offset="55%" stop-color="#f59e0b" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#nebula)"/>
  <circle cx="600" cy="230" r="240" fill="url(#sun)"/>
  <g stroke="#fbbf24" stroke-opacity="0.22" fill="none" stroke-width="1.5">
    <circle cx="600" cy="240" r="140"/>
    <circle cx="600" cy="240" r="210" stroke-dasharray="6 8"/>
    <polygon points="600,70 760,240 600,410 440,240"/>
    <line x1="120" y1="540" x2="1080" y2="540" stroke-opacity="0.35"/>
  </g>
  <g fill="#e2e8f0" fill-opacity="0.55">
    <circle cx="180" cy="120" r="2"/><circle cx="310" cy="85" r="1.5"/><circle cx="460" cy="145" r="2"/>
    <circle cx="740" cy="110" r="2"/><circle cx="920" cy="95" r="2.5"/><circle cx="1040" cy="180" r="1.5"/>
    <circle cx="240" cy="310" r="1.5"/><circle cx="960" cy="340" r="2"/><circle cx="830" cy="240" r="1.5"/>
  </g>
  <g fill="#0c1024" stroke="#fbbf24" stroke-opacity="0.35" stroke-width="1.5">
    <rect x="210" y="340" width="38" height="200"/>
    <rect x="952" y="340" width="38" height="200"/>
    <polygon points="229,310 250,340 208,340" fill="#38bdf8" fill-opacity="0.65"/>
    <polygon points="971,310 992,340 950,340" fill="#38bdf8" fill-opacity="0.65"/>
  </g>
</svg>
`);

export const FACTION_CARD_BG: Record<MythologyTraitId, string> = {
  greek: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#172554"/>
          <stop offset="100%" stop-color="#090d1f"/>
        </linearGradient>
      </defs>
      <rect width="240" height="180" fill="url(#g)"/>
      <path d="M150 10 L125 65 L148 65 L118 130" stroke="#60a5fa" stroke-opacity="0.35" stroke-width="3" fill="none"/>
      <g fill="#1e3a8a" fill-opacity="0.35">
        <rect x="18" y="95" width="14" height="85"/><rect x="42" y="105" width="14" height="75"/>
      </g>
      <circle cx="185" cy="40" r="48" fill="#3b82f6" fill-opacity="0.12"/>
    </svg>
  `),
  norse: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">
      <defs>
        <linearGradient id="n" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0c2d48"/>
          <stop offset="100%" stop-color="#080d1a"/>
        </linearGradient>
      </defs>
      <rect width="240" height="180" fill="url(#n)"/>
      <path d="M0 45 Q80 10 150 50 T240 30 L240 85 Q160 60 80 90 T0 70 Z" fill="#38bdf8" fill-opacity="0.16"/>
      <g stroke="#7dd3fc" stroke-opacity="0.28" stroke-width="2" fill="none">
        <path d="M190 95 L190 155 M190 110 L208 126 M190 132 L174 146"/>
      </g>
    </svg>
  `),
  egyptian: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">
      <defs>
        <linearGradient id="e" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2c1808"/>
          <stop offset="100%" stop-color="#0b0914"/>
        </linearGradient>
      </defs>
      <rect width="240" height="180" fill="url(#e)"/>
      <circle cx="180" cy="46" r="30" fill="#f59e0b" fill-opacity="0.25"/>
      <circle cx="180" cy="46" r="22" fill="#0b0914" fill-opacity="0.85"/>
      <polygon points="45,180 85,105 125,180" fill="#92400e" fill-opacity="0.32"/>
      <polygon points="150,180 176,120 202,180" fill="#b45309" fill-opacity="0.22"/>
    </svg>
  `),
  japanese: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">
      <defs>
        <linearGradient id="j" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2e1026"/>
          <stop offset="100%" stop-color="#090b18"/>
        </linearGradient>
      </defs>
      <rect width="240" height="180" fill="url(#j)"/>
      <circle cx="178" cy="52" r="34" fill="#f43f5e" fill-opacity="0.16"/>
      <g fill="#be185d" fill-opacity="0.25">
        <rect x="136" y="75" width="76" height="8" rx="3"/>
        <rect x="148" y="83" width="8" height="75"/>
        <rect x="192" y="83" width="8" height="75"/>
      </g>
      <circle cx="48" cy="48" r="5" fill="#fbbf24" fill-opacity="0.4"/>
      <circle cx="84" cy="30" r="3" fill="#f472b6" fill-opacity="0.45"/>
    </svg>
  `),
};
