// src/app/api/admin/fees/generate/route.ts
// POST /api/admin/fees/generate — trigger monthly fee generation for all eligible students
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in fee.service.ts.

import { NextRequest } from 'next/server'
import { generateFeeSchema } from '@/lib/validators/fee'
import { generateFeesService } from '@/lib/fee/fee.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

// ── POST /api/admin/fees/generate ───────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    // 1. Extract admin user ID — set by middleware after JWT verification
    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    // 2. Parse body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new AppError('Invalid JSON body', 400, 'VALIDATION_ERROR')
    }

    // 3. Validate body
    const parsed = generateFeeSchema.safeParse(body)
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 4. Call service
    //    — throws NOT_FOUND (404) if no eligible students found
    const result = await generateFeesService(parsed.data, adminUserId)

    // 5. Return result — all fields are primitives, no Decimal serialization needed
    return successResponse(
      {
        month:     result.month,
        year:      result.year,
        generated: result.generated,
        skipped:   result.skipped,
        total:     result.total,
      },
      `Fee generation complete. ${result.generated} record(s) created, ${result.skipped} skipped.`
    )

  } catch (error) {
    return handleApiError(error)
  }
}