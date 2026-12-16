// Animated flat illustration for each outcome on /outcomes: a person doing
// the thing (meditating, sleeping, lifting, floating…). Pure SVG + CSS
// keyframes (.om-* in globals.css), so it renders on the server and holds
// still for people who prefer reduced motion. Clothes use the tile colour
// (currentColor); transform-origin values are viewBox px.

const SKIN = '#d9a07b';
const HAIR = '#2b211d';
const DARK = '#33404a';
const WHITE = '#ffffff';
const LINE = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
const limb = (color, w) => ({ fill: 'none', stroke: color, strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round' });
const o = (x, y, delay) => ({ transformOrigin: `${x}px ${y}px`, ...(delay != null ? { animationDelay: `${delay}s` } : {}) });

// A head with hair and a calm face. hair: short | bun | long | towel
function Head({ x, y, r = 10, hair = 'short', eyes = 'closed' }) {
  const cap = `M${x - r} ${y - 1}C${x - r} ${y - r * 1.32} ${x + r} ${y - r * 1.32} ${x + r} ${y - 1}C${x + r * 0.5} ${y - r * 0.62} ${x - r * 0.4} ${y - r * 0.5} ${x - r} ${y - 1}Z`;
  const e = r * 0.42;
  return (
    <g>
      {hair === 'long' && <path d={`M${x - r - 2} ${y}C${x - r - 2} ${y - r * 1.6} ${x + r + 2} ${y - r * 1.6} ${x + r + 2} ${y}V${y + r * 1.7}H${x - r - 2}Z`} fill={HAIR} />}
      <circle cx={x} cy={y} r={r} fill={SKIN} />
      {(hair === 'short' || hair === 'bun' || hair === 'long') && <path d={cap} fill={HAIR} />}
      {hair === 'bun' && <circle cx={x} cy={y - r - 2.5} r={r * 0.48} fill={HAIR} />}
      {hair === 'towel' && <path d={`M${x - r - 2} ${y - 2}C${x - r - 4} ${y - r * 1.9} ${x + r + 4} ${y - r * 1.9} ${x + r + 2} ${y - 2}C${x + r * 0.4} ${y - r * 0.7} ${x - r * 0.4} ${y - r * 0.7} ${x - r - 2} ${y - 2}Z`} fill={WHITE} stroke="currentColor" strokeWidth="1.4" />}
      {eyes === 'closed' ? (
        <path d={`M${x - e - 2.4} ${y + 1.5}q2.4 2 4.8 0M${x + e - 2.4} ${y + 1.5}q2.4 2 4.8 0`} {...limb(HAIR, 1.3)} />
      ) : (
        <>
          <circle cx={x - e} cy={y + 1.5} r="1.3" fill={HAIR} />
          <circle cx={x + e} cy={y + 1.5} r="1.3" fill={HAIR} />
        </>
      )}
      <path d={`M${x - 2.5} ${y + r * 0.5}q2.5 2 5 0`} {...limb(HAIR, 1.2)} />
    </g>
  );
}

const SCENES = {
  // Meditating, breathing slowly, calm rings
  'stress-relief': (
    <>
      {[0, 2].map((d) => <circle key={d} cx="80" cy="80" r="30" {...LINE} strokeWidth="1.5" className="om-ripple" style={o(80, 80, d)} />)}
      <path d="M42 122c6-16 28-16 38-10 10-6 32-6 38 10-12 8-64 8-76 0z" fill={DARK} />
      <g className="om-inhale" style={o(80, 118)}>
        <path d="M63 116c-2-22 2-40 17-42 15 2 19 20 17 42z" fill="currentColor" />
        <rect x="76" y="64" width="8" height="12" rx="3" fill={SKIN} />
        <Head x={80} y={56} r={12} hair="bun" />
        <path d="M67 82c-7 10-10 22-8 32M93 82c7 10 10 22 8 32" {...limb(SKIN, 6)} />
        <circle cx="59" cy="116" r="4" fill={SKIN} />
        <circle cx="101" cy="116" r="4" fill={SKIN} />
      </g>
    </>
  ),
  // Asleep in bed, blanket breathing, z's drifting up
  'sleep-mental-clarity': (
    <>
      <path d="M126 24a12 12 0 1 0 10 18 10 10 0 0 1-10-18z" fill="currentColor" className="om-twinkle" />
      <rect x="14" y="82" width="9" height="50" rx="4" fill="currentColor" />
      <rect x="20" y="106" width="126" height="14" rx="5" fill={WHITE} stroke="currentColor" strokeWidth="1.5" />
      <rect x="138" y="118" width="6" height="14" rx="2" fill="currentColor" />
      <ellipse cx="40" cy="102" rx="16" ry="6.5" fill={WHITE} stroke="currentColor" strokeWidth="1.5" />
      <Head x={42} y={92} r={10} hair="short" />
      <g className="om-blanket" style={o(96, 110)}>
        <path d="M48 110c0-16 20-20 42-18 24 2 42 6 52 14v4z" fill="currentColor" />
        <path d="M54 102c8-5 18-6 26-6" {...limb(WHITE, 2)} opacity="0.5" />
      </g>
      {[0, 1, 2].map((i) => (
        <text key={i} x={60 + i * 9} y={74 - i * 8} fontSize={11 + i * 3} fontWeight="700" fontFamily="Georgia, serif" fill="currentColor" className="om-z" style={{ animationDelay: `${i * 0.9}s` }}>z</text>
      ))}
    </>
  ),
  // Overhead press
  'muscle-recovery': (
    <>
      <ellipse cx="80" cy="136" rx="30" ry="3" fill="currentColor" opacity="0.15" />
      <path d="M73 108l-2 24M87 108l2 24" {...limb(SKIN, 6.5)} />
      <path d="M64 134h10M86 134h10" {...limb(DARK, 5)} />
      <path d="M67 94h26l2 15H83l-3-7-3 7H65z" fill={DARK} />
      <path d="M68 96c-2-18 2-32 12-34 10 2 14 16 12 34z" fill="currentColor" />
      <rect x="76" y="54" width="8" height="10" rx="3" fill={SKIN} />
      <Head x={80} y={48} r={9} hair="short" eyes="open" />
      <path d="M70 66l-12-6M90 66l12-6" {...limb(SKIN, 6)} />
      <path d="M58 60V30M102 60V30" {...limb(SKIN, 6)} className="om-forearm" style={o(80, 60)} />
      <g className="om-bar">
        <rect x="40" y="25" width="80" height="4" rx="2" fill={DARK} />
        <rect x="32" y="15" width="9" height="24" rx="2.5" fill="currentColor" />
        <rect x="119" y="15" width="9" height="24" rx="2.5" fill="currentColor" />
        <circle cx="58" cy="27" r="3.6" fill={SKIN} />
        <circle cx="102" cy="27" r="3.6" fill={SKIN} />
      </g>
    </>
  ),
  // Seated in the sauna, heat rising
  'pain-relief': (
    <>
      <circle cx="70" cy="76" r="44" fill="currentColor" fillOpacity="0.08" className="om-glow" style={o(70, 76)} />
      <rect x="36" y="100" width="84" height="7" rx="3" fill="currentColor" fillOpacity="0.5" />
      <rect x="42" y="106" width="6" height="28" rx="2" fill="currentColor" fillOpacity="0.5" />
      <rect x="108" y="106" width="6" height="28" rx="2" fill="currentColor" fillOpacity="0.5" />
      <path d="M68 96h28M97 97l2 30" {...limb(SKIN, 8)} />
      <ellipse cx="103" cy="129" rx="7" ry="3" fill={SKIN} />
      <g className="om-relax" style={o(66, 96)}>
        <path d="M54 60c-3 14-1 28 4 40h18c0-14-2-28-8-40z" fill={SKIN} />
        <path d="M55 78c-1 8 0 15 3 22h18c0-8-1-15-2-22z" fill={WHITE} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <Head x={62} y={46} r={10} hair="short" />
        <path d="M61 64c3 10 10 20 26 26" {...limb(SKIN, 5.5)} />
      </g>
      {[120, 132, 144].map((x, i) => (
        <path key={x} d={`M${x} 92c-5-5 5-10 0-15s5-10 0-15`} {...LINE} className="om-rise" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
    </>
  ),
  // Two people holding hands, heart rising
  'couple-activities': (
    <>
      <g className="om-lean-l" style={o(56, 132)}>
        <path d="M51 104v26M61 104v26" {...limb(SKIN, 5)} />
        <path d="M46 134h7M59 134h7" {...limb(DARK, 4)} />
        <path d="M49 60h14l8 46H41z" fill="currentColor" />
        <path d="M49 64l-7 24M63 64l15 22" {...limb(SKIN, 5)} />
        <rect x="53" y="52" width="6" height="9" rx="2" fill={SKIN} />
        <Head x={56} y={46} r={9} hair="long" />
      </g>
      <g className="om-lean-r" style={o(104, 132)}>
        <path d="M99 94v36M109 94v36" {...limb(DARK, 8)} />
        <path d="M94 134h8M106 134h8" {...limb(DARK, 4)} />
        <path d="M93 62c0-4 22-4 22 0l2 34H91z" fill="currentColor" fillOpacity="0.55" />
        <path d="M95 64l-13 22M113 64l6 24" {...limb(SKIN, 5)} />
        <rect x="101" y="50" width="6" height="10" rx="2" fill={SKIN} />
        <Head x={104} y={44} r={9.5} hair="short" />
      </g>
      <circle cx="80" cy="86" r="3.5" fill={SKIN} />
      <path d="M80 40c-7-5-11-9-11-13a5.5 5.5 0 0 1 11-2 5.5 5.5 0 0 1 11 2c0 4-4 8-11 13z" fill="currentColor" className="om-heart" style={o(80, 32)} />
    </>
  ),
  // Tree pose, gently swaying
  longevity: (
    <>
      <circle cx="80" cy="78" r="56" fill="currentColor" fillOpacity="0.07" />
      <ellipse cx="80" cy="136" rx="26" ry="3" fill="currentColor" opacity="0.18" />
      <g className="om-sway" style={o(80, 134)}>
        <path d="M78 92v40" {...limb(DARK, 7)} />
        <path d="M84 92l16 12-14 11" {...limb(DARK, 7)} />
        <path d="M72 58c-2 12 0 26 2 36h12c2-10 4-24 2-36-4-3-12-3-16 0z" fill="currentColor" />
        <path d="M73 60c-12-8-6-28 7-38M87 60c12-8 6-28-7-38" {...limb(SKIN, 5)} />
        <rect x="77" y="50" width="6" height="9" rx="2" fill={SKIN} />
        <Head x={80} y={44} r={9} hair="bun" />
      </g>
    </>
  ),
  // Breathing in, lungs filling
  'respiratory-wellness': (
    <>
      {[54, 66].map((y, i) => (
        <path key={y} d={`M6 ${y}c8-6 16-6 24 0s16 6 24 0`} {...LINE} strokeWidth="2.2" pathLength="100" className="om-flow" style={{ animationDelay: `${i * -0.8}s`, opacity: 0.75 }} />
      ))}
      <path d="M38 140c2-34 18-52 46-54 28 2 44 20 46 54z" fill="currentColor" />
      <rect x="78" y="70" width="12" height="18" rx="4" fill={SKIN} />
      <Head x={84} y={60} r={15} hair="short" />
      <g className="om-lungs" style={o(84, 112)}>
        <path d="M84 90v10" {...limb(WHITE, 2.5)} />
        <path d="M80 100c-11-2-19 14-17 30 9 2 17-4 17-15zM88 100c11-2 19 14 17 30-9 2-17-4-17-15z" fill={WHITE} fillOpacity="0.85" />
      </g>
    </>
  ),
  // Face resting under red light
  'skin-rejuvenation': (
    <>
      <rect x="122" y="18" width="22" height="120" rx="6" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.5" />
      {[30, 46, 62, 78, 94, 110, 126].map((y, i) => (
        <circle key={y} cx="133" cy={y} r="3.4" fill="currentColor" className="om-twinkle" style={{ animationDelay: `${i * 0.22}s` }} />
      ))}
      {[52, 70, 88].map((y, i) => (
        <path key={y} d={`M116 ${y}H92`} {...LINE} strokeDasharray="4 6" className="om-beam" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      <ellipse cx="62" cy="72" rx="40" ry="42" fill="currentColor" fillOpacity="0.1" className="om-glow" style={o(62, 72)} />
      <path d="M36 74c-2-36 54-36 52 0v28c-8-4-44-4-52 0z" fill={HAIR} />
      <path d="M26 142c2-22 16-32 36-32s34 10 36 32z" fill="currentColor" />
      <rect x="55" y="92" width="14" height="20" rx="5" fill={SKIN} />
      <ellipse cx="62" cy="70" rx="20" ry="24" fill={SKIN} />
      <path d="M42 66c2-18 38-20 40-2-10-8-30-8-40 2z" fill={HAIR} />
      <path d="M50 72q4 3 8 0M66 72q4 3 8 0M58 84q4 3 8 0" {...limb(HAIR, 1.4)} />
      <circle cx="49" cy="80" r="3.5" fill="#e77b7b" opacity="0.35" />
      <circle cx="75" cy="80" r="3.5" fill="#e77b7b" opacity="0.35" />
    </>
  ),
  // Sweating it out in a towel
  'detox-circulation': (
    <>
      {[28, 132].map((x, i) => (
        <path key={x} d={`M${x} 104c-5-5 5-10 0-15s5-10 0-15`} {...LINE} className="om-rise" style={{ animationDelay: `${i * 0.9}s` }} />
      ))}
      <path d="M36 140c2-30 20-46 44-48 24 2 42 18 44 48z" fill="currentColor" />
      <rect x="74" y="76" width="12" height="18" rx="4" fill={SKIN} />
      <path d="M60 94c8 12 32 12 40 0l3 6c-10 14-36 14-46 0z" fill={WHITE} />
      <path d="M68 104v26M92 104v26" {...limb(WHITE, 7)} />
      <Head x={80} y={66} r={16} hair="towel" />
      {[[66, 68, 0], [95, 64, 0.8], [91, 78, 1.6]].map(([x, y, d]) => (
        <path key={x} d={`M${x} ${y}c-2.2 3.2-3.4 5.4-3.4 7a3.4 3.4 0 0 0 6.8 0c0-1.6-1.2-3.8-3.4-7z`} fill="#5aa9d6" className="om-sweat" style={{ animationDelay: `${d}s` }} />
      ))}
    </>
  ),
  // Floating on water
  'unique-experience': (
    <>
      {[[122, 38, 9, 0], [102, 24, 5, 1], [142, 56, 5, 1.8]].map(([x, y, r, d]) => (
        <path key={x} d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`} fill="currentColor" className="om-sparkle" style={o(x, y, d)} />
      ))}
      <g className="om-bob">
        <path d="M96 88h34" {...limb(SKIN, 6.5)} />
        <ellipse cx="133" cy="85" rx="3" ry="5" fill={SKIN} />
        <path d="M42 82c18-3 38-3 56 0v12c-18 3-38 3-56 0z" fill="currentColor" />
        <path d="M54 84c4-8 12-12 22-10" {...limb(SKIN, 5)} />
        <Head x={34} y={86} r={9.5} hair="short" />
      </g>
      <path d="M14 94c11-6 22-6 33 0s22 6 33 0 22-6 33 0 22 6 33 0c-6 36-126 36-132 0z" fill="currentColor" fillOpacity="0.2" />
      <path d="M14 94c11-6 22-6 33 0s22 6 33 0 22-6 33 0 22 6 33 0" {...LINE} pathLength="100" className="om-flow" />
      <path d="M36 110c9-5 18-5 27 0s18 5 27 0 18-5 27 0" {...LINE} strokeWidth="1.6" opacity="0.35" />
    </>
  ),
  // A team, chatting
  'corporate-wellness': (
    <>
      <g>
        <rect x="92" y="14" width="44" height="26" rx="13" fill={WHITE} stroke="currentColor" strokeWidth="1.6" />
        <path d="M102 39l-4 9 11-9" fill={WHITE} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        {[105, 114, 123].map((x, i) => <circle key={x} cx={x} cy="27" r="2.8" fill="currentColor" className="om-twinkle" style={{ animationDelay: `${i * 0.3}s` }} />)}
      </g>
      <g className="om-nod">
        <path d="M18 140c2-24 10-36 22-38 12 2 20 14 22 38z" fill="currentColor" fillOpacity="0.5" />
        <rect x="37" y="90" width="6" height="12" rx="2" fill={SKIN} />
        <Head x={40} y={84} r={10} hair="long" eyes="open" />
      </g>
      <g className="om-nod" style={{ animationDelay: '0.6s' }}>
        <path d="M98 140c2-24 10-36 22-38 12 2 20 14 22 38z" fill="currentColor" fillOpacity="0.7" />
        <rect x="117" y="90" width="6" height="12" rx="2" fill={SKIN} />
        <Head x={120} y={84} r={10} hair="short" eyes="open" />
      </g>
      <g className="om-nod" style={{ animationDelay: '0.3s' }}>
        <path d="M54 140c2-30 12-44 26-46 14 2 24 16 26 46z" fill="currentColor" />
        <path d="M73 94l7 11 7-11z" fill={WHITE} />
        <rect x="76" y="80" width="8" height="14" rx="3" fill={SKIN} />
        <Head x={80} y={72} r={11} hair="bun" eyes="open" />
      </g>
    </>
  ),
  // Texting the team, replies popping up
  'not-sure': (
    <>
      <g className="om-pop" style={o(126, 36, 0)}>
        <rect x="104" y="24" width="44" height="22" rx="11" fill="currentColor" fillOpacity="0.15" />
        <path d="M114 35h24" {...limb('currentColor', 3)} opacity="0.6" />
      </g>
      <g className="om-pop" style={o(32, 50, 1)}>
        <rect x="10" y="40" width="44" height="22" rx="11" fill={WHITE} stroke="currentColor" strokeWidth="1.5" />
        {[22, 32, 42].map((x) => <circle key={x} cx={x} cy="51" r="2.6" fill="currentColor" />)}
      </g>
      <g className="om-pop" style={o(130, 70, 2)}>
        <rect x="112" y="60" width="38" height="20" rx="10" fill="currentColor" />
        <path d="M122 70l4 4 8-8" {...limb(WHITE, 2.4)} />
      </g>
      <path d="M38 140c2-28 18-44 42-46 24 2 40 18 42 46z" fill={DARK} />
      <rect x="74" y="74" width="12" height="20" rx="4" fill={SKIN} />
      <Head x={80} y={64} r={15} hair="long" eyes="open" />
      <rect x="88" y="98" width="22" height="36" rx="4" fill={DARK} stroke={WHITE} strokeWidth="1.5" />
      <rect x="91.5" y="102" width="15" height="26" rx="2" fill={WHITE} />
      <path d="M95 108h8M95 114h6M95 120h8" {...limb('currentColor', 2)} />
      <circle cx="91" cy="126" r="6" fill={SKIN} />
    </>
  ),
};

export default function OutcomeMotif({ slug, className = '' }) {
  const scene = SCENES[slug];
  if (!scene) return null;
  return (
    <svg viewBox="0 0 160 160" aria-hidden="true" className={`om ${className}`}>
      {scene}
    </svg>
  );
}
