import { NextRequest } from 'next/server'
import { listBatchesService } from '@/lib/batch/batch.service'
import { successResponse, errorResponse } from '@/lib/response'
import { handleApiError } from '@/lib/errors'

const PUBLIC_BATCHES_LIMIT = 100 // generous ceiling for a dropdown; no pagination UI on the public form

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const sportIdParam = searchParams.get('sportId')

    if (!sportIdParam || !/^\d+$/.test(sportIdParam)) {
      return errorResponse('sportId is required and must be a positive integer', 400)
    }

    const sportId = parseInt(sportIdParam, 10)

    const result = await listBatchesService({
      page: 1,
      limit: PUBLIC_BATCHES_LIMIT,
      isActive: true,
      sportId,
    })

    const batches = result.batches.map((batch) => ({
      id: batch.id,
      name: batch.name,
      schedule: batch.schedule,
      monthlyFee: batch.monthlyFee.toString(),
      maxCapacity: batch.maxCapacity,
      currentCount: batch.currentCount,
    }))

    return successResponse(batches, 'Batches retrieved successfully')
  } catch (error) {
    return handleApiError(error)
  }
}