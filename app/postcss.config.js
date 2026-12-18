// PostCSS for the Conecta app. vite.config.ts also sets the same plugins inline (with the explicit
// tailwind.config.js path) so the build works from any working directory.
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
