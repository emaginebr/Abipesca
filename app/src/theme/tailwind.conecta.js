/**
 * ABIPESCA Conecta — Tailwind theme extension.
 * Source: design/prototipo-conecta/tokens/tokens.json + styles/colors_and_type.css (--abi-*).
 * All keys carry the `conecta-` prefix (classes like `bg-conecta-verde`, `font-conecta-display`).
 *
 * Accessibility: `conecta-verde-texto` (#00866C) and `conecta-cinza-texto` (#5F6673) are darker
 * variants used for small text and button fills so contrast stays >= 4.5:1 on white/bege.
 */
export default {
  colors: {
    'conecta-verde': '#009E7F',
    'conecta-verde-texto': '#00866C',
    'conecta-verde-escuro': '#007A63',
    'conecta-verde-claro': '#66CDAA',
    'conecta-verde-80': '#33B196',
    'conecta-verde-60': '#66C5AC',
    'conecta-verde-40': '#99D8C2',
    'conecta-verde-20': '#CCEBD9',
    'conecta-amarelo': '#FFC72C',
    'conecta-amarelo-claro': '#FFE8B5',
    'conecta-amarelo-fundo': '#FDF4E0',
    'conecta-amarelo-20': '#FFF3D5',
    'conecta-bege': '#F3F1E6',
    'conecta-bege-escuro': '#E7E3D0',
    'conecta-mint': '#EAF7F1',
    'conecta-azul': '#004E7C',
    'conecta-azul-20': '#CCD9E2',
    'conecta-marinho': '#001D35',
    'conecta-marinho-2': '#003A5C',
    'conecta-cinza': '#6B7280',
    'conecta-cinza-texto': '#5F6673',
    'conecta-cinza-60': '#A6AAB2',
    'conecta-cinza-claro': '#E5E7EB',
    'conecta-divider': '#EEF1F0',
    'conecta-danger': '#D7263D',
    'conecta-warning': '#F4B400',
    'conecta-info': '#004E7C',
  },
  fontFamily: {
    'conecta-display': ['Poppins', 'system-ui', 'sans-serif'],
    'conecta-body': ['Inter', 'system-ui', 'sans-serif'],
  },
  letterSpacing: {
    'conecta-display': '-0.03em',
    'conecta-title': '-0.02em',
    'conecta-body': '-0.005em',
    'conecta-eyebrow': '0.08em',
  },
  borderRadius: {
    'conecta-xs': '6px',
    'conecta-sm': '10px',
    'conecta-md': '14px',
    'conecta-card': '16px',
    'conecta-lg': '20px',
    'conecta-xl': '28px',
  },
  boxShadow: {
    'conecta-1': '0 1px 2px rgba(0, 29, 53, 0.04), 0 1px 3px rgba(0, 29, 53, 0.06)',
    'conecta-2': '0 4px 12px rgba(0, 29, 53, 0.06), 0 2px 4px rgba(0, 29, 53, 0.04)',
    'conecta-3': '0 14px 32px rgba(0, 29, 53, 0.10), 0 4px 10px rgba(0, 29, 53, 0.05)',
    'conecta-focus': '0 0 0 4px rgba(0, 158, 127, 0.22)',
  },
  transitionTimingFunction: {
    conecta: 'cubic-bezier(.2,.7,.2,1)',
  },
  maxWidth: {
    'conecta-column': '520px',
  },
  keyframes: {
    'conecta-load': {
      '0%': { transform: 'translateX(-100%)' },
      '100%': { transform: 'translateX(145%)' },
    },
    'conecta-rise': {
      '0%': { opacity: '0', transform: 'translateY(8px)' },
      '100%': { opacity: '1', transform: 'translateY(0)' },
    },
  },
  animation: {
    'conecta-load': 'conecta-load 1.8s linear infinite',
    'conecta-rise': 'conecta-rise 420ms cubic-bezier(.2,.7,.2,1) both',
  },
};
