import conectaTheme from './src/theme/tailwind.conecta.js';

/**
 * Tailwind for the ABIPESCA Conecta app (/app). Independent from the backoffice's tailwind.config.js;
 * every token uses the `conecta-` prefix so it never collides with the backoffice's `brand-*`.
 * @type {import('tailwindcss').Config}
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: conectaTheme,
  },
  plugins: [],
};
