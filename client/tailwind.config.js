/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#0F172A', // Deep Navy
          900: '#111827', // Sidebar Navy
        },
        brand: {
          indigo: '#6366F1', // Primary Indigo
          blue: '#3B82F6',   // Electric Blue
          purple: '#A855F7', // AI Accent Purple
        },
        status: {
          success: '#10B981',
          warning: '#F59E0B',
          critical: '#EF4444',
        },
        surface: {
          light: '#F8FAFC',
          white: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['Inter', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
