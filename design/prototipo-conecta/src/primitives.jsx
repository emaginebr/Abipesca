/* global React */
// ============================================================
// Shared primitives — used across all 14 screens
// Color tokens reference colors_and_type.css (var(--abi-*))
// ============================================================

// ---- iOS-style status bar (light) ----
function MiniStatus({ dark = false, time = '9:41' }) {
  const c = dark ? '#fff' : '#0B1B2A';
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '14px 28px 6px', fontFamily: '-apple-system, "SF Pro", system-ui',
      fontWeight: 600, fontSize: 15, color: c,
    }}>
      <span>{time}</span>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <svg width="17" height="11" viewBox="0 0 17 11">
          <rect x="0" y="6" width="3" height="5" rx="0.7" fill={c}/>
          <rect x="4.5" y="4" width="3" height="7" rx="0.7" fill={c}/>
          <rect x="9" y="2" width="3" height="9" rx="0.7" fill={c}/>
          <rect x="13.5" y="0" width="3" height="11" rx="0.7" fill={c}/>
        </svg>
        <svg width="15" height="11" viewBox="0 0 15 11">
          <path d="M7.5 2.6C9.6 2.6 11.5 3.4 12.9 4.8L13.9 3.9C12.3 2.3 10 1.2 7.5 1.2C5 1.2 2.7 2.3 1.1 3.9L2.1 4.8C3.5 3.4 5.4 2.6 7.5 2.6Z" fill={c}/>
          <path d="M7.5 6C8.8 6 9.9 6.5 10.7 7.3L11.7 6.3C10.6 5.2 9.1 4.5 7.5 4.5C5.9 4.5 4.4 5.2 3.3 6.3L4.3 7.3C5.1 6.5 6.2 6 7.5 6Z" fill={c}/>
          <circle cx="7.5" cy="9.5" r="1.3" fill={c}/>
        </svg>
        <svg width="24" height="11" viewBox="0 0 24 11">
          <rect x="0.5" y="0.5" width="20" height="10" rx="3" stroke={c} strokeOpacity="0.35" fill="none"/>
          <rect x="2" y="2" width="17" height="7" rx="1.5" fill={c}/>
          <path d="M22 3.5V7.5C22.7 7.2 23.3 6.5 23.3 5.5C23.3 4.5 22.7 3.8 22 3.5Z" fill={c} fillOpacity="0.4"/>
        </svg>
      </div>
    </div>
  );
}

// ---- Home indicator (iOS) ----
function HomeIndicator({ dark = false }) {
  return (
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0, height: 28,
      display: 'flex', justifyContent: 'center', alignItems: 'flex-end',
      paddingBottom: 8, pointerEvents: 'none', zIndex: 10,
    }}>
      <div style={{
        width: 120, height: 4, borderRadius: 4,
        background: dark ? 'rgba(255,255,255,0.7)' : 'rgba(0,29,53,0.28)',
      }} />
    </div>
  );
}

// ---- Wave decoration (verde + verde-claro + amarelo, fino) ----
function WaveDecoration({ position = 'top', opacity = 0.7, height = 60, dark = false }) {
  const transform = position === 'bottom' ? 'scaleY(-1)' : '';
  const c1 = dark ? '#66CDAA' : '#009E7F';
  const c2 = dark ? '#33B196' : '#66CDAA';
  const c3 = '#FFC72C';
  return (
    <svg width="100%" height={height} viewBox="0 0 400 80" preserveAspectRatio="none"
      style={{ display: 'block', transform, opacity, pointerEvents: 'none' }}>
      <path d="M0,38 C80,4 160,72 240,36 S360,12 400,36" stroke={c1} strokeWidth="1.4" fill="none" opacity="0.85"/>
      <path d="M0,52 C80,22 160,82 240,52 S360,30 400,50" stroke={c2} strokeWidth="1.2" fill="none" opacity="0.7"/>
      <path d="M0,64 C80,44 160,90 240,68 S360,52 400,62" stroke={c3} strokeWidth="1.3" fill="none" opacity="0.9"/>
      <path d="M0,72 C80,60 160,96 240,76 S360,66 400,72" stroke={c1} strokeWidth="0.7" fill="none" opacity="0.4"/>
    </svg>
  );
}

// ---- Pill chip ----
function Chip({ children, active = false, color = '#009E7F', onClick }) {
  const bg = active ? color : 'rgba(0,29,53,0.04)';
  const c = active ? '#fff' : '#001D35';
  const bd = active ? color : 'rgba(0,29,53,0.08)';
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        height: 30, padding: '0 12px', borderRadius: 999,
        background: bg, color: c, border: `1px solid ${bd}`,
        fontFamily: 'Inter, system-ui', fontWeight: 500, fontSize: 12,
        whiteSpace: 'nowrap', cursor: 'pointer', flexShrink: 0,
        letterSpacing: '-0.005em',
      }}>
      {children}
    </button>
  );
}

// ---- Primary button (pill, verde) ----
function Btn({ children, variant = 'primary', size = 'md', onClick, full = false, icon, iconRight }) {
  const sizes = {
    sm: { fs: 13, py: 8,  px: 14 },
    md: { fs: 14, py: 12, px: 20 },
    lg: { fs: 16, py: 14, px: 26 },
  }[size];
  const styles = {
    primary:    { bg: '#009E7F', bd: '#009E7F', fg: '#fff' },
    yellow:     { bg: '#FFC72C', bd: '#FFC72C', fg: '#001D35' },
    onDark:     { bg: '#fff',    bd: '#fff',    fg: '#001D35' },
    outline:    { bg: 'transparent', bd: '#009E7F', fg: '#009E7F' },
    outlineDk:  { bg: 'transparent', bd: 'rgba(255,255,255,0.5)', fg: '#fff' },
    ghost:      { bg: 'transparent', bd: 'transparent', fg: '#009E7F' },
  }[variant];
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        gap: 8, padding: `${sizes.py}px ${sizes.px}px`,
        background: styles.bg, color: styles.fg, border: `1.5px solid ${styles.bd}`,
        borderRadius: 999, fontFamily: 'Poppins, system-ui', fontWeight: 600,
        fontSize: sizes.fs, letterSpacing: '-0.01em',
        width: full ? '100%' : 'auto', cursor: 'pointer',
        transition: 'transform .14s, background .14s',
      }}
      onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.98)'; }}
      onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}>
      {icon}
      {children}
      {iconRight}
    </button>
  );
}

// ---- Lucide-like icon via inline SVG (only the ones we need) ----
function Ico({ name, size = 18, color = 'currentColor', stroke = 1.7 }) {
  const p = { width: size, height: size, fill: 'none', stroke: color,
              strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round',
              viewBox: '0 0 24 24' };
  const paths = {
    bell:     <><path d="M6 8a6 6 0 1112 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 004 0"/></>,
    search:   <><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></>,
    home:     <><path d="M3 11l9-8 9 8v9a2 2 0 01-2 2h-4v-7h-6v7H5a2 2 0 01-2-2z"/></>,
    chart:    <><path d="M3 3v18h18"/><path d="M7 14l4-4 4 3 6-8"/></>,
    map:      <><path d="M9 4l-6 2v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></>,
    user:     <><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/></>,
    chevR:    <><path d="M9 6l6 6-6 6"/></>,
    chevL:    <><path d="M15 6l-9 6 9 6"/></>,
    chevD:    <><path d="M6 9l6 6 6-6"/></>,
    chevU:    <><path d="M6 15l6-6 6 6"/></>,
    arrowUp:  <><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></>,
    arrowDn:  <><path d="M12 5v14"/><path d="M5 12l7 7 7-7"/></>,
    plus:     <><path d="M12 5v14M5 12h14"/></>,
    close:    <><path d="M18 6L6 18M6 6l12 12"/></>,
    share:    <><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></>,
    book:     <><path d="M4 19V5a2 2 0 012-2h14v16H6a2 2 0 010-4h14"/></>,
    leaf:     <><path d="M3 21c0-9 7-16 18-18-1 11-8 18-18 18z"/><path d="M3 21c8-3 11-7 18-18"/></>,
    factory:  <><path d="M3 21V11l5 3V11l5 3V8l8 4v9H3z"/><path d="M7 17h2M11 17h2M15 17h2"/></>,
    ship:     <><path d="M3 17l9-5 9 5M12 4v8M8 8h8M5 21a4 4 0 005-2 4 4 0 0010 0"/></>,
    light:    <><path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 00-4 12.5c.6.5 1 1.5 1 2.5h6c0-1 .4-2 1-2.5A7 7 0 0012 2z"/></>,
    award:    <><circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1 8 4.5-3 4.5 3-1-8"/></>,
    fish:     <><path d="M3 12c2-4 7-6 11-6 5 0 7 4 7 6s-2 6-7 6c-4 0-9-2-11-6z"/><path d="M3 12L1 9v6l2-3z"/><circle cx="17" cy="12" r="0.8" fill="currentColor"/></>,
    filter:   <><path d="M3 5h18l-7 9v6l-4-2v-4z"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3h0a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8h0a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></>,
    bookmark: <><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></>,
    download: <><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></>,
    mail:     <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 7 9-7"/></>,
    lock:     <><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></>,
    globe:    <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 4 3 14 0 18M12 3c-3 4-3 14 0 18"/></>,
    star:     <><path d="M12 2l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></>,
    flame:    <><path d="M12 2c0 5 4 6 4 11a4 4 0 11-8 0c0-3 1-4 2-5-2 0-3 2-3 5a7 7 0 1014 0c0-6-5-8-9-11z"/></>,
    info:     <><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/></>,
    sliders:  <><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></>,
    eye:      <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></>,
    flag:     <><path d="M4 21V4h14l-3 5 3 5H4"/></>,
    bolt:     <><path d="M13 3L4 14h7l-1 7 9-11h-7z"/></>,
    cal:      <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></>,
  };
  return <svg {...p}>{paths[name] || null}</svg>;
}

// ============================================================
// CHARTS — small SVG primitives
// ============================================================

// ---- Sparkline area chart (modern, with gradient) ----
function Sparkline({ values, width = 320, height = 90, color = '#009E7F', showDots = false, smooth = true }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pad = 6;
  const w = width - pad * 2;
  const h = height - pad * 2;
  const pts = values.map((v, i) => [
    pad + (i / (values.length - 1)) * w,
    pad + h - ((v - min) / (max - min || 1)) * h,
  ]);

  // Smooth path via Catmull-Rom-ish bezier
  let pathD = `M${pts[0][0]},${pts[0][1]}`;
  if (smooth) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[Math.max(0, i - 1)];
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const [x3, y3] = pts[Math.min(pts.length - 1, i + 2)];
      const c1x = x1 + (x2 - x0) / 6;
      const c1y = y1 + (y2 - y0) / 6;
      const c2x = x2 - (x3 - x1) / 6;
      const c2y = y2 - (y3 - y1) / 6;
      pathD += ` C${c1x},${c1y} ${c2x},${c2y} ${x2},${y2}`;
    }
  } else {
    pts.slice(1).forEach((p) => { pathD += ` L${p[0]},${p[1]}`; });
  }
  const areaD = `${pathD} L${pad + w},${pad + h} L${pad},${pad + h} Z`;
  const gid = 'sparkfill-' + color.replace('#','');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gid})`} />
      <path d={pathD} stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      {showDots && pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === pts.length - 1 ? 4 : 2.5}
          fill={i === pts.length - 1 ? color : '#fff'}
          stroke={color} strokeWidth={i === pts.length - 1 ? 2 : 1.5}/>
      ))}
    </svg>
  );
}

// ---- Bar chart (vertical, with optional dual color) ----
function BarChart({ values, labels, width = 320, height = 140, color = '#009E7F', highlight = -1, max }) {
  const m = max || Math.max(...values);
  const padL = 12, padR = 12, padT = 16, padB = 22;
  const w = width - padL - padR;
  const h = height - padT - padB;
  const bw = Math.max(8, (w / values.length) * 0.6);
  const gap = (w - bw * values.length) / (values.length - 1 || 1);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* axis baseline */}
      <line x1={padL} y1={padT + h} x2={padL + w} y2={padT + h} stroke="rgba(0,29,53,0.08)"/>
      {[0.25, 0.5, 0.75].map((p) => (
        <line key={p} x1={padL} y1={padT + h * p} x2={padL + w} y2={padT + h * p}
          stroke="rgba(0,29,53,0.05)" strokeDasharray="2 4"/>
      ))}
      {values.map((v, i) => {
        const bh = (v / m) * h;
        const x = padL + i * (bw + gap);
        const y = padT + h - bh;
        const c = i === highlight ? '#FFC72C' : color;
        return (
          <g key={i}>
            <rect x={x} y={y} width={bw} height={bh} rx="3" fill={c}/>
            <text x={x + bw / 2} y={padT + h + 14}
              fontSize="10" fontFamily="Inter" fill="#6B7280" textAnchor="middle">
              {labels[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ---- Horizontal ranked bar (for top destinations) ----
function HBars({ rows, width = 320, color = '#009E7F', max }) {
  const m = max || Math.max(...rows.map((r) => r.v));
  const labelW = 100;
  const valueW = 50;
  const barW = width - labelW - valueW - 12;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {rows.map((r, i) => {
        const w = (r.v / m) * barW;
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'Inter', fontSize: 12 }}>
            <div style={{ width: labelW, color: '#001D35', fontWeight: 500, letterSpacing: '-0.005em' }}>
              {r.label}
            </div>
            <div style={{ width: barW, height: 18, background: 'rgba(0,29,53,0.04)', borderRadius: 4, position: 'relative' }}>
              <div style={{
                width: w, height: '100%', background: r.color || color,
                borderRadius: 4, transition: 'width 240ms ease',
              }}/>
            </div>
            <div style={{ width: valueW, textAlign: 'right', color: '#6B7280', fontVariantNumeric: 'tabular-nums' }}>
              {r.display || r.v}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ============================================================
// App-specific reusable pieces
// ============================================================

// ---- Screen wrapper: handles bege background, scroll, safe-area ----
function Screen({ children, bg = '#F3F1E6', dark = false, noPad = false, padTop = 0 }) {
  return (
    <div style={{
      position: 'relative', width: '100%', height: '100%',
      background: bg, color: dark ? '#fff' : '#001D35',
      overflow: 'hidden', display: 'flex', flexDirection: 'column',
    }}>
      <MiniStatus dark={dark}/>
      <div style={{
        flex: 1, overflowY: 'auto', overflowX: 'hidden',
        padding: noPad ? 0 : '0 0 80px',
        paddingTop: padTop,
      }}>
        {children}
      </div>
      <HomeIndicator dark={dark}/>
    </div>
  );
}

// ---- Top header with logo, bell, avatar ----
function FeedHeader({ go, lang, setLang }) {
  return (
    <div style={{
      padding: '8px 18px 14px', display: 'flex', alignItems: 'center',
      justifyContent: 'space-between',
    }}>
      <img src={asset('assets/logo-color.png')} alt="ABIPESCA" style={{ height: 32 }}/>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <LangToggle lang={lang} setLang={setLang}/>
        <button onClick={() => go('alerts')} style={iconBtnStyle}>
          <Ico name="bell" size={20} color="#001D35"/>
          <span style={{
            position: 'absolute', top: 6, right: 6, width: 8, height: 8,
            background: '#FFC72C', borderRadius: 999, border: '1.5px solid #F3F1E6',
          }}/>
        </button>
        <button onClick={() => go('profile')} style={{
          width: 36, height: 36, borderRadius: 999, border: 'none',
          background: 'linear-gradient(135deg,#009E7F,#004E7C)', color: '#fff',
          fontFamily: 'Poppins', fontWeight: 700, fontSize: 13, cursor: 'pointer',
          letterSpacing: '-0.01em',
        }}>JG</button>
      </div>
    </div>
  );
}

const iconBtnStyle = {
  position: 'relative', width: 36, height: 36, borderRadius: 999,
  border: '1px solid rgba(0,29,53,0.08)', background: '#fff',
  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
};

// ---- Lang toggle (tiny pill) ----
function LangToggle({ lang, setLang }) {
  return (
    <div style={{
      display: 'flex', height: 28, background: '#fff', borderRadius: 999,
      border: '1px solid rgba(0,29,53,0.08)', padding: 2,
      fontFamily: 'Poppins', fontWeight: 600, fontSize: 11, letterSpacing: '0.06em',
    }}>
      {['pt', 'en'].map((l) => (
        <button key={l} onClick={() => setLang(l)}
          style={{
            border: 'none', cursor: 'pointer', borderRadius: 999, padding: '0 10px',
            background: lang === l ? '#001D35' : 'transparent',
            color: lang === l ? '#fff' : '#6B7280',
          }}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}

// ---- Back header (compact, for subscreens) ----
function BackHeader({ title, go, dark = false, rightIcon = 'share', onRight, accentRule = true }) {
  const c = dark ? '#fff' : '#001D35';
  const bg = dark ? 'rgba(255,255,255,0.12)' : '#fff';
  const bd = dark ? 'rgba(255,255,255,0.2)' : 'rgba(0,29,53,0.08)';
  return (
    <div style={{ padding: '6px 18px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button onClick={() => go('back')} style={{
          width: 38, height: 38, borderRadius: 999, border: `1px solid ${bd}`,
          background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
        }}>
          <Ico name="chevL" size={18} color={c}/>
        </button>
        {rightIcon && (
          <button onClick={onRight} style={{
            width: 38, height: 38, borderRadius: 999, border: `1px solid ${bd}`,
            background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}>
            <Ico name={rightIcon} size={16} color={c}/>
          </button>
        )}
      </div>
      {title && (
        <div style={{ marginTop: 14 }}>
          <h1 style={{
            margin: 0, fontFamily: 'Poppins', fontWeight: 700, fontSize: 30, lineHeight: 1.1,
            letterSpacing: '-0.03em', color: c, textWrap: 'pretty',
          }}>{title}</h1>
          {accentRule && (
            <span style={{
              display: 'block', width: 48, height: 4, borderRadius: 2,
              background: '#FFC72C', marginTop: 10,
            }}/>
          )}
        </div>
      )}
    </div>
  );
}

// ---- Bottom tab bar ----
function BottomTab({ active, go, lang }) {
  const tabs = [
    { id: 'feed',         icon: 'home',  label: t('tab_feed', lang) },
    { id: 'search',       icon: 'search', label: t('tab_explore', lang) },
    { id: 'bi',           icon: 'chart', label: t('tab_bi', lang) },
    { id: 'alerts',       icon: 'bell',  label: t('tab_alerts', lang) },
    { id: 'profile',      icon: 'user',  label: t('tab_profile', lang) },
  ];
  return (
    <div style={{
      position: 'absolute', bottom: 28, left: 12, right: 12,
      background: '#FFFFFF', borderRadius: 26, padding: '8px 6px',
      display: 'flex', justifyContent: 'space-around', alignItems: 'center',
      boxShadow: '0 14px 32px rgba(0,29,53,0.10), 0 4px 10px rgba(0,29,53,0.05)',
      border: '1px solid rgba(0,29,53,0.04)',
      zIndex: 5,
    }}>
      {tabs.map((tab) => {
        const a = active === tab.id;
        return (
          <button key={tab.id} onClick={() => go(tab.id)}
            style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 3, padding: '6px 4px',
              background: a ? 'rgba(0,158,127,0.08)' : 'transparent',
              border: 'none', borderRadius: 18, cursor: 'pointer',
              transition: 'background .14s',
            }}>
            <Ico name={tab.icon} size={20} color={a ? '#009E7F' : '#6B7280'} stroke={a ? 2.2 : 1.7}/>
            <span style={{
              fontFamily: 'Inter', fontWeight: a ? 600 : 500, fontSize: 10,
              color: a ? '#009E7F' : '#6B7280', letterSpacing: '-0.005em',
            }}>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---- Eyebrow ----
function Eyebrow({ children, color = '#009E7F' }) {
  return (
    <div style={{
      fontFamily: 'Poppins', fontWeight: 600, fontSize: 11,
      color, letterSpacing: '0.08em', textTransform: 'uppercase',
    }}>{children}</div>
  );
}

// ---- KPI tile ----
function KpiTile({ label, value, unit, delta, color = '#009E7F' }) {
  const up = delta > 0;
  return (
    <div style={{
      background: '#fff', borderRadius: 16, padding: '14px 14px',
      flex: 1, minWidth: 0, border: '1px solid rgba(0,29,53,0.04)',
    }}>
      <div style={{
        fontFamily: 'Inter', fontSize: 11, color: '#6B7280', fontWeight: 500,
        textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6,
      }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{
          fontFamily: 'Poppins', fontWeight: 700, fontSize: 22, color: '#001D35',
          letterSpacing: '-0.03em',
        }}>{value}</span>
        {unit && (
          <span style={{ fontFamily: 'Inter', fontSize: 11, color: '#6B7280', fontWeight: 500 }}>{unit}</span>
        )}
      </div>
      {delta !== undefined && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 2, marginTop: 4,
          fontFamily: 'Inter', fontSize: 11, fontWeight: 600,
          color: up ? '#009E7F' : '#D7263D',
        }}>
          <Ico name={up ? 'arrowUp' : 'arrowDn'} size={11} color={up ? '#009E7F' : '#D7263D'} stroke={2.2}/>
          <span>{Math.abs(delta).toFixed(1)}%</span>
        </div>
      )}
    </div>
  );
}

// Export
Object.assign(window, {
  MiniStatus, HomeIndicator, WaveDecoration, Chip, Btn, Ico,
  Sparkline, BarChart, HBars,
  Screen, FeedHeader, LangToggle, BackHeader, BottomTab, Eyebrow, KpiTile,
});
