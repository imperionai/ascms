// src/types/global.d.ts

export {}

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production' | 'test'
      NEXT_PUBLIC_APP_URL: string
      APP_NAME: string
      DATABASE_URL: string
      JWT_ACCESS_SECRET: string
      JWT_REFRESH_SECRET: string
      JWT_ACCESS_EXPIRES_IN: string
      JWT_REFRESH_EXPIRES_IN: string
      RAZORPAY_KEY_ID: string
      RAZORPAY_KEY_SECRET: string
      NEXT_PUBLIC_RAZORPAY_KEY_ID: string
      WHATSAPP_API_VERSION: string
      WHATSAPP_PHONE_NUMBER_ID: string
      WHATSAPP_ACCESS_TOKEN: string
      WHATSAPP_BUSINESS_ACCOUNT_ID: string
      CRON_SECRET: string
      MAINTENANCE_MODE: string
      RECEIPT_NUMBER_PREFIX: string
      BLOB_READ_WRITE_TOKEN: string
    }
  }
}
