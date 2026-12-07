import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        neonRed: '#ff1e38',
        neonBlue: '#00d4ff',
        darkBg: '#0a0a0d',
        cardBg: '#14141a',
      },
    },
  },
  plugins: [],
};
export default config;
