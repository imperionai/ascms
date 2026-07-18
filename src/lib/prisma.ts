// src/lib/prisma.ts
// Prisma client singleton, backed by @prisma/adapter-pg — uses node-postgres's
// connection pool instead of Prisma's default connection handling. Required
// for Vercel serverless: without a proper pool, concurrent function
// invocations can each open their own DB connections and exhaust Postgres's
// connection limit under real traffic. The singleton pattern below still
// prevents multiple instances during local dev hot-reload, same as before.

import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const adapter = new PrismaPg(pool)

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma