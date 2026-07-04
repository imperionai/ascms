// src/components/reports/BatchReportFilters.tsx
//
// Filter bar for the Batch Report: type (sort mode) selector, plus optional
// sport and coach selects. Mirrors BatchesFilters' conventions -- sport
// options sourced via useSports, coach options via useCoaches, both fetched
// once at a generous limit (same SPORT_OPTIONS_LIMIT convention as
// BatchesFilters). Unlike BatchesFilters, there is no free-text search
// field here (batchReportSchema has no `search` param), so no debounce is
// needed -- every control fires its onChange callback immediately.
//
// sportId/coachId are optional filters applied regardless of `type` (see
// getBatchReport -- type only changes sort order); both selects can be
// combined with any type value.

'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSports } from '@/hooks/useSports';
import { useCoaches } from '@/hooks/useCoaches';
import type { BatchReportType } from '@/frontend/types/report';

const OPTIONS_LIMIT = 100;

const TYPE_LABELS: Record<BatchReportType, string> = {
  occupancy: 'By Occupancy',
  coach: 'By Coach',
  sport: 'By Sport',
};

/** Sentinels for "no filter" -- Select can't carry an undefined value. */
const ALL_SPORTS = 'ALL' as const;
const ALL_COACHES = 'ALL' as const;

interface BatchReportFiltersProps {
  type: BatchReportType;
  sportId: number | undefined;
  coachId: number | undefined;
  onTypeChange: (type: BatchReportType) => void;
  onSportChange: (sportId: number | undefined) => void;
  onCoachChange: (coachId: number | undefined) => void;
}

export function BatchReportFilters({
  type,
  sportId,
  coachId,
  onTypeChange,
  onSportChange,
  onCoachChange,
}: BatchReportFiltersProps) {
  const { data: sportsData } = useSports({ limit: OPTIONS_LIMIT });
  const sportOptions = sportsData?.sports ?? [];

  const { data: coachesData } = useCoaches({ limit: OPTIONS_LIMIT });
  const coachOptions = coachesData?.coaches ?? [];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Select value={type} onValueChange={(value) => onTypeChange(value as BatchReportType)}>
        <SelectTrigger className="sm:w-40" aria-label="Sort by">
          <SelectValue placeholder="Sort by" />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(TYPE_LABELS) as BatchReportType[]).map((option) => (
            <SelectItem key={option} value={option}>
              {TYPE_LABELS[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={sportId !== undefined ? String(sportId) : ALL_SPORTS}
        onValueChange={(value) =>
          onSportChange(value && value !== ALL_SPORTS ? Number(value) : undefined)
        }
      >
        <SelectTrigger className="sm:w-44" aria-label="Filter by sport">
          <SelectValue placeholder="All sports" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_SPORTS}>All sports</SelectItem>
          {sportOptions.map((sport) => (
            <SelectItem key={sport.id} value={String(sport.id)}>
              {sport.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={coachId !== undefined ? String(coachId) : ALL_COACHES}
        onValueChange={(value) =>
          onCoachChange(value && value !== ALL_COACHES ? Number(value) : undefined)
        }
      >
        <SelectTrigger className="sm:w-44" aria-label="Filter by coach">
          <SelectValue placeholder="All coaches" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_COACHES}>All coaches</SelectItem>
          {coachOptions.map((coach) => (
            <SelectItem key={coach.id} value={String(coach.id)}>
              {coach.fullName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}