/* global React, Screen, FeedHeader, BackHeader, BottomTab, Chip, Btn, Ico, WaveDecoration, Eyebrow, t, NEWS, SPECIES */

// ============================================================
// FEED · NEWS DETAIL · SEARCH
// ============================================================

// ----- FEED -----
function ScreenFeed({ go, lang, setLang }) {
  const [cat, setCat] = React.useState('all');
  const featured = NEWS.find((n) => n.featured);
  const rest = NEWS.filter((n) => !n.featured)
    .filter((n) => cat === 'all' || n.cat === cat);
  return (
    <Screen>
      <FeedHeader go={go} lang={lang} setLang={setLang}/>

      <div style={{ padding: '0 18px' }}>
        <Eyebrow>{lang === 'pt' ? 'Quinta · 14 mai' : 'Thursday · May 14'}</Eyebrow>
        <h1 style={{
          margin: '6px 0 4px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 28, lineHeight: 1.1,
          letterSpacing: '-0.03em', color: '#001D35', textWrap: 'pretty',
        }}>
          {lang === 'pt' ? <>Bom dia, <span style={{ color: '#009E7F' }}>Jairo.</span></> : <>Good morning, <span style={{ color: '#009E7F' }}>Jairo.</span></>}
        </h1>
        <p style={{ margin: 0, fontFamily: 'Inter', fontSize: 13, color: '#6B7280' }}>{t('whats_new', lang)}</p>
      </div>

      {/* category chips */}
      <div style={{
        display: 'flex', gap: 8, padding: '14px 18px 4px',
        overflowX: 'auto', scrollbarWidth: 'none',
      }}>
        {[
          ['all',            t('all', lang)],
          ['market',         t('market', lang)],
          ['regulation',     t('regulation', lang)],
          ['sustainability', t('sustainability', lang)],
          ['aquaculture',    t('aquaculture', lang)],
          ['exports',        t('exports', lang)],
          ['innovation',     t('innovation', lang)],
        ].map(([id, label]) => (
          <Chip key={id} active={cat === id} onClick={() => setCat(id)}>{label}</Chip>
        ))}
      </div>

      {/* Featured */}
      {featured && (cat === 'all' || featured.cat === cat) && (
        <div onClick={() => go('news')} style={{
          margin: '12px 18px 8px', borderRadius: 20, overflow: 'hidden',
          background: '#001D35', position: 'relative', cursor: 'pointer',
          boxShadow: '0 14px 32px rgba(0,29,53,0.10), 0 4px 10px rgba(0,29,53,0.05)',
        }}>
          {/* image */}
          <div style={{
            height: 168, background: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            position: 'relative', overflow: 'hidden',
          }}>
            <img src={asset(featured.img)} alt="" style={{ width: '90%', height: 'auto', maxHeight: 200 }}/>
            <div style={{
              position: 'absolute', top: 12, left: 12,
              display: 'flex', alignItems: 'center', gap: 4,
              background: '#FFC72C', color: '#001D35', padding: '4px 10px', borderRadius: 999,
              fontFamily: 'Poppins', fontWeight: 700, fontSize: 10, letterSpacing: '0.08em',
            }}>
              <Ico name="flame" size={11} color="#001D35"/> {t('featured', lang)}
            </div>
          </div>
          <div style={{ padding: '16px 16px 18px', color: '#fff' }}>
            <div style={{
              display: 'inline-block', fontFamily: 'Poppins', fontSize: 10,
              color: '#66CDAA', fontWeight: 600, letterSpacing: '0.08em',
              textTransform: 'uppercase', marginBottom: 8,
            }}>{t(featured.cat, lang)}</div>
            <h3 style={{
              margin: 0, fontFamily: 'Poppins', fontWeight: 700, fontSize: 17, lineHeight: 1.25,
              letterSpacing: '-0.02em', textWrap: 'pretty',
            }}>{featured[lang].title}</h3>
            <div style={{
              marginTop: 10, display: 'flex', alignItems: 'center', gap: 10,
              fontFamily: 'Inter', fontSize: 11, color: 'rgba(255,255,255,0.55)',
            }}>
              <span>{featured[lang].author}</span><span>·</span>
              <span>{featured[lang].read} {t('min_read', lang)}</span>
            </div>
          </div>
        </div>
      )}

      {/* compact news list */}
      <div style={{ padding: '4px 18px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {rest.map((n) => (
          <div key={n.id} onClick={() => go('news')} style={{
            background: '#fff', borderRadius: 16, padding: 10,
            border: '1px solid rgba(0,29,53,0.04)', cursor: 'pointer',
            display: 'flex', gap: 12, alignItems: 'center',
          }}>
            <div style={{
              width: 76, height: 76, borderRadius: 12, background: '#F3F1E6',
              flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden',
            }}>
              <img src={asset(n.img)} alt="" style={{ width: '90%', height: 'auto', objectFit: 'contain' }}/>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontFamily: 'Poppins', fontSize: 10, color: '#009E7F',
                fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4,
              }}>{t(n.cat, lang)}</div>
              <div style={{
                fontFamily: 'Poppins', fontSize: 13, fontWeight: 600, lineHeight: 1.3,
                letterSpacing: '-0.02em', color: '#001D35',
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              }}>{n[lang].title}</div>
              <div style={{
                marginTop: 6, fontFamily: 'Inter', fontSize: 11, color: '#6B7280', fontWeight: 500,
              }}>{n[lang].author} · {n[lang].read} {t('min_read', lang)}</div>
            </div>
          </div>
        ))}
      </div>

      <BottomTab active="feed" go={go} lang={lang}/>
    </Screen>
  );
}


// ----- NEWS DETAIL -----
function ScreenNews({ go, lang }) {
  const n = NEWS[0]; // featured
  return (
    <Screen noPad>
      <div style={{ overflow: 'auto', height: '100%', paddingBottom: 100 }}>
        {/* Hero image */}
        <div style={{
          height: 280, background: '#fff', position: 'relative',
          display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
        }}>
          <img src={asset(n.img)} alt="" style={{ width: '85%', maxHeight: 280, height: 'auto', objectFit: 'contain' }}/>
          {/* back button overlay */}
          <button onClick={() => go('back')} style={{
            position: 'absolute', top: 56, left: 18,
            width: 38, height: 38, borderRadius: 999, border: 'none',
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,29,53,0.10)',
          }}><Ico name="chevL" size={18} color="#001D35"/></button>
          <button style={{
            position: 'absolute', top: 56, right: 18,
            width: 38, height: 38, borderRadius: 999, border: 'none',
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,29,53,0.10)',
          }}><Ico name="share" size={16} color="#001D35"/></button>
        </div>

        {/* content card */}
        <div style={{
          background: '#F3F1E6', borderRadius: '24px 24px 0 0', marginTop: -24,
          padding: '20px 22px 24px', position: 'relative',
        }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <span style={{
              padding: '4px 10px', borderRadius: 999, background: '#FFC72C',
              color: '#001D35', fontFamily: 'Poppins', fontSize: 10, fontWeight: 700,
              letterSpacing: '0.08em',
            }}>{t('featured', lang)}</span>
            <span style={{
              padding: '4px 10px', borderRadius: 999, background: 'rgba(0,158,127,0.12)',
              color: '#009E7F', fontFamily: 'Poppins', fontSize: 10, fontWeight: 700,
              letterSpacing: '0.08em',
            }}>{t(n.cat, lang).toUpperCase()}</span>
          </div>
          <h1 style={{
            margin: 0, fontFamily: 'Poppins', fontWeight: 700, fontSize: 26, lineHeight: 1.15,
            letterSpacing: '-0.03em', color: '#001D35', textWrap: 'pretty',
          }}>
            {lang === 'pt' ? (
              <>PL 4.789 avança e cria marco da <span style={{ color: '#009E7F' }}>aquicultura</span> sustentável.</>
            ) : (
              <>Bill 4,789 advances, creating a framework for <span style={{ color: '#009E7F' }}>sustainable</span> aquaculture.</>
            )}
          </h1>
          <div style={{
            marginTop: 14, display: 'flex', alignItems: 'center', gap: 10,
            fontFamily: 'Inter', fontSize: 12, color: '#6B7280',
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: 999,
              background: 'linear-gradient(135deg,#009E7F,#004E7C)', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'Poppins', fontWeight: 700, fontSize: 11,
            }}>CM</div>
            <span style={{ fontWeight: 600, color: '#001D35' }}>{n[lang].author}</span>
            <span>·</span><span>14 maio</span><span>·</span>
            <span>{n[lang].read} {t('min_read', lang)}</span>
          </div>

          {/* article body excerpts */}
          <p style={{
            margin: '18px 0 0', fontFamily: 'Inter', fontSize: 16, lineHeight: 1.55,
            color: '#001D35', fontWeight: 500,
            letterSpacing: '-0.005em',
          }}>{n[lang].excerpt}</p>

          <p style={{
            margin: '14px 0 0', fontFamily: 'Inter', fontSize: 15, lineHeight: 1.65,
            color: '#001D35', opacity: 0.8,
          }}>
            {lang === 'pt'
              ? 'A relatora destacou o papel da rastreabilidade na expansão das exportações para mercados que exigem certificação de origem, como União Europeia e Japão. A proposta segue agora para a Comissão de Constituição e Justiça.'
              : 'The rapporteur stressed the role of traceability in expanding exports to markets that require origin certification, such as the EU and Japan. The proposal now moves to the Constitution and Justice Committee.'}
          </p>

          {/* pull quote */}
          <div style={{
            margin: '20px 0', padding: '16px 16px 16px 18px', background: '#fff',
            borderRadius: 16, borderLeft: '4px solid #FFC72C',
          }}>
            <p style={{
              margin: 0, fontFamily: 'Inter', fontStyle: 'italic', fontSize: 14, lineHeight: 1.55,
              color: '#001D35',
            }}>
              {lang === 'pt'
                ? '"O marco vai permitir destravar R$ 1,8 bi em crédito direcionado a pequenos produtores nos próximos 24 meses."'
                : '"The framework will unlock BRL 1.8 bn in credit for small producers over the next 24 months."'}
            </p>
            <span style={{
              display: 'block', marginTop: 8, fontFamily: 'Poppins', fontWeight: 600, fontSize: 11,
              letterSpacing: '0.04em', color: '#009E7F',
            }}>Dep. Helena Tavares · {lang === 'pt' ? 'relatora' : 'rapporteur'}</span>
          </div>

          {/* tags */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
            {(lang === 'pt'
              ? ['Legislação', 'Aquicultura', 'Rastreabilidade', 'Crédito rural']
              : ['Legislation', 'Aquaculture', 'Traceability', 'Rural credit']
            ).map((tg) => (
              <Chip key={tg}>#{tg}</Chip>
            ))}
          </div>

          {/* related */}
          <div style={{ marginTop: 22 }}>
            <Eyebrow>{t('related', lang)}</Eyebrow>
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {NEWS.slice(1, 3).map((rn) => (
                <div key={rn.id} onClick={() => go('feed')} style={{
                  background: '#fff', borderRadius: 14, padding: 10,
                  display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer',
                }}>
                  <div style={{
                    width: 56, height: 56, borderRadius: 10, background: '#F3F1E6',
                    flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    overflow: 'hidden',
                  }}>
                    <img src={asset(rn.img)} alt="" style={{ width: '90%' }}/>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontFamily: 'Poppins', fontSize: 9, color: '#009E7F', fontWeight: 600,
                      letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 2,
                    }}>{t(rn.cat, lang)}</div>
                    <div style={{
                      fontFamily: 'Poppins', fontSize: 12, fontWeight: 600, lineHeight: 1.3,
                      color: '#001D35', letterSpacing: '-0.02em',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    }}>{rn[lang].title}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* floating action bar */}
      <div style={{
        position: 'absolute', bottom: 28, left: 12, right: 12,
        background: '#fff', borderRadius: 26, padding: '8px 8px 8px 16px',
        display: 'flex', alignItems: 'center', gap: 10,
        boxShadow: '0 14px 32px rgba(0,29,53,0.12), 0 4px 10px rgba(0,29,53,0.05)',
        border: '1px solid rgba(0,29,53,0.04)', zIndex: 5,
      }}>
        <Ico name="bookmark" size={20} color="#001D35"/>
        <span style={{
          flex: 1, fontFamily: 'Inter', fontSize: 13, color: '#6B7280', fontWeight: 500,
        }}>{lang === 'pt' ? 'Salvar para depois' : 'Save for later'}</span>
        <Btn size="sm" onClick={() => go('bi')}
          iconRight={<Ico name="chevR" size={14} color="#fff"/>}>{lang === 'pt' ? 'Dados no BI' : 'View in BI'}</Btn>
      </div>
    </Screen>
  );
}


// ----- SEARCH / EXPLORE -----
function ScreenSearch({ go, lang, setLang }) {
  const cats = [
    { id: 'sustainability', icon: 'leaf',    color: '#009E7F', img: 'assets/illust-fisherman.webp' },
    { id: 'aquaculture',    icon: 'fish',    color: '#004E7C', img: 'assets/illust-aquaculture.webp' },
    { id: 'regulation',     icon: 'book',    color: '#001D35', img: 'assets/illust-legislation.webp' },
    { id: 'market',         icon: 'chart',   color: '#FFC72C', img: 'assets/illust-cold-chain.webp' },
    { id: 'exports',        icon: 'ship',    color: '#66CDAA', img: 'assets/illust-industry.webp' },
    { id: 'innovation',     icon: 'light',   color: '#FF7A1A', img: 'assets/illust-net.webp' },
  ];
  return (
    <Screen>
      <FeedHeader go={go} lang={lang} setLang={setLang}/>

      <div style={{ padding: '0 18px' }}>
        <Eyebrow>{lang === 'pt' ? 'Conhecer o setor' : 'Discover the sector'}</Eyebrow>
        <h1 style={{
          margin: '6px 0 4px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 28, lineHeight: 1.1,
          letterSpacing: '-0.03em', color: '#001D35',
        }}>
          {lang === 'pt' ? <><span style={{ color: '#009E7F' }}>Explore</span> o pescado.</> : <><span style={{ color: '#009E7F' }}>Explore</span> seafood.</>}
        </h1>
      </div>

      {/* search input */}
      <div style={{ padding: '14px 18px 0' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px',
          background: '#fff', borderRadius: 14, border: '1px solid rgba(0,29,53,0.06)',
        }}>
          <Ico name="search" size={18} color="#009E7F"/>
          <span style={{
            flex: 1, fontFamily: 'Inter', fontSize: 14, color: '#A6AAB2', fontWeight: 500,
          }}>{t('search_ph', lang)}</span>
          <Ico name="sliders" size={16} color="#6B7280"/>
        </div>
      </div>

      {/* trending */}
      <div style={{ padding: '20px 18px 0' }}>
        <Eyebrow color="#6B7280">{t('trending', lang)}</Eyebrow>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {(lang === 'pt'
            ? ['Tilápia', 'Rastreabilidade', 'EUA exporta', 'PL 4.789', 'Camarão Asia', 'Anuga 2026']
            : ['Tilapia', 'Traceability', 'US export', 'Bill 4789', 'Shrimp Asia', 'Anuga 2026']
          ).map((tag) => (
            <Chip key={tag}>{tag}</Chip>
          ))}
        </div>
      </div>

      {/* categories grid */}
      <div style={{ padding: '20px 18px 0' }}>
        <Eyebrow color="#6B7280">{t('categories', lang)}</Eyebrow>
        <div style={{
          marginTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10,
        }}>
          {cats.map((c) => (
            <div key={c.id} onClick={() => go('feed')} style={{
              background: '#fff', borderRadius: 16, padding: 14, cursor: 'pointer',
              border: '1px solid rgba(0,29,53,0.04)', position: 'relative', overflow: 'hidden',
              minHeight: 116, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: 10,
                background: c.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Ico name={c.icon} size={16} color={c.color}/>
              </div>
              <div>
                <div style={{
                  fontFamily: 'Poppins', fontWeight: 700, fontSize: 14, color: '#001D35',
                  letterSpacing: '-0.02em',
                }}>{t(c.id, lang)}</div>
                <div style={{ fontFamily: 'Inter', fontSize: 11, color: '#6B7280', marginTop: 2 }}>
                  {Math.floor(Math.random() * 30 + 8)} {lang === 'pt' ? 'matérias' : 'stories'}
                </div>
              </div>
              {/* mini illustration */}
              <img src={asset(c.img)} alt="" style={{
                position: 'absolute', right: -22, bottom: -22, width: 90, height: 90,
                opacity: 0.18, pointerEvents: 'none',
              }}/>
            </div>
          ))}
        </div>
      </div>

      <BottomTab active="search" go={go} lang={lang}/>
    </Screen>
  );
}

Object.assign(window, { ScreenFeed, ScreenNews, ScreenSearch });
