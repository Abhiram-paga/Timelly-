# Production Deployment Guide

## Prerequisites
- Node.js 18+
- PostgreSQL database (e.g., on Railway, Vercel Postgres, or AWS RDS)
- Cloud storage for uploads (e.g., AWS S3, Cloudinary) - optional, can use local for small scale

## 1. Environment Setup
Create `.env` file:
```env
DATABASE_URL="postgresql://username:password@host:port/database"
JWT_SECRET="your-very-strong-random-secret-here"
```

## 2. Schema Update
Change `prisma/schema.prisma` datasource to:
```
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Then run:
```bash
npx prisma generate
npx prisma db push
npm run seed
```

## 3. Build and Deploy
### Vercel (Recommended)
1. Push to GitHub
2. Connect to Vercel
3. Set environment variables in Vercel dashboard
4. Deploy

### Railway
1. Connect GitHub repo
2. Add PostgreSQL plugin
3. Set DATABASE_URL
4. Deploy

### Manual Server
```bash
npm run build
npm start
```

## 4. Production Notes
- Change JWT_SECRET to strong random value
- Use HTTPS
- Set secure cookie flags
- Implement rate limiting
- Add monitoring/logging
- For uploads, configure cloud storage in `next.config.mjs`

## 5. Scaling Considerations
- Use connection pooling for PostgreSQL
- Add Redis for sessions if needed (but not required)
- Horizontal scaling: ensure stateless design