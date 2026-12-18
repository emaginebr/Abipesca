/* global React, Screen, BackHeader, Btn, Ico, WaveDecoration, Eyebrow, FeedHeader, BottomTab, t */

// ============================================================
// AUTH FLOW — splash · login · welcome
// ============================================================

// ----- SPLASH (verde fundo, símbolo grande, ondas amarelas) -----
function ScreenSplash({ go, lang }) {
  return (
    <div onClick={() => go('login')} style={{
      position: 'relative', width: '100%', height: '100%', cursor: 'pointer',
      background: 'linear-gradient(165deg, #007A63 0%, #009E7F 55%, #00B790 100%)',
      color: '#fff', overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* status bar in light */}
      <div style={{ padding: '14px 28px 6px', display: 'flex', justifyContent: 'space-between',
        color: '#fff', fontFamily: '-apple-system', fontWeight: 600, fontSize: 15, zIndex: 5 }}>
        <span>9:41</span>
        <span style={{ opacity: 0.85 }}>● ● ●</span>
      </div>

      {/* wave decoration top */}
      <div style={{ position: 'absolute', top: 50, left: 0, right: 0, opacity: 0.35 }}>
        <WaveDecoration position="top" height={120} dark/>
      </div>

      {/* wave bottom big */}
      <div style={{ position: 'absolute', bottom: 100, left: 0, right: 0, opacity: 0.5 }}>
        <WaveDecoration position="bottom" height={120} dark/>
      </div>

      {/* Center mark + text */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '0 36px', zIndex: 2 }}>
        <img src={asset('assets/logo-negative.png')} alt="ABIPESCA"
          style={{ width: 270, height: 'auto', marginBottom: 22, filter: 'drop-shadow(0 4px 16px rgba(0,0,0,0.18))' }}/>
        <div style={{
          fontFamily: 'Poppins', fontSize: 12, fontWeight: 600, letterSpacing: '0.18em',
          textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)', marginBottom: 6,
        }}>{t('app_name', lang)}</div>
        <h1 style={{
          margin: 0, fontFamily: 'Poppins', fontWeight: 700, fontSize: 24, lineHeight: 1.2,
          letterSpacing: '-0.03em', color: '#fff', textAlign: 'center', textWrap: 'balance',
          maxWidth: 280,
        }}>
          {lang === 'pt'
            ? <>Conectando o Brasil ao <span style={{ color: '#FFC72C' }}>futuro</span> do pescado.</>
            : <>Connecting Brazil to the <span style={{ color: '#FFC72C' }}>future</span> of seafood.</>}
        </h1>
      </div>

      {/* progress + tap */}
      <div style={{ padding: '0 36px 80px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, zIndex: 2 }}>
        <div style={{ width: 160, height: 3, borderRadius: 999, background: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
          <div style={{ width: '70%', height: '100%', background: '#FFC72C', borderRadius: 999,
            animation: 'abi-load 1.8s linear infinite' }}/>
        </div>
        <button onClick={() => go('login')} style={{
          background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.75)',
          fontFamily: 'Inter', fontSize: 12, fontWeight: 500, cursor: 'pointer',
          letterSpacing: '0.05em', textTransform: 'uppercase',
        }}>{lang === 'pt' ? 'Toque para continuar' : 'Tap to continue'}</button>
      </div>

      <style>{`@keyframes abi-load { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }`}</style>
    </div>
  );
}


// ----- LOGIN -----
function ScreenLogin({ go, lang, setLang }) {
  return (
    <div style={{
      position: 'relative', width: '100%', height: '100%',
      background: '#F3F1E6', color: '#001D35',
      overflow: 'hidden', display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ padding: '14px 28px 6px', display: 'flex', justifyContent: 'space-between',
        color: '#001D35', fontFamily: '-apple-system', fontWeight: 600, fontSize: 15 }}>
        <span>9:41</span><span style={{ opacity: 0.6 }}>● ● ●</span>
      </div>

      {/* top waves */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.6 }}>
        <WaveDecoration position="top" height={140}/>
      </div>

      <div style={{ flex: 1, padding: '20px 28px 28px', display: 'flex', flexDirection: 'column', zIndex: 2 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <img src={asset('assets/logo-color.png')} alt="ABIPESCA" style={{ height: 36 }}/>
          <div style={{ display: 'flex', height: 28, background: '#fff', borderRadius: 999,
            border: '1px solid rgba(0,29,53,0.08)', padding: 2,
            fontFamily: 'Poppins', fontWeight: 600, fontSize: 11, letterSpacing: '0.06em' }}>
            {['pt', 'en'].map((l) => (
              <button key={l} onClick={() => setLang(l)} style={{
                border: 'none', cursor: 'pointer', borderRadius: 999, padding: '0 10px',
                background: lang === l ? '#001D35' : 'transparent',
                color: lang === l ? '#fff' : '#6B7280',
              }}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>

        <Eyebrow>Portal do Associado</Eyebrow>
        <h1 style={{
          margin: '8px 0 6px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 32, lineHeight: 1.1,
          letterSpacing: '-0.03em', textWrap: 'pretty',
        }}>
          {lang === 'pt'
            ? <>Bem-vindo de <span style={{ color: '#009E7F' }}>volta.</span></>
            : <>Welcome <span style={{ color: '#009E7F' }}>back.</span></>}
        </h1>
        <p style={{ margin: 0, fontFamily: 'Inter', fontSize: 14, color: '#6B7280', lineHeight: 1.5 }}>
          {t('welcome_sub', lang)}
        </p>

        <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field icon="mail" label={t('email', lang)} value="jairo@abipesca.com"/>
          <Field icon="lock" label={t('password', lang)} value="●●●●●●●●●●" eye/>
          <div style={{ textAlign: 'right', marginTop: -4 }}>
            <a href="#" onClick={(e) => { e.preventDefault(); }} style={{
              fontFamily: 'Inter', fontSize: 12, color: '#009E7F', fontWeight: 600,
              textDecoration: 'none',
            }}>{t('forgot', lang)}</a>
          </div>

          <Btn full size="lg" onClick={() => go('welcome')}>{t('signin', lang)}</Btn>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '6px 0' }}>
            <div style={{ flex: 1, height: 1, background: 'rgba(0,29,53,0.08)' }}/>
            <span style={{ fontFamily: 'Inter', fontSize: 11, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{t('or', lang)}</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(0,29,53,0.08)' }}/>
          </div>

          <Btn full variant="outline" size="md"
            icon={<Ico name="user" size={16} color="#009E7F"/>}>{t('sso', lang)}</Btn>
        </div>

        <div style={{ flex: 1 }}/>

        <p style={{
          margin: 0, fontFamily: 'Inter', fontSize: 13, color: '#6B7280',
          textAlign: 'center', lineHeight: 1.5,
        }}>
          {lang === 'pt' ? 'Sua empresa ainda não é associada?' : 'Not a member yet?'}{' '}
          <a href="#" onClick={(e) => e.preventDefault()} style={{ color: '#009E7F', fontWeight: 600, textDecoration: 'none' }}>
            {t('signup', lang)}
          </a>
        </p>
      </div>

      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 28,
        display: 'flex', justifyContent: 'center', alignItems: 'flex-end', paddingBottom: 8, pointerEvents: 'none' }}>
        <div style={{ width: 120, height: 4, borderRadius: 4, background: 'rgba(0,29,53,0.28)' }}/>
      </div>
    </div>
  );
}

function Field({ icon, label, value, eye }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 14, padding: '10px 14px',
      border: '1px solid rgba(0,29,53,0.06)',
      display: 'flex', flexDirection: 'column', gap: 2,
    }}>
      <span style={{
        fontFamily: 'Inter', fontSize: 11, color: '#6B7280', fontWeight: 500,
        letterSpacing: '0.02em', textTransform: 'uppercase',
      }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Ico name={icon} size={16} color="#009E7F"/>
        <span style={{ flex: 1, fontFamily: 'Inter', fontSize: 14, color: '#001D35', fontWeight: 500 }}>{value}</span>
        {eye && <Ico name="eye" size={16} color="#6B7280"/>}
      </div>
    </div>
  );
}


// ----- WELCOME (after login, single-tap onboarding) -----
function ScreenWelcome({ go, lang }) {
  return (
    <div style={{
      position: 'relative', width: '100%', height: '100%',
      background: '#F3F1E6', overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ padding: '14px 28px 6px', display: 'flex', justifyContent: 'space-between',
        color: '#001D35', fontFamily: '-apple-system', fontWeight: 600, fontSize: 15 }}>
        <span>9:41</span><span style={{ opacity: 0.6 }}>● ● ●</span>
      </div>

      <div style={{ padding: '20px 28px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <img src={asset('assets/logo-color.png')} alt="ABIPESCA" style={{ height: 30 }}/>
        <button onClick={() => go('feed')} style={{
          background: 'transparent', border: 'none', cursor: 'pointer',
          fontFamily: 'Inter', fontSize: 13, color: '#6B7280', fontWeight: 500,
        }}>{lang === 'pt' ? 'Pular' : 'Skip'}</button>
      </div>

      <div style={{ position: 'relative', flex: 1, padding: '24px 28px 28px', display: 'flex', flexDirection: 'column' }}>
        <Eyebrow>14 maio 2026 · {lang === 'pt' ? 'Quinta-feira' : 'Thursday'}</Eyebrow>
        <h1 style={{
          margin: '8px 0 6px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 34, lineHeight: 1.05,
          letterSpacing: '-0.03em', color: '#001D35',
        }}>
          {lang === 'pt' ? <>Olá, <span style={{ color: '#009E7F' }}>Jairo.</span></> : <>Hello, <span style={{ color: '#009E7F' }}>Jairo.</span></>}
        </h1>
        <span style={{ display: 'block', width: 48, height: 4, borderRadius: 2, background: '#FFC72C', margin: '8px 0 14px' }}/>
        <p style={{
          margin: 0, fontFamily: 'Inter', fontSize: 15, color: '#001D35', lineHeight: 1.5,
          opacity: 0.78, textWrap: 'pretty',
        }}>{t('hello_sub', lang)}</p>

        {/* hero illustration */}
        <div style={{
          margin: '18px -12px 12px', height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(255,255,255,0.5)', borderRadius: 24, position: 'relative', overflow: 'hidden',
        }}>
          <img src={asset('assets/illust-tuna-school.webp')} alt=""
            style={{ width: 280, height: 'auto', objectFit: 'contain' }}/>
        </div>

        {/* mini stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
          <StatRow icon="bolt" color="#009E7F" v="12" l={t('news_today', lang)}/>
          <StatRow icon="chart" color="#FFC72C" v="3"  l={t('bi_alerts', lang)}/>
          <StatRow icon="bookmark" color="#004E7C" v="7" l={t('saved_reports', lang)}/>
        </div>

        <div style={{ flex: 1 }}/>

        <Btn full size="lg" onClick={() => go('feed')}
          iconRight={<Ico name="chevR" size={16} color="#fff"/>}>{t('start', lang)}</Btn>
      </div>

      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 28,
        display: 'flex', justifyContent: 'center', alignItems: 'flex-end', paddingBottom: 8, pointerEvents: 'none' }}>
        <div style={{ width: 120, height: 4, borderRadius: 4, background: 'rgba(0,29,53,0.28)' }}/>
      </div>
    </div>
  );
}

function StatRow({ icon, v, l, color }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 16, padding: '12px 14px',
      border: '1px solid rgba(0,29,53,0.04)',
      display: 'flex', alignItems: 'center', gap: 12,
    }}>
      <div style={{
        width: 38, height: 38, borderRadius: 12,
        background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Ico name={icon} size={18} color={color}/>
      </div>
      <div style={{
        fontFamily: 'Poppins', fontWeight: 700, fontSize: 22, color: '#001D35',
        letterSpacing: '-0.03em', minWidth: 32,
      }}>{v}</div>
      <div style={{ flex: 1, fontFamily: 'Inter', fontSize: 13, color: '#6B7280', fontWeight: 500 }}>{l}</div>
      <Ico name="chevR" size={14} color="#A6AAB2"/>
    </div>
  );
}

Object.assign(window, { ScreenSplash, ScreenLogin, ScreenWelcome });
