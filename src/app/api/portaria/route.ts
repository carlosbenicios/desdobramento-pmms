import { NextResponse } from 'next/server';
import {
  ALL_INDICATORS,
  PORTARIA_METADATA,
  STRATEGIC_OBJECTIVES,
  TOTAL_INITIATIVES_COUNT,
} from '@/lib/domain/portaria-002-2025';

export async function GET() {
  return NextResponse.json({
    portaria: PORTARIA_METADATA,
    counts: {
      objectives: STRATEGIC_OBJECTIVES.length,
      initiatives: TOTAL_INITIATIVES_COUNT,
      indicators: ALL_INDICATORS.length,
    },
    dataMode: 'manual',
    objectives: STRATEGIC_OBJECTIVES,
  });
}
