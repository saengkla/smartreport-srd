# ===========================================
# STAGE 1: Build (npm run build ได้ไฟล์ static ออกมาในโฟลเดอร์ dist)
# ===========================================
FROM node:20-alpine AS build
WORKDIR /app
COPY web/package.json web/package-lock.json* ./
RUN npm install --legacy-peer-deps
COPY web/ ./
RUN npm run build

# ===========================================
# STAGE 2: Production (เอาไฟล์ static ไปเสิร์ฟด้วย Nginx)
# ===========================================
FROM nginx:1.27-alpine AS production
COPY --from=build /app/dist /usr/share/nginx/html
COPY web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
