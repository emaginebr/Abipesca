/* global React, Screen, FeedHeader, BackHeader, BottomTab, Chip, Btn, Ico, WaveDecoration, Eyebrow, LangToggle, t, ALERTS */

// ============================================================
// ALERTS · PROFILE
// ============================================================

// ----- ALERTS -----
function ScreenAlerts({ go, lang, setLang }) {
  const [filt, setFilt] = React.useState('all');
  const filtered = ALERTS.filter((a) => filt === 'all' || a.kind === filt);
  return (
    <Screen>
      <FeedHeader go={go} lang={lang} setLang={setLang}/>

      <div style={{ padding: '0 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <Eyebrow>{lang === 'pt' ? '14 maio · 09:41' : 'May 14 · 09:41'}</Eyebrow>
            <h1 style={{
              margin: '6px 0 4px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 28, lineHeight: 1.1,
              letterSpacing: '-0.03em', color: '#001D35',
            }}>
              {lang === 'pt' ? <>Seus <span style={{ color: '#009E7F' }}>alertas.</span></> : <>Your <span style={{ color: '#009E7F' }}>alerts.</span></>}
            </h1>
            <p style={{ margin: 0, fontFamily: 'Inter', fontSize: 13, color: '#6B7280', textWrap: 'pretty' }}>{t('alerts_sub', lang)}</p>
          </div>
        </div>
      </div>

      {/* filter chips */}
      <div style={{ display: 'flex', gap: 8, padding: '14px 18px 4px', overflowX: 'auto', scrollbarWidth: 'none' }}>
        {[
          ['all',    t('filter_all', lang)],
          ['market', t('filter_bi', lang)],
          ['sector', t('filter_sector', lang)],
          ['reg',    t('filter_reg', lang)],
        ].map(([id, label]) => (
          <Chip key={id} active={filt === id} onClick={() => setFilt(id)}>{label}</Chip>
        ))}
      </div>

      {/* mark read action */}
      <div style={{ padding: '6px 18px 12px', textAlign: 'right' }}>
        <button style={{
          background: 'transparent', border: 'none', cursor: 'pointer',
          fontFamily: 'Inter', fontSize: 12, color: '#009E7F', fontWeight: 600,
        }}>{t('mark_read', lang)}</button>
      </div>

      {/* alert list */}
      <div style={{ padding: '0 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filtered.map((a, i) => {
          const isNew = i < 2;
          const tone = a.kind === 'market'
            ? { c: a.up ? '#009E7F' : '#D7263D', ic: a.up ? 'arrowUp' : 'arrowDn', label: lang === 'pt' ? 'MERCADO' : 'MARKET' }
            : a.kind === 'reg'
            ? { c: '#004E7C', ic: 'book', label: lang === 'pt' ? 'REGULAÇÃO' : 'REGULATION' }
            : { c: '#FFC72C', ic: 'flag', label: lang === 'pt' ? 'SETOR' : 'SECTOR' };
          return (
            <div key={a.id} onClick={() => go(a.kind === 'market' ? 'bi' : 'news')} style={{
              background: '#fff', borderRadius: 16, padding: 14, cursor: 'pointer',
              border: '1px solid rgba(0,29,53,0.04)',
              display: 'flex', gap: 12, alignItems: 'flex-start', position: 'relative',
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 12, background: tone.c + '18',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <Ico name={tone.ic} size={18} color={tone.c} stroke={tone.ic === 'arrowUp' || tone.ic === 'arrowDn' ? 2.4 : 1.7}/>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{
                    fontFamily: 'Poppins', fontSize: 9, fontWeight: 700, color: tone.c,
                    letterSpacing: '0.08em',
                  }}>{tone.label}</span>
                  {isNew && (
                    <span style={{
                      width: 6, height: 6, borderRadius: 999, background: '#FFC72C',
                    }}/>
                  )}
                </div>
                <div style={{
                  fontFamily: 'Poppins', fontSize: 14, fontWeight: 600, color: '#001D35',
                  letterSpacing: '-0.02em', lineHeight: 1.25,
                }}>{a[lang].title}</div>
                <div style={{
                  marginTop: 4, fontFamily: 'Inter', fontSize: 12, color: '#6B7280', lineHeight: 1.4,
                }}>{a[lang].sub}</div>
                <div style={{
                  marginTop: 6, fontFamily: 'Inter', fontSize: 11, color: '#A6AAB2', fontWeight: 500,
                }}>{lang === 'pt' ? a.time : a.timeEn}</div>
              </div>
            </div>
          );
        })}
      </div>

      <BottomTab active="alerts" go={go} lang={lang}/>
    </Screen>
  );
}


// ----- PROFILE -----
function ScreenProfile({ go, lang, setLang }) {
  return (
    <Screen>
      <FeedHeader go={go} lang={lang} setLang={setLang}/>

      <div style={{ padding: '0 18px' }}>
        {/* avatar card */}
        <div style={{
          background: 'linear-gradient(165deg, #001D35 0%, #003A5C 100%)',
          borderRadius: 22, padding: '20px 18px 18px', color: '#fff', position: 'relative',
          overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.25 }}>
            <WaveDecoration position="top" height={80} dark/>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, position: 'relative' }}>
            <div style={{
              width: 64, height: 64, borderRadius: 999,
              background: 'linear-gradient(135deg,#009E7F,#66CDAA)',
              color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'Poppins', fontWeight: 700, fontSize: 22,
              boxShadow: '0 4px 16px rgba(0,0,0,0.18)', flexShrink: 0,
            }}>JG</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{
                margin: 0, fontFamily: 'Poppins', fontWeight: 700, fontSize: 18, color: '#fff',
                letterSpacing: '-0.02em',
              }}>Jairo Gund</h2>
              <p style={{ margin: '2px 0 0', fontFamily: 'Inter', fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>
                {lang === 'pt' ? 'Diretor Executivo · Abipesca' : 'Executive Director · Abipesca'}
              </p>
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <span style={{
                  padding: '2px 8px', borderRadius: 999, background: 'rgba(255,199,44,0.18)',
                  color: '#FFC72C', fontFamily: 'Poppins', fontSize: 9, fontWeight: 700,
                  letterSpacing: '0.06em',
                }}>● ASSOCIADO PRO</span>
                <span style={{
                  padding: '2px 8px', borderRadius: 999, background: 'rgba(255,255,255,0.1)',
                  color: 'rgba(255,255,255,0.7)', fontFamily: 'Inter', fontSize: 10, fontWeight: 500,
                }}>{t('member_since', lang)}</span>
              </div>
            </div>
          </div>

          {/* mini stats */}
          <div style={{
            marginTop: 14, padding: '12px 14px', background: 'rgba(255,255,255,0.06)',
            borderRadius: 14, display: 'flex', justifyContent: 'space-between',
            position: 'relative',
          }}>
            <PStat v="48" l={t('saved', lang)}/>
            <Divider/>
            <PStat v="23" l={t('downloads', lang)}/>
            <Divider/>
            <PStat v="14" l={t('alerts_count', lang)}/>
          </div>
        </div>

        {/* sections */}
        <Section title={t('account', lang)}>
          <Row icon="user"     color="#009E7F" label={t('edit_profile', lang)}/>
          <Row icon="factory"  color="#004E7C" label={t('my_company', lang)} sub="Coopesca Ltda · CNPJ ****-67"/>
          <Row icon="award"    color="#FFC72C" label={t('membership', lang)} sub={lang === 'pt' ? 'Plano Pro · renova 03/2027' : 'Pro plan · renews 03/2027'}/>
        </Section>

        <Section title={t('preferences', lang)}>
          <Row icon="bell"     color="#D7263D" label={t('notifications', lang)} toggle/>
          <Row icon="globe"    color="#009E7F" label={t('language', lang)}
            sub={lang === 'pt' ? 'Português (BR)' : 'English'}
            customRight={<LangToggle lang={lang} setLang={setLang}/>}/>
          <Row icon="settings" color="#6B7280" label={t('theme', lang)} sub={lang === 'pt' ? 'Claro · padrão' : 'Light · default'}/>
        </Section>

        <Section title={t('support', lang)}>
          <Row icon="info"     color="#004E7C" label={t('help', lang)}/>
          <Row icon="mail"     color="#009E7F" label={t('contact', lang)} sub="contato@abipesca.org.br"/>
          <Row icon="book"     color="#6B7280" label={t('about', lang)} sub="v 2.4.1 · build 2026.05"/>
        </Section>

        <button onClick={() => go('login')} style={{
          width: '100%', marginTop: 14, padding: '14px',
          background: '#fff', border: '1px solid rgba(0,29,53,0.04)', borderRadius: 16, cursor: 'pointer',
          fontFamily: 'Poppins', fontWeight: 600, fontSize: 14, color: '#D7263D', letterSpacing: '-0.01em',
        }}>{t('logout', lang)}</button>

        <p style={{
          margin: '14px 0 0', textAlign: 'center', fontFamily: 'Inter', fontSize: 11, color: '#A6AAB2',
        }}>ABIPESCA Conecta · © 2026 ABIPESCA</p>
      </div>

      <BottomTab active="profile" go={go} lang={lang}/>
    </Screen>
  );
}

function PStat({ v, l }) {
  return (
    <div style={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
      <div style={{
        fontFamily: 'Poppins', fontWeight: 700, fontSize: 20, color: '#fff',
        letterSpacing: '-0.03em',
      }}>{v}</div>
      <div style={{
        fontFamily: 'Inter', fontSize: 10, color: 'rgba(255,255,255,0.55)',
        textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 2,
      }}>{l}</div>
    </div>
  );
}

function Divider() {
  return <span style={{ width: 1, alignSelf: 'stretch', background: 'rgba(255,255,255,0.1)' }}/>;
}

function Section({ title, children }) {
  return (
    <div style={{ marginTop: 18 }}>
      <div style={{
        fontFamily: 'Poppins', fontSize: 10, color: '#6B7280',
        textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600,
        padding: '0 14px 6px',
      }}>{title}</div>
      <div style={{
        background: '#fff', borderRadius: 16,
        border: '1px solid rgba(0,29,53,0.04)', overflow: 'hidden',
      }}>{children}</div>
    </div>
  );
}

function Row({ icon, color, label, sub, toggle, customRight }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
      borderBottom: '1px solid rgba(0,29,53,0.04)', cursor: 'pointer',
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: 10,
        background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Ico name={icon} size={16} color={color}/>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontFamily: 'Poppins', fontSize: 14, fontWeight: 600, color: '#001D35',
          letterSpacing: '-0.02em',
        }}>{label}</div>
        {sub && (
          <div style={{ fontFamily: 'Inter', fontSize: 11, color: '#6B7280', marginTop: 2 }}>{sub}</div>
        )}
      </div>
      {toggle ? (
        <div style={{
          width: 40, height: 24, borderRadius: 999, background: '#009E7F',
          padding: 2, display: 'flex', alignItems: 'center',
        }}>
          <div style={{
            width: 20, height: 20, borderRadius: 999, background: '#fff', marginLeft: 'auto',
            boxShadow: '0 1px 3px rgba(0,29,53,0.15)',
          }}/>
        </div>
      ) : customRight ? customRight : (
        <Ico name="chevR" size={14} color="#A6AAB2"/>
      )}
    </div>
  );
}

Object.assign(window, { ScreenAlerts, ScreenProfile });
