// Escudos originales generados (no reproducen los oficiales) y vista previa de equipación.
import type { ReactNode } from 'react';
import type { CrestDef, Kit } from '../../../shared/teams';

const SHAPES: Record<CrestDef['shape'], string> = {
  shield: 'M10 6 H90 V48 C90 74 70 88 50 96 C30 88 10 74 10 48 Z',
  classic: 'M50 4 L92 16 V50 C92 74 72 90 50 98 C28 90 8 74 8 50 V16 Z',
  round: 'M50 4 A46 46 0 1 1 49.9 4 Z',
  diamond: 'M50 2 L96 50 L50 98 L4 50 Z',
  badge: 'M20 4 H80 L94 22 V62 L50 98 L6 62 V22 Z',
};

export function Crest({ crest, size = 48, title }: { crest: CrestDef; size?: number; title?: string }) {
  const id = `g${crest.initials}${crest.c1.slice(1)}`;
  const fs = crest.initials.length > 3 ? 20 : crest.initials.length === 3 ? 25 : 32;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={title ?? crest.initials}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={crest.c1} />
          <stop offset="1" stopColor={crest.c2} />
        </linearGradient>
      </defs>
      <path d={SHAPES[crest.shape]} fill={`url(#${id})`} stroke={crest.c3} strokeWidth="5" />
      <path d={SHAPES[crest.shape]} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.5" transform="translate(50 50) scale(0.82) translate(-50 -50)" />
      <rect x="18" y="40" width="64" height="22" rx="3" fill="rgba(0,0,0,0.28)" />
      <text x="50" y="58" textAnchor="middle" fontFamily="Oswald, Impact, sans-serif" fontWeight="800" fontSize={fs} fill="#fff">
        {crest.initials}
      </text>
      {Array.from({ length: crest.stars }).map((_, i) => (
        <text key={i} x={50 + (i - (crest.stars - 1) / 2) * 11} y="30" textAnchor="middle" fontSize="11" fill={crest.c3}>
          ★
        </text>
      ))}
    </svg>
  );
}

export function KitPreview({ kit, size = 120 }: { kit: Kit; size?: number }) {
  const id = `k${kit.shirt.slice(1)}${kit.shirt2.slice(1)}${kit.pattern}`;
  let pattern: ReactNode = null;
  switch (kit.pattern) {
    case 'stripes':
      pattern = (
        <>
          {[24, 40, 56, 72].map((x) => (
            <rect key={x} x={x} y="10" width="8" height="90" fill={kit.shirt2} />
          ))}
        </>
      );
      break;
    case 'hoops':
      pattern = (
        <>
          {[30, 50, 70].map((y) => (
            <rect key={y} x="0" y={y} width="100" height="9" fill={kit.shirt2} />
          ))}
        </>
      );
      break;
    case 'center':
      pattern = <rect x="42" y="10" width="16" height="90" fill={kit.shirt2} />;
      break;
    case 'halves':
      pattern = <rect x="50" y="0" width="50" height="100" fill={kit.shirt2} />;
      break;
    case 'sash':
      pattern = <path d="M20 10 L34 10 L84 100 L70 100 Z" fill={kit.shirt2} />;
      break;
    case 'sleeves':
      pattern = (
        <>
          <path d="M2 30 L20 12 L28 22 L14 42 Z" fill={kit.shirt2} />
          <path d="M98 30 L80 12 L72 22 L86 42 Z" fill={kit.shirt2} />
        </>
      );
      break;
  }
  return (
    <svg width={size} height={size * 1.35} viewBox="0 0 100 135" aria-label="Equipación">
      <defs>
        <clipPath id={id}>
          <path d="M28 8 L40 4 Q50 12 60 4 L72 8 L98 30 L86 44 L76 36 L76 92 L24 92 L24 36 L14 44 L2 30 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect x="0" y="0" width="100" height="100" fill={kit.shirt} />
        {pattern}
      </g>
      <path d="M28 8 L40 4 Q50 12 60 4 L72 8 L98 30 L86 44 L76 36 L76 92 L24 92 L24 36 L14 44 L2 30 Z" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.5" />
      <path d="M26 94 H74 L78 116 H54 L50 106 L46 116 H22 Z" fill={kit.shorts} stroke="rgba(0,0,0,0.3)" strokeWidth="1" />
      <rect x="28" y="118" width="14" height="16" rx="2" fill={kit.socks} />
      <rect x="58" y="118" width="14" height="16" rx="2" fill={kit.socks} />
      <text x="50" y="62" textAnchor="middle" fontFamily="Oswald, Impact, sans-serif" fontWeight="800" fontSize="26" fill={kit.number}>
        10
      </text>
    </svg>
  );
}
