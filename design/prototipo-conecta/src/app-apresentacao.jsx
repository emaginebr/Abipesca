/* global React, ReactDOM,
   ScreenSplash, ScreenLogin, ScreenWelcome,
   ScreenFeed, ScreenNews, ScreenSearch,
   ScreenBI, ScreenSpeciesList, ScreenTilapia, ScreenTuna, ScreenCompare, ScreenMap,
   ScreenAlerts, ScreenProfile */

// ============================================================
// APRESENTAÇÃO — um único celular centralizado em tela cheia.
// O cliente navega como se estivesse usando o app de verdade.
// Toda a navegação interna (tab bar, botões, voltar) já existe.
// ============================================================

const SCREENS = {
  splash:         ScreenSplash,
  login:          ScreenLogin,
  welcome:        ScreenWelcome,
  feed:           ScreenFeed,
  news:           ScreenNews,
  search:         ScreenSearch,
  bi:             ScreenBI,
  'species-list': ScreenSpeciesList,
  tilapia:        ScreenTilapia,
  tuna:           ScreenTuna,
  compare:        ScreenCompare,
  map:            ScreenMap,
  alerts:         ScreenAlerts,
  profile:        ScreenProfile,
};

// Default "back" mapping for screens that have a parent
const BACK_TO = {
  login:          'splash',
  welcome:        'login',
  news:           'feed',
  'species-list': 'bi',
  tilapia:        'species-list',
  tuna:           'species-list',
  compare:        'species-list',
  map:            'bi',
};

const PHONE_W = 360;
const PHONE_H = 760;

// ─────────────────────────────────────────────────────────────
// usePhoneScale — fit the fixed phone into any viewport.
// ─────────────────────────────────────────────────────────────
function usePhoneScale(marginY = 40) {
  const [scale, setScale] = React.useState(1);
  React.useEffect(() => {
    const recompute = () => {
      const availH = window.innerHeight - marginY * 2;
      const availW = window.innerWidth - 32;
      const s = Math.min(availH / PHONE_H, availW / PHONE_W, 1.15);
      setScale(s > 0 ? s : 1);
    };
    recompute();
    window.addEventListener('resize', recompute);
    return () => window.removeEventListener('resize', recompute);
  }, [marginY]);
  return scale;
}

// ─────────────────────────────────────────────────────────────
// PresentationApp — single phone with internal screen nav.
// ─────────────────────────────────────────────────────────────
function PresentationApp() {
  const [lang, setLang] = React.useState('pt');
  const [current, setCurrent] = React.useState('splash');
  const [history, setHistory] = React.useState([]);
  const scale = usePhoneScale();

  const go = React.useCallback((to) => {
    if (to === 'back') {
      setHistory((h) => {
        if (h.length) {
          const prev = h[h.length - 1];
          setCurrent(prev);
          return h.slice(0, -1);
        }
        const fb = BACK_TO[current] || 'feed';
        setCurrent(fb);
        return [];
      });
      return;
    }
    setHistory((h) => [...h, current]);
    setCurrent(to);
    // scroll the phone screen back to top on navigation
    requestAnimationFrame(() => {
      const sc = document.querySelector('[data-phone-screen] [data-scroll]');
      if (sc) sc.scrollTop = 0;
    });
  }, [current]);

  // Reset whole flow to splash
  const restart = React.useCallback(() => {
    setHistory([]);
    setCurrent('splash');
  }, []);

  const Comp = SCREENS[current] || SCREENS.feed;

  return (
    <div style={{
      position: 'fixed', inset: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      // Fundo da apresentação: verde profundo do site ABIPESCA (não faz parte do app).
      background: '#00634F',
      overflow: 'hidden',
    }}>
      {/* soft brand wave backdrop */}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, opacity: 0.10, pointerEvents: 'none',
        backgroundImage:
          'repeating-linear-gradient(115deg, transparent 0 38px, rgba(255,255,255,0.06) 38px 39px)',
      }}/>

      {/* Phone */}
      <div data-phone-screen style={{
        width: PHONE_W, height: PHONE_H,
        transform: `scale(${scale})`, transformOrigin: 'center center',
        borderRadius: 44, position: 'relative',
        background: '#F3F1E6',
        boxShadow:
          '0 40px 90px rgba(0,0,0,0.45), 0 12px 30px rgba(0,0,0,0.30), 0 0 0 11px #0c0c0e, 0 0 0 13px rgba(255,255,255,0.06)',
        fontFamily: 'Inter, -apple-system, system-ui, sans-serif',
        WebkitFontSmoothing: 'antialiased',
        overflow: 'hidden',
      }}>
        {/* dynamic island */}
        <div style={{
          position: 'absolute', top: 9, left: '50%', transform: 'translateX(-50%)',
          width: 108, height: 30, borderRadius: 22, background: '#000', zIndex: 50,
          pointerEvents: 'none',
        }}/>
        <Comp go={go} lang={lang} setLang={setLang} />
      </div>

      {/* Restart button — bottom-left, outside the phone */}
      <button onClick={restart} title="Reiniciar fluxo" style={{
        position: 'fixed', left: 20, bottom: 20, zIndex: 100,
        display: 'flex', alignItems: 'center', gap: 8,
        height: 38, padding: '0 14px', borderRadius: 999, cursor: 'pointer',
        background: 'rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.85)',
        border: '1px solid rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        fontFamily: 'Inter, system-ui', fontSize: 12, fontWeight: 600, letterSpacing: '0.01em',
      }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>
        </svg>
        Reiniciar
      </button>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<PresentationApp/>);
