/**
 * Hand-drawn card illustrations (inline SVG, animated with CSS in FloatingWorlds.css).
 * Same look as the guide character: flat colour with one shadow tone, ink outlines in the guide's
 * ink (#1e2433 on light shapes, near-black on dark ones), no gradients, glows or blur.
 * Both scenes are drawn on a 240×140 canvas and framed close (view box) so the subject fills the
 * right of the card and the caption can sit bottom-left. Original artwork (no third-party assets).
 */

const INK = '#1e2433';

const STARS: ReadonlyArray<[number, number, number, number]> = [
  // x, y, radius, delay (s)
  [64, 22, 1.1, 0],
  [96, 14, 1.3, 0.6],
  [112, 44, 0.8, 1.2],
  [128, 74, 0.7, 2.1],
  [86, 88, 1, 1.9],
  [140, 22, 0.9, 0.9],
  [214, 18, 1.2, 1.6],
  [226, 90, 0.9, 0.3],
  [136, 94, 0.8, 2.6],
  [200, 96, 1.1, 2.3],
];

export function SolarArt() {
  return (
    <svg className="fw-art fw-art--solar" viewBox="48 8 184 92" preserveAspectRatio="xMaxYMid slice" aria-hidden>
      <defs>
        <clipPath id="fw-planet-clip">
          <circle cx="176" cy="66" r="30" />
        </clipPath>
        {/* Front half of the ring: the part below the ring's own axis. */}
        <clipPath id="fw-ring-front">
          <rect x="-80" y="0" width="160" height="40" />
        </clipPath>
      </defs>

      <rect width="240" height="140" fill="#13204a" />
      {/* A band of sky a shade lighter, drawn as one flat shape. */}
      <path d="M0 96c40-26 90-30 130-52s70-36 110-40v34c-40 6-70 20-108 40S50 110 0 130z" fill="#18295c" />

      <g className="fw-stars">
        {STARS.map(([x, y, r, d]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#e0f2fe" style={{ animationDelay: `${d}s` }} />
        ))}
        <path className="fw-sparkle" d="M98 56l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#bae6fd" />
        <path
          className="fw-sparkle fw-sparkle--late"
          d="M208 46l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z"
          fill="#fef9c3"
        />
      </g>
      <line
        className="fw-comet"
        x1="30"
        y1="8"
        x2="52"
        y2="16"
        stroke="#e0f2fe"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      <g className="fw-planet-group">
        {/* Back of the rings */}
        <g transform="translate(176 66) rotate(-16)">
          <ellipse className="fw-ring fw-ring--outer" rx="56" ry="13" fill="none" stroke="#fde68a" strokeWidth="2.4" />
          <ellipse className="fw-ring fw-ring--inner" rx="44" ry="9.5" fill="none" stroke="#7dd3fc" strokeWidth="1.6" />
        </g>
        {/* Planet: shadow tone, then the lit side on top, both flat. */}
        <circle cx="176" cy="66" r="30" fill="#2563eb" />
        <g clipPath="url(#fw-planet-clip)">
          <circle cx="170" cy="60" r="29" fill="#38bdf8" />
          <g className="fw-bands">
            {[0, 120].map((dx) => (
              <g key={dx} transform={`translate(${dx} 0)`}>
                <path
                  d="M120 52c14-5 28 5 42 0s28 5 42 0 28 5 42 0v5c-14 5-28-5-42 0s-28-5-42 0-28-5-42 0z"
                  fill="#bae6fd"
                />
                <path
                  d="M120 70c14 4 28-4 42 0s28-4 42 0 28 4 42 0v6c-14 4-28-4-42 0s-28 4-42 0-28-4-42 0z"
                  fill="#1d4ed8"
                />
                <ellipse cx="150" cy="80" rx="7" ry="3" fill="#bfdbfe" />
              </g>
            ))}
          </g>
          {/* Terminator: the night side as one flat crescent. */}
          <path d="M206 36a30 30 0 0 1-36 58 34 34 0 0 0 36-58z" fill="#1e3a8a" />
        </g>
        <path d="M160 52c3-6 9-10 15-11" fill="none" stroke="#f0f9ff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="176" cy="66" r="30" fill="none" stroke={INK} strokeWidth="1.8" />
        {/* Front of the rings */}
        <g transform="translate(176 66) rotate(-16)" clipPath="url(#fw-ring-front)">
          <ellipse rx="56" ry="13" fill="none" stroke={INK} strokeWidth="4.2" />
          <ellipse className="fw-ring fw-ring--outer" rx="56" ry="13" fill="none" stroke="#fde68a" strokeWidth="2.4" />
          <ellipse className="fw-ring fw-ring--inner" rx="44" ry="9.5" fill="none" stroke="#7dd3fc" strokeWidth="1.6" />
        </g>
      </g>
    </svg>
  );
}

const EMBERS: ReadonlyArray<[number, number, number]> = [
  // x, delay (s), radius
  [150, 0, 1.4],
  [166, 1.1, 1],
  [186, 0.5, 1.3],
  [204, 1.7, 1],
  [214, 0.8, 1.2],
  [158, 2.2, 0.9],
];

/** Outline for the light shapes in the dark scene. */
const NIGHT_INK = '#0b0716';

export function WarriorArt() {
  return (
    <svg className="fw-art fw-art--anime" viewBox="75 18 150 75" preserveAspectRatio="xMaxYMid slice" aria-hidden>
      <rect width="240" height="140" fill="#1c0f3a" />
      {/* Moon: a flat crescent */}
      <path
        d="M206 17a13 13 0 1 0 12 19 11 11 0 1 1-12-19z"
        fill="#ede9fe"
        stroke={NIGHT_INK}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Distant rooftops */}
      <path d="M0 116l14-8 14 8v24H0zM30 120h22l-11-9zM96 118l10-7 10 7v22H96zM118 122h18l-9-7z" fill="#120a28" />

      {/* Aura: three flat flames behind the figure, flickering from the ground up. */}
      <g transform="translate(180 138) scale(1.2 1.45) translate(-180 -138)">
        <g className="fw-aura" stroke={NIGHT_INK} strokeWidth="0.9" strokeLinejoin="round">
          <path
            className="fw-flame fw-flame--1"
            d="M150 138c-12-22-4-44 10-58 2 14 8 18 12 10 4-14 2-28 6-38 10 16 16 30 12 44 6-4 8-12 8-18 12 18 14 40 2 60z"
            fill="#6d28d9"
          />
          <path
            className="fw-flame fw-flame--2"
            d="M158 138c-6-16 0-32 8-40 2 10 6 12 9 6 2-10 2-18 4-26 8 12 10 22 8 32 4-2 6-8 6-12 8 12 8 28 0 40z"
            fill="#a855f7"
          />
          <path
            className="fw-flame fw-flame--3"
            d="M166 138c-3-10 1-20 6-26 1 6 4 8 6 4 1-6 2-10 3-16 5 8 6 16 4 22 3-2 4-4 4-7 5 8 4 16-1 23z"
            fill="#e9d5ff"
          />
        </g>
      </g>

      {/* The warrior: hooded, scarf in the wind, short blade raised behind the shoulder. */}
      <g className="fw-warrior">
        <g className="fw-scarf">
          <path d="M168 58c-14 2-26-2-38 4 8 2 14 6 24 4-6 4-14 6-20 12 12-2 22-4 32-12z" fill="#3b1d70" />
          <path d="M168 58c-14 2-26-2-38 4 8 2 14 6 24 4" fill="none" stroke="#a78bfa" strokeWidth="0.8" />
        </g>
        {/* Cloak + body */}
        <path d="M172 56c-8 6-14 20-16 36-2 14-6 30-12 46h66c-4-18-6-34-10-48-3-14-8-26-14-34z" fill="#130a29" />
        {/* Blade (behind the arm) */}
        <g className="fw-blade">
          <path d="M197 79l27-44 2.4 1.4-26.2 44.6z" fill="#c4b5fd" stroke={NIGHT_INK} strokeWidth="0.6" />
          <path className="fw-glint" d="M200 75l22-37" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" opacity="0" />
          <rect x="193" y="78" width="10" height="3" rx="1" fill="#4c1d95" transform="rotate(-59 198 79.5)" />
          <path d="M195 82l3-5 3 2-3 5z" fill="#2e1065" />
        </g>
        {/* Arm, hand up at the hilt */}
        <path d="M184 64c7 2 12 8 14 15l-4 3c-3-5-7-9-12-12z" fill="#1a0f35" />
        {/* Hood */}
        <path d="M180 26c-10 4-16 14-16 24 0 8 4 12 8 12h20c4-2 6-6 6-12 0-10-6-20-18-24z" fill="#0f0820" />
        <path d="M180 26c-10 4-16 14-16 24" fill="none" stroke="#8b5cf6" strokeWidth="1" />
        <path d="M180 26c8 3 16 12 18 24" fill="none" stroke="#a78bfa" strokeWidth="0.8" />
        {/* Face shadow + eyes */}
        <path d="M172 44c2-4 6-6 10-6s8 2 10 6c0 6-4 10-10 10s-10-4-10-10z" fill="#05030b" />
        <g className="fw-eyes">
          <path d="M175 46l5 1.4-5 0.6z" fill="#f5f3ff" />
          <path d="M189 46l-5 1.4 5 0.6z" fill="#f5f3ff" />
        </g>
        {/* Rim light along the cloak */}
        <path d="M188 64c6 8 11 20 14 34 3 14 5 28 8 40" fill="none" stroke="#7c3aed" strokeWidth="1.2" />
      </g>

      <g className="fw-embers">
        {EMBERS.map(([x, d, r]) => (
          <circle key={x} cx={x} cy="94" r={r} fill="#d8b4fe" style={{ animationDelay: `${d}s` }} />
        ))}
      </g>
      {/* Ground */}
      <path d="M110 140c20-8 50-11 70-11s50 3 70 11z" fill="#120a28" />
    </svg>
  );
}
