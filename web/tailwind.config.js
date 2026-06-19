/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // สำคัญมาก: เพื่อให้ Tailwind ตรวจจับคลาสในไฟล์ Login.tsx และ App.tsx
  ],
  theme: {
    extend: {
      colors: {
        // เพิ่มสีพิเศษสำหรับระบบ Smart Report
        'smart-green': '#006666',
        'smart-green-dark': '#004d4d',
        'smart-bg': '#f4f7f6',
        'smart-border': '#e2e8f0',
      },
      fontFamily: {
        sans: ['Inter', 'Sarabun', 'sans-serif'], // เพิ่ม Sarabun สำหรับภาษาไทยที่สวยงาม
      },
    },
  },
  plugins: [],
}