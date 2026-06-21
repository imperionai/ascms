// prisma/seed.ts
// Seeds the database with required initial data:
// 1. System settings defaults (including maintenance_mode)
// 2. Initial admin account

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // ── Settings defaults ─────────────────────────────────────────────────
  const settingsDefaults = [
    {
      key: 'maintenance_mode',
      value: 'false',
      description: 'Set to true to enable maintenance mode across all portals',
    },
    {
      key: 'club_name',
      value: 'Arjuna Sports Club',
      description: 'Club display name used in receipts and communications',
    },
    {
      key: 'club_phone',
      value: '',
      description: 'Club contact phone number',
    },
    {
      key: 'club_email',
      value: '',
      description: 'Club contact email address',
    },
    {
      key: 'club_address',
      value: '',
      description: 'Club physical address for receipts',
    },
  ]

  for (const setting of settingsDefaults) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    })
  }
  console.log('✅ Settings seeded')

  // ── Initial admin account ─────────────────────────────────────────────
  const adminExists = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
  })

  if (!adminExists) {
    const passwordHash = await bcrypt.hash('Admin@123456', 12)
    await prisma.user.create({
      data: {
        username: 'admin',
        email: 'admin@arjunasportsclub.com',
        passwordHash,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    })
    console.log('✅ Initial admin account created')
    console.log('   Username: admin')
    console.log('   Password: Admin@123456')
    console.log('   ⚠️  CHANGE THIS PASSWORD IMMEDIATELY AFTER FIRST LOGIN')
  } else {
    console.log('ℹ️  Admin already exists — skipping admin creation')
  }

  console.log('🌱 Seed complete')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })