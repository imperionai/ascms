import { listSportsService } from '@/lib/sports/sport.service'
import { successResponse } from '@/lib/response'
import { handleApiError } from '@/lib/errors'

const PUBLIC_SPORTS_LIMIT = 100 // generous ceiling for a dropdown; no pagination UI on the public form

export async function GET() {
  try {
    const result = await listSportsService({ page: 1, limit: PUBLIC_SPORTS_LIMIT, isActive: true })
    const sports = result.sports.map((sport) => ({ id: sport.id, name: sport.name }))
    return successResponse(sports, 'Sports retrieved successfully')
  } catch (error) {
    return handleApiError(error)
  }
}