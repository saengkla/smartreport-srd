# ===========================================
# STAGE 1: ติดตั้ง dependencies
# ===========================================
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache openssl
COPY apps/api/package.json apps/api/package-lock.json* ./
RUN npm install

# ===========================================
# STAGE 2: Build (compile TypeScript + generate Prisma Client)
# ===========================================
FROM deps AS build
WORKDIR /app
COPY apps/api/ ./
RUN npx prisma generate
RUN npm run build

# ===========================================
# STAGE 3: Production (image จริงที่ใช้รัน ขนาดเล็ก ไม่มี source code/dev tools)
# ===========================================
FROM node:20-alpine AS production
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production

COPY apps/api/package.json apps/api/package-lock.json* ./
RUN npm install --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma

EXPOSE 4000

# ก่อนรัน server จะรัน migration ให้ database ล่าสุดทุกครั้งที่ container start
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
