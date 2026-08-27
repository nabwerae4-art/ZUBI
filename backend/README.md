# ZUBI Online API

## Local
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm start

API: http://localhost:10000

## Render
Build: `npm install && npx prisma generate`
Start: `npx prisma migrate deploy && node src/server.js`
Environment: DATABASE_URL, JWT_SECRET, CORS_ORIGIN, PORT=10000
Use a Render PostgreSQL database for DATABASE_URL.
