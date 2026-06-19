import axios from 'axios';

const api = axios.create({
  // ใช้ path แบบ relative '/api' แทน hardcode 'http://localhost:4000/api'
  // เบราว์เซอร์จะยิงไปที่ origin เดียวกับหน้าเว็บเสมอ (เช่น http://<server-ip>:8080/api/...)
  // จากนั้น nginx (ดู web/nginx.conf) จะ proxy ต่อไปยัง container smart-api:4000 ให้เอง
  // วิธีนี้ใช้ได้ทั้งตอน dev บนเครื่องตัวเอง และตอน deploy ขึ้นเซิร์ฟเวอร์จริงโดยไม่ต้องแก้โค้ด
  baseURL: '/api',
});

// ดักจับเพื่อใส่ Token (ใช้ชื่อ accessToken ตามใน Login.tsx)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
