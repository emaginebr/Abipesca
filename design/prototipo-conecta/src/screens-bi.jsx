/* global React, Screen, FeedHeader, BackHeader, BottomTab, Chip, Btn, Ico, WaveDecoration, Eyebrow, KpiTile, Sparkline, BarChart, HBars, t, SPECIES */

// ============================================================
// BI · SPECIES LIST · SPECIES DETAIL · COMPARE · MAP
// ============================================================

// ----- BI OVERVIEW -----
function ScreenBI({ go, lang, setLang }) {
  const spark = [82, 79, 88, 92, 96, 102, 98, 110, 118, 124, 132, 141];
  return (
    <Screen>
      <FeedHeader go={go} lang={lang} setLang={setLang}/>

      <div style={{ padding: '0 18px' }}>
        <Eyebrow>{t('intel_sub', lang)}</Eyebrow>
        <h1 style={{
          margin: '6px 0 4px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 28, lineHeight: 1.1,
          letterSpacing: '-0.03em', color: '#001D35',
        }}>
          {lang === 'pt'
            ? <>Inteligência de <span style={{ color: '#009E7F' }}>mercado.</span></>
            : <>Market <span style={{ color: '#009E7F' }}>intelligence.</span></>}
        </h1>
      </div>

      {/* inner tabs (segmented) */}
      <div style={{ padding: '14px 18px 0' }}>
        <div style={{
          display: 'flex', background: 'rgba(0,29,53,0.05)', borderRadius: 12, padding: 3,
        }}>
          {[
            ['overview',      t('overview', lang),  true],
            ['species-list', t('species', lang),    false],
            ['map',           t('map_', lang),      false],
            ['compare',       t('compare', lang),   false],
          ].map(([id, label, a]) => (
            <button key={id} onClick={() => go(id)} style={{
              flex: 1, padding: '8px 4px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: a ? '#fff' : 'transparent',
              color: a ? '#001D35' : '#6B7280',
              fontFamily: 'Poppins', fontWeight: 600, fontSize: 12, letterSpacing: '-0.01em',
              boxShadow: a ? '0 1px 3px rgba(0,29,53,0.08)' : 'none',
              transition: 'background .14s',
            }}>{label}</button>
          ))}
        </div>
      </div>

      {/* Big number card */}
      <div style={{
        margin: '14px 18px 0', padding: '18px 18px 16px',
        background: 'linear-gradient(165deg, #001D35 0%, #003A5C 100%)',
        borderRadius: 20, color: '#fff', position: 'relative', overflow: 'hidden',
      }}>
        <Eyebrow color="#66CDAA">{t('total_exports', lang)}</Eyebrow>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 10 }}>
          <span style={{
            fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, letterSpacing: '-0.03em',
            color: '#fff', fontVariantNumeric: 'tabular-nums',
          }}>US$ 2,41</span>
          <span style={{ fontFamily: 'Inter', fontSize: 14, color: 'rgba(255,255,255,0.6)' }}>bi</span>
        </div>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4,
          padding: '3px 8px 3px 6px', borderRadius: 999, background: 'rgba(0,158,127,0.25)',
          color: '#66CDAA', fontFamily: 'Inter', fontSize: 12, fontWeight: 600,
        }}>
          <Ico name="arrowUp" size={12} color="#66CDAA" stroke={2.4}/>
          +12,3% <span style={{ color: 'rgba(255,255,255,0.5)', fontWeight: 500, marginLeft: 4 }}>{t('vs_last_year', lang)}</span>
        </div>

        <div style={{ marginTop: 12 }}>
          <Sparkline values={spark} width={324} height={70} color="#FFC72C" showDots smooth/>
        </div>
        <div style={{
          display: 'flex', justifyContent: 'space-between', fontFamily: 'Inter', fontSize: 10,
          color: 'rgba(255,255,255,0.5)', marginTop: 2, padding: '0 6px',
        }}>
          {['Jan', 'Mar', 'Mai', 'Jul', 'Set', 'Nov'].map((m) => <span key={m}>{m}</span>)}
        </div>
      </div>

      {/* KPI tiles */}
      <div style={{ display: 'flex', gap: 8, padding: '12px 18px 0' }}>
        <KpiTile label={lang === 'pt' ? 'Volume YTD' : 'Volume YTD'} value="218" unit={t('thousand_t', lang)} delta={+9.7}/>
        <KpiTile label={lang === 'pt' ? 'Preço médio' : 'Avg. price'} value="US$ 11,02" unit="kg" delta={+2.1}/>
        <KpiTile label={lang === 'pt' ? 'Destinos' : 'Markets'} value="74" unit={lang === 'pt' ? 'países' : 'countries'} delta={+5}/>
      </div>

      {/* Top species */}
      <div style={{ padding: '20px 18px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontFamily: 'Poppins', fontSize: 16, fontWeight: 700, color: '#001D35', letterSpacing: '-0.02em' }}>
            {t('top_species', lang)}
          </h3>
          <button onClick={() => go('species-list')} style={{
            background: 'transparent', border: 'none', cursor: 'pointer',
            fontFamily: 'Inter', fontSize: 12, color: '#009E7F', fontWeight: 600,
            display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>{t('see_all', lang)} <Ico name="chevR" size={12} color="#009E7F" stroke={2.2}/></button>
        </div>

        <div style={{
          background: '#fff', borderRadius: 16, padding: '4px 0',
          border: '1px solid rgba(0,29,53,0.04)',
        }}>
          {SPECIES.slice(0, 5).map((s, i) => (
            <SpeciesRow key={s.id} s={s} lang={lang} go={go} divider={i < 4}/>
          ))}
        </div>
      </div>

      {/* Top destinations */}
      <div style={{ padding: '20px 18px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontFamily: 'Poppins', fontSize: 16, fontWeight: 700, color: '#001D35', letterSpacing: '-0.02em' }}>
            {t('top_destinations', lang)}
          </h3>
          <button onClick={() => go('map')} style={{
            background: 'transparent', border: 'none', cursor: 'pointer',
            fontFamily: 'Inter', fontSize: 12, color: '#009E7F', fontWeight: 600,
            display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>{t('see_world_map', lang)} <Ico name="chevR" size={12} color="#009E7F" stroke={2.2}/></button>
        </div>
        <div style={{
          background: '#fff', borderRadius: 16, padding: '14px 14px',
          border: '1px solid rgba(0,29,53,0.04)',
        }}>
          <HBars rows={[
            { label: '🇺🇸 Estados Unidos', v: 412, display: '412M', color: '#009E7F' },
            { label: '🇨🇳 China',           v: 308, display: '308M', color: '#004E7C' },
            { label: '🇪🇺 União Europeia',  v: 286, display: '286M', color: '#66CDAA' },
            { label: '🇯🇵 Japão',           v: 178, display: '178M', color: '#FFC72C' },
            { label: '🇦🇪 Emirados',        v:  98, display:  '98M', color: '#FF7A1A' },
          ]} width={296}/>
        </div>
      </div>

      <BottomTab active="bi" go={go} lang={lang}/>
    </Screen>
  );
}

function SpeciesRow({ s, lang, go, divider }) {
  const up = s.yoy > 0;
  const fakeSpark = [s.vol * 0.7, s.vol * 0.82, s.vol * 0.78, s.vol * 0.9, s.vol * 0.95, s.vol];
  return (
    <div onClick={() => go(s.id === 'tilapia' ? 'tilapia' : s.id === 'tuna' ? 'tuna' : 'tilapia')}
      style={{
        padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
        borderBottom: divider ? '1px solid rgba(0,29,53,0.04)' : 'none',
      }}>
      <div style={{
        width: 40, height: 40, borderRadius: 10, background: '#F3F1E6',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', flexShrink: 0,
      }}>
        <img src={asset(s.illust)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }}/>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontFamily: 'Poppins', fontWeight: 600, fontSize: 13, color: '#001D35',
          letterSpacing: '-0.02em',
        }}>{s[lang]}</div>
        <div style={{ fontFamily: 'Inter', fontSize: 11, color: '#6B7280' }}>
          {s.priceUnit} {s.price.toFixed(2)} · {s.vol} {t('thousand_t', lang)}
        </div>
      </div>
      <div style={{ width: 64, height: 24 }}>
        <Sparkline values={fakeSpark} width={64} height={24} color={up ? '#009E7F' : '#D7263D'}/>
      </div>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 2, minWidth: 50, justifyContent: 'flex-end',
        fontFamily: 'Inter', fontSize: 11, fontWeight: 600,
        color: up ? '#009E7F' : '#D7263D',
      }}>
        <Ico name={up ? 'arrowUp' : 'arrowDn'} size={10} color={up ? '#009E7F' : '#D7263D'} stroke={2.4}/>
        {Math.abs(s.yoy).toFixed(1)}%
      </div>
    </div>
  );
}


// ----- SPECIES LIST (grid of 6) -----
function ScreenSpeciesList({ go, lang }) {
  return (
    <Screen>
      <BackHeader go={go} title={t('species', lang)}/>

      <div style={{ padding: '0 18px' }}>
        <p style={{ margin: 0, fontFamily: 'Inter', fontSize: 13, color: '#6B7280', marginTop: -4, marginBottom: 14 }}>
          {lang === 'pt'
            ? 'Selecione uma espécie para ver dados detalhados de mercado, sazonalidade e exportações.'
            : 'Pick a species to view detailed market, seasonality and export data.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {SPECIES.map((s) => {
            const up = s.yoy > 0;
            const target = s.id === 'tuna' ? 'tuna' : 'tilapia';
            return (
              <div key={s.id} onClick={() => go(target)} style={{
                background: '#fff', borderRadius: 18, padding: 12,
                border: '1px solid rgba(0,29,53,0.04)', cursor: 'pointer',
                position: 'relative', overflow: 'hidden', minHeight: 160,
                display: 'flex', flexDirection: 'column',
              }}>
                {/* illust */}
                <div style={{
                  height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 6,
                }}>
                  <img src={asset(s.illust)} alt="" style={{ height: 64, width: 'auto', objectFit: 'contain' }}/>
                </div>
                <div style={{
                  fontFamily: 'Poppins', fontWeight: 700, fontSize: 14, color: '#001D35',
                  letterSpacing: '-0.02em', lineHeight: 1.2,
                }}>{s[lang]}</div>
                <div style={{
                  fontFamily: 'Inter', fontStyle: 'italic', fontSize: 10, color: '#6B7280', marginTop: 2,
                }}>{s.sci}</div>
                <div style={{ flex: 1 }}/>
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  marginTop: 6, paddingTop: 8, borderTop: '1px solid rgba(0,29,53,0.05)',
                }}>
                  <div>
                    <div style={{ fontFamily: 'Inter', fontSize: 9, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {t('avg_price', lang)}
                    </div>
                    <div style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 13, color: '#001D35', letterSpacing: '-0.02em' }}>
                      US$ {s.price.toFixed(2)}
                    </div>
                  </div>
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: 2,
                    padding: '2px 7px', borderRadius: 999,
                    background: up ? 'rgba(0,158,127,0.12)' : 'rgba(215,38,61,0.12)',
                    color: up ? '#009E7F' : '#D7263D',
                    fontFamily: 'Inter', fontSize: 11, fontWeight: 700,
                  }}>
                    <Ico name={up ? 'arrowUp' : 'arrowDn'} size={10} color={up ? '#009E7F' : '#D7263D'} stroke={2.4}/>
                    {Math.abs(s.yoy).toFixed(1)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <Btn full variant="outline" size="md" onClick={() => go('compare')}
          icon={<Ico name="sliders" size={16} color="#009E7F"/>}
          >{lang === 'pt' ? 'Comparar espécies' : 'Compare species'}</Btn>
      </div>

      <BottomTab active="bi" go={go} lang={lang}/>
    </Screen>
  );
}


// ----- TILAPIA (modern style: gradient area chart, big number) -----
function ScreenTilapia({ go, lang }) {
  const s = SPECIES[0];
  const [period, setPeriod] = React.useState('1A');
  const months = ['Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai'];
  const monthsEn = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'];
  const vols = [5.8, 6.2, 6.0, 6.6, 7.1, 7.4, 7.8, 8.1, 7.6, 8.4, 9.0, 9.3];

  return (
    <Screen bg="#F3F1E6">
      <BackHeader go={go}/>

      {/* hero illustration card */}
      <div style={{
        margin: '0 18px 14px', borderRadius: 22, overflow: 'hidden', position: 'relative',
        background: 'linear-gradient(135deg, #009E7F 0%, #00B790 100%)',
        height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.25 }}>
          <WaveDecoration position="top" height={100} dark/>
        </div>
        <img src={asset(s.illust)} alt="" style={{
          width: '85%', maxHeight: 180, objectFit: 'contain',
          filter: 'brightness(0) invert(1)',
        }}/>
        <span style={{
          position: 'absolute', top: 14, left: 14,
          padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.2)',
          color: '#fff', fontFamily: 'Poppins', fontSize: 10, fontWeight: 700,
          letterSpacing: '0.08em', backdropFilter: 'blur(8px)',
        }}>{t('more_details', lang).toUpperCase()}</span>
      </div>

      <div style={{ padding: '0 18px' }}>
        <h1 style={{
          margin: 0, fontFamily: 'Poppins', fontWeight: 700, fontSize: 32, lineHeight: 1.05,
          letterSpacing: '-0.03em', color: '#001D35',
        }}>{s[lang]}</h1>
        <span style={{
          display: 'block', width: 48, height: 4, borderRadius: 2,
          background: '#FFC72C', margin: '10px 0',
        }}/>
        <p style={{
          margin: 0, fontFamily: 'Inter', fontStyle: 'italic', fontSize: 13, color: '#6B7280',
        }}>{s.sci}</p>

        {/* KPI row */}
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <KpiTile label={t('avg_price', lang)} value={`US$ ${s.price.toFixed(2)}`} unit={t('per_kg', lang)} delta={+3.4}/>
          <KpiTile label={t('volume', lang)}    value={s.vol.toFixed(1)} unit={t('thousand_t', lang)} delta={s.yoy}/>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <KpiTile label={t('share', lang)} value="18,4" unit="%" delta={+1.2}/>
          <KpiTile label={lang === 'pt' ? 'Destinos ativos' : 'Active markets'} value="32" unit={lang === 'pt' ? 'países' : 'countries'} delta={+2}/>
        </div>

        {/* Period tabs + chart */}
        <div style={{
          marginTop: 14, background: '#fff', borderRadius: 20, padding: 14,
          border: '1px solid rgba(0,29,53,0.04)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontFamily: 'Poppins', fontSize: 14, fontWeight: 700, color: '#001D35', letterSpacing: '-0.02em' }}>
              {lang === 'pt' ? 'Volume exportado · mil ton' : 'Export volume · k tons'}
            </h3>
            <span style={{ fontFamily: 'Inter', fontSize: 11, color: '#6B7280' }}>{t('period', lang)}</span>
          </div>
          <div style={{
            display: 'flex', gap: 4, background: 'rgba(0,29,53,0.04)', padding: 3, borderRadius: 10, marginBottom: 14,
          }}>
            {['1M', '6M', '1A', '5A'].map((p) => (
              <button key={p} onClick={() => setPeriod(p)} style={{
                flex: 1, padding: '7px 4px', borderRadius: 8, border: 'none', cursor: 'pointer',
                background: period === p ? '#fff' : 'transparent',
                color: period === p ? '#001D35' : '#6B7280',
                fontFamily: 'Poppins', fontWeight: 600, fontSize: 11,
                boxShadow: period === p ? '0 1px 3px rgba(0,29,53,0.08)' : 'none',
              }}>{p}</button>
            ))}
          </div>
          <Sparkline values={vols} width={306} height={140} color="#009E7F" showDots smooth/>
          <div style={{
            display: 'flex', justifyContent: 'space-between', marginTop: 4, padding: '0 4px',
            fontFamily: 'Inter', fontSize: 9, color: '#6B7280',
          }}>
            {(lang === 'pt' ? months : monthsEn).filter((_, i) => i % 2 === 0).map((m) => <span key={m}>{m}</span>)}
          </div>
        </div>

        {/* Top exporters */}
        <div style={{
          marginTop: 14, background: '#fff', borderRadius: 20, padding: 14,
          border: '1px solid rgba(0,29,53,0.04)',
        }}>
          <h3 style={{ margin: '0 0 12px', fontFamily: 'Poppins', fontSize: 14, fontWeight: 700, color: '#001D35', letterSpacing: '-0.02em' }}>
            {t('top_exporters', lang)}
          </h3>
          <HBars width={290} rows={[
            { label: '🇨🇳 China',         v: 1820, display: '1.820k t', color: '#009E7F' },
            { label: '🇮🇩 Indonésia',     v: 1240, display: '1.240k t', color: '#009E7F' },
            { label: '🇪🇬 Egito',         v: 950,  display: '950k t',   color: '#009E7F' },
            { label: '🇧🇷 Brasil',        v: 580,  display: '580k t',   color: '#FFC72C' },
            { label: '🇻🇳 Vietnã',        v: 340,  display: '340k t',   color: '#009E7F' },
          ]}/>
          <div style={{
            marginTop: 12, padding: '8px 12px', background: 'rgba(255,199,44,0.12)',
            borderRadius: 12, fontFamily: 'Inter', fontSize: 12, color: '#001D35',
            display: 'flex', gap: 8, alignItems: 'flex-start',
          }}>
            <Ico name="info" size={14} color="#001D35"/>
            <span>{lang === 'pt'
              ? <>Brasil ocupa <b>4ª posição</b> em produção mundial de tilápia.</>
              : <>Brazil holds <b>4th place</b> in global tilapia production.</>}</span>
          </div>
        </div>

        <div style={{ marginTop: 14, display: 'flex', gap: 8 }}>
          <Btn full variant="outline" size="md" onClick={() => go('compare')}>{t('see_comparison', lang)}</Btn>
          <Btn full size="md" onClick={() => go('map')}
            iconRight={<Ico name="chevR" size={14} color="#fff"/>}>{t('see_world_map', lang)}</Btn>
        </div>
      </div>

      <BottomTab active="bi" go={go} lang={lang}/>
    </Screen>
  );
}


// ----- TUNA (institucional style: vertical bars, seasonality focus) -----
function ScreenTuna({ go, lang }) {
  const s = SPECIES[1];
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const seasonality = [2.1, 2.4, 2.8, 3.1, 3.6, 3.2, 2.6, 2.3, 2.5, 2.9, 3.3, 3.7];

  return (
    <Screen bg="#F3F1E6">
      <BackHeader go={go}/>

      {/* hero — different style: navy bg with subtle illustration */}
      <div style={{
        margin: '0 18px 14px', borderRadius: 22, overflow: 'hidden', position: 'relative',
        background: '#001D35', height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.35 }}>
          <WaveDecoration position="top" height={120} dark/>
        </div>
        <img src={asset(s.illust)} alt="" style={{
          width: '90%', maxHeight: 200, objectFit: 'contain',
          mixBlendMode: 'screen', opacity: 0.95,
        }}/>
        <span style={{
          position: 'absolute', top: 14, left: 14,
          padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.18)',
          color: '#fff', fontFamily: 'Poppins', fontSize: 10, fontWeight: 700,
          letterSpacing: '0.08em', backdropFilter: 'blur(8px)',
        }}>{t('more_details', lang).toUpperCase()}</span>
      </div>

      <div style={{ padding: '0 18px' }}>
        <h1 style={{
          margin: 0, fontFamily: 'Poppins', fontWeight: 700, fontSize: 32, lineHeight: 1.05,
          letterSpacing: '-0.03em', color: '#001D35',
        }}>{s[lang]} <span style={{ color: '#009E7F' }}>yellowfin.</span></h1>
        <span style={{
          display: 'block', width: 48, height: 4, borderRadius: 2,
          background: '#FFC72C', margin: '10px 0',
        }}/>
        <p style={{
          margin: 0, fontFamily: 'Inter', fontStyle: 'italic', fontSize: 13, color: '#6B7280',
        }}>{s.sci}</p>

        {/* KPIs */}
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <KpiTile label={t('avg_price', lang)} value={`US$ ${s.price.toFixed(2)}`} unit={t('per_kg', lang)} delta={+8.3}/>
          <KpiTile label={t('volume', lang)}    value={s.vol.toFixed(1)} unit={t('thousand_t', lang)} delta={s.yoy}/>
        </div>

        {/* Seasonality bars */}
        <div style={{
          marginTop: 14, background: '#fff', borderRadius: 20, padding: 14,
          border: '1px solid rgba(0,29,53,0.04)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ margin: 0, fontFamily: 'Poppins', fontSize: 14, fontWeight: 700, color: '#001D35', letterSpacing: '-0.02em' }}>
                {t('seasonality', lang)}
              </h3>
              <p style={{ margin: '2px 0 0', fontFamily: 'Inter', fontSize: 11, color: '#6B7280' }}>
                {lang === 'pt' ? 'Capturas mensais · 2025-2026' : 'Monthly catches · 2025-2026'}
              </p>
            </div>
            <span style={{
              padding: '3px 8px', borderRadius: 999, background: 'rgba(0,158,127,0.12)',
              color: '#009E7F', fontFamily: 'Inter', fontSize: 11, fontWeight: 700,
            }}>+14,5% YoY</span>
          </div>
          <div style={{ marginTop: 14 }}>
            <BarChart values={seasonality} labels={(lang === 'pt' ? months : monthsEn)} highlight={4}
              width={306} height={150} color="#004E7C"/>
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 14, marginTop: 8,
            fontFamily: 'Inter', fontSize: 11, color: '#6B7280',
          }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#004E7C' }}/>
              {lang === 'pt' ? 'Mês padrão' : 'Avg. month'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#FFC72C' }}/>
              {lang === 'pt' ? 'Pico de safra' : 'Peak season'}
            </span>
          </div>
        </div>

        {/* Capture zones */}
        <div style={{
          marginTop: 14, background: '#fff', borderRadius: 20, padding: 14,
          border: '1px solid rgba(0,29,53,0.04)',
        }}>
          <h3 style={{ margin: '0 0 12px', fontFamily: 'Poppins', fontSize: 14, fontWeight: 700, color: '#001D35', letterSpacing: '-0.02em' }}>
            {lang === 'pt' ? 'Zonas de captura · % do total' : 'Capture zones · % of total'}
          </h3>
          <HBars width={290} rows={[
            { label: lang === 'pt' ? 'Atlântico Sul'     : 'South Atlantic',  v: 48, display: '48%', color: '#009E7F' },
            { label: lang === 'pt' ? 'Atlântico Tropical': 'Tropical Atl.',   v: 31, display: '31%', color: '#66CDAA' },
            { label: lang === 'pt' ? 'Pacífico'          : 'Pacific',         v: 12, display: '12%', color: '#004E7C' },
            { label: lang === 'pt' ? 'Outros'            : 'Other',           v:  9, display:  '9%', color: '#C3C7CC' },
          ]}/>
        </div>

        <div style={{ marginTop: 14, display: 'flex', gap: 8 }}>
          <Btn full variant="outline" size="md" onClick={() => go('compare')}>{t('see_comparison', lang)}</Btn>
          <Btn full size="md" onClick={() => go('map')}
            iconRight={<Ico name="chevR" size={14} color="#fff"/>}>{t('see_world_map', lang)}</Btn>
        </div>
      </div>

      <BottomTab active="bi" go={go} lang={lang}/>
    </Screen>
  );
}


// ----- COMPARE -----
function ScreenCompare({ go, lang }) {
  const selected = ['tilapia', 'tuna', 'shrimp'];
  const sel = selected.map((id) => SPECIES.find((s) => s.id === id));
  // Grouped: vol vs avg-price * 5 (so they fit similar scale)
  const monthsLabels = lang === 'pt' ? ['Jan', 'Fev', 'Mar', 'Abr', 'Mai'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May'];

  return (
    <Screen bg="#F3F1E6">
      <BackHeader go={go} title={t('compare_title', lang)} rightIcon="plus"/>

      <div style={{ padding: '0 18px' }}>
        <p style={{ margin: '-4px 0 14px', fontFamily: 'Inter', fontSize: 13, color: '#6B7280', textWrap: 'pretty' }}>
          {t('compare_sub', lang)}
        </p>

        {/* selected chips */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {sel.map((s) => (
            <div key={s.id} style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '5px 8px 5px 5px', borderRadius: 999,
              background: '#fff', border: `1.5px solid ${s.color}`,
              fontFamily: 'Inter', fontSize: 12, fontWeight: 600, color: '#001D35',
            }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: s.color }}/>
              {s[lang]}
              <Ico name="close" size={12} color="#A6AAB2"/>
            </div>
          ))}
          <button style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '5px 12px', borderRadius: 999,
            background: 'transparent', border: '1.5px dashed rgba(0,29,53,0.2)',
            fontFamily: 'Inter', fontSize: 12, fontWeight: 600, color: '#6B7280', cursor: 'pointer',
          }}>
            <Ico name="plus" size={12} color="#6B7280"/> {t('add_species', lang)}
          </button>
        </div>

        {/* Volume comparison: grouped vertical bars */}
        <div style={{
          background: '#fff', borderRadius: 20, padding: 14, border: '1px solid rgba(0,29,53,0.04)',
        }}>
          <h3 style={{ margin: 0, fontFamily: 'Poppins', fontSize: 14, fontWeight: 700, color: '#001D35', letterSpacing: '-0.02em' }}>
            {lang === 'pt' ? 'Volume exportado · 5 meses' : 'Export volume · 5 months'}
          </h3>
          <div style={{ marginTop: 12 }}>
            <GroupedBars
              groups={monthsLabels}
              series={sel.map((s, i) => ({
                color: s.color,
                values: [0.7, 0.8, 0.85, 0.95, 1.05].map((m) => +(s.vol * m * (0.2 + i * 0.04)).toFixed(1)),
              }))}
              width={304} height={170}/>
          </div>
          <div style={{ display: 'flex', gap: 14, marginTop: 10, flexWrap: 'wrap' }}>
            {sel.map((s) => (
              <span key={s.id} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                fontFamily: 'Inter', fontSize: 11, color: '#6B7280',
              }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: s.color }}/>{s[lang]}
              </span>
            ))}
          </div>
        </div>

        {/* Comparison table */}
        <div style={{
          marginTop: 14, background: '#fff', borderRadius: 20, padding: '14px 0 6px',
          border: '1px solid rgba(0,29,53,0.04)',
        }}>
          <h3 style={{ margin: '0 14px 10px', fontFamily: 'Poppins', fontSize: 14, fontWeight: 700, color: '#001D35', letterSpacing: '-0.02em' }}>
            {lang === 'pt' ? 'Indicadores' : 'Metrics'}
          </h3>
          {/* header */}
          <div style={{
            display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr 0.9fr',
            padding: '6px 14px', fontFamily: 'Inter', fontSize: 10,
            color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em',
            borderBottom: '1px solid rgba(0,29,53,0.06)',
          }}>
            <span>{t('species', lang)}</span>
            <span style={{ textAlign: 'right' }}>{t('avg_price', lang)}</span>
            <span style={{ textAlign: 'right' }}>{t('volume', lang)}</span>
            <span style={{ textAlign: 'right' }}>{t('yoy', lang)}</span>
          </div>
          {sel.map((s) => {
            const up = s.yoy > 0;
            return (
              <div key={s.id} style={{
                display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr 0.9fr',
                padding: '12px 14px', alignItems: 'center',
                borderBottom: '1px solid rgba(0,29,53,0.04)',
                fontFamily: 'Inter', fontSize: 12, color: '#001D35',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 999, background: s.color }}/>
                  <span style={{
                    fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>{s[lang]}</span>
                </div>
                <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                  US$ {s.price.toFixed(2)}
                </span>
                <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {s.vol.toFixed(1)}k
                </span>
                <span style={{
                  textAlign: 'right', fontWeight: 700,
                  color: up ? '#009E7F' : '#D7263D',
                }}>
                  {up ? '+' : ''}{s.yoy.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>

        <Btn full variant="outline" size="md" onClick={() => go('species-list')}
          >{lang === 'pt' ? 'Ver todas as espécies' : 'View all species'}</Btn>
      </div>

      <BottomTab active="bi" go={go} lang={lang}/>
    </Screen>
  );
}

// Grouped bars (used by Compare)
function GroupedBars({ groups, series, width, height }) {
  const allVals = series.flatMap((s) => s.values);
  const max = Math.max(...allVals);
  const padL = 8, padR = 8, padT = 12, padB = 24;
  const w = width - padL - padR;
  const h = height - padT - padB;
  const groupW = w / groups.length;
  const barCount = series.length;
  const innerGap = 3;
  const barW = Math.max(6, (groupW * 0.7 - innerGap * (barCount - 1)) / barCount);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <line x1={padL} y1={padT + h} x2={padL + w} y2={padT + h} stroke="rgba(0,29,53,0.08)"/>
      {[0.25, 0.5, 0.75].map((p) => (
        <line key={p} x1={padL} y1={padT + h * p} x2={padL + w} y2={padT + h * p}
          stroke="rgba(0,29,53,0.05)" strokeDasharray="2 4"/>
      ))}
      {groups.map((g, gi) => {
        const cx = padL + groupW * gi + groupW / 2;
        const startX = cx - ((barW * barCount + innerGap * (barCount - 1)) / 2);
        return (
          <g key={gi}>
            {series.map((s, si) => {
              const v = s.values[gi];
              const bh = (v / max) * h;
              const x = startX + si * (barW + innerGap);
              return <rect key={si} x={x} y={padT + h - bh} width={barW} height={bh} rx="2" fill={s.color}/>;
            })}
            <text x={cx} y={padT + h + 16}
              fontSize="10" fontFamily="Inter" fill="#6B7280" textAnchor="middle">{g}</text>
          </g>
        );
      })}
    </svg>
  );
}


// ----- WORLD MAP -----
function ScreenMap({ go, lang }) {
  const [filt, setFilt] = React.useState('all');
  return (
    <Screen bg="#F3F1E6">
      <BackHeader go={go} title={t('world_map', lang)}/>

      <div style={{ padding: '0 18px' }}>
        <p style={{ margin: '-4px 0 14px', fontFamily: 'Inter', fontSize: 13, color: '#6B7280', textWrap: 'pretty' }}>
          {t('world_sub', lang)}
        </p>

        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 8, marginBottom: 6 }}>
          {[['all', t('all', lang)], ...SPECIES.map((s) => [s.id, s[lang]])].map(([id, label]) => (
            <Chip key={id} active={filt === id} onClick={() => setFilt(id)}>{label}</Chip>
          ))}
        </div>

        {/* map card */}
        <div style={{
          background: 'linear-gradient(165deg, #FFFFFF 0%, #EAF7F1 100%)',
          borderRadius: 20, padding: 14, position: 'relative', overflow: 'hidden',
          border: '1px solid rgba(0,29,53,0.04)',
        }}>
          <div style={{ position: 'relative' }}>
            <img src={asset('assets/illust-world-map.webp')} alt=""
              style={{ width: '100%', height: 'auto', display: 'block' }}/>

            {/* overlay dots with numbers */}
            <Pin top={48} left={42}  color="#009E7F" value="412M" label="USA"/>
            <Pin top={32} left={68}  color="#004E7C" value="286M" label="EU"/>
            <Pin top={48} left={80}  color="#FFC72C" value="308M" label="CN"/>
            <Pin top={56} left={86}  color="#FF7A1A" value="178M" label="JP"/>
            <Pin top={62} left={72}  color="#66CDAA" value=" 98M" label="AE"/>
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginTop: 8, padding: '0 4px', fontFamily: 'Inter', fontSize: 11, color: '#6B7280',
          }}>
            <span>{lang === 'pt' ? 'Valor exportado · maio 2026' : 'Export value · May 2026'}</span>
            <span style={{ fontWeight: 600, color: '#009E7F' }}>US$ 1,28 bi</span>
          </div>
        </div>

        {/* legend ranked */}
        <div style={{
          marginTop: 14, background: '#fff', borderRadius: 20, padding: 14,
          border: '1px solid rgba(0,29,53,0.04)',
        }}>
          <h3 style={{ margin: '0 0 12px', fontFamily: 'Poppins', fontSize: 14, fontWeight: 700, color: '#001D35', letterSpacing: '-0.02em' }}>
            {t('top_destinations', lang)}
          </h3>
          <HBars width={290} rows={[
            { label: '🇺🇸 Estados Unidos',  v: 412, display: 'US$ 412M', color: '#009E7F' },
            { label: '🇨🇳 China',            v: 308, display: 'US$ 308M', color: '#FFC72C' },
            { label: '🇪🇺 União Europeia',   v: 286, display: 'US$ 286M', color: '#004E7C' },
            { label: '🇯🇵 Japão',            v: 178, display: 'US$ 178M', color: '#FF7A1A' },
            { label: '🇦🇪 Emirados Árabes',  v:  98, display: 'US$  98M', color: '#66CDAA' },
            { label: '🇰🇷 Coreia do Sul',    v:  74, display: 'US$  74M', color: '#33B196' },
          ]}/>
        </div>

        <Btn full variant="outline" size="md" onClick={() => go('bi')}
          icon={<Ico name="download" size={16} color="#009E7F"/>}>
          {lang === 'pt' ? 'Baixar relatório completo' : 'Download full report'}
        </Btn>
      </div>

      <BottomTab active="bi" go={go} lang={lang}/>
    </Screen>
  );
}

function Pin({ top, left, color, value, label }) {
  return (
    <div style={{
      position: 'absolute', top: `${top}%`, left: `${left}%`, transform: 'translate(-50%, -50%)',
      display: 'flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{
        width: 12, height: 12, borderRadius: 999, background: color,
        boxShadow: `0 0 0 4px ${color}30, 0 1px 3px rgba(0,29,53,0.2)`,
      }}/>
      <span style={{
        background: '#fff', borderRadius: 8, padding: '3px 7px',
        fontFamily: 'Poppins', fontWeight: 700, fontSize: 10, color: '#001D35',
        boxShadow: '0 1px 3px rgba(0,29,53,0.15)', letterSpacing: '-0.01em',
        whiteSpace: 'nowrap',
      }}>{label} · {value}</span>
    </div>
  );
}

Object.assign(window, { ScreenBI, ScreenSpeciesList, ScreenTilapia, ScreenTuna, ScreenCompare, ScreenMap });
