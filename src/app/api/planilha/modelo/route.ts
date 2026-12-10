import { NextRequest, NextResponse } from 'next/server';
import {
  buildBatchTemplateWorkbook,
  type BuildTemplateOptions,
} from '@/lib/excel/dde-workbook';

export const runtime = 'nodejs';

function buildDownloadHeaders(period: string, cycleName?: string): HeadersInit {
  const safePeriod = period.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeCycle = (cycleName || 'DDE_2026_2027')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const filename = `PMMS_${safeCycle}_Insercao_Lote_${safePeriod || 'Modelo'}.xlsx`;
  return {
    'Content-Type':
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
  };
}

export async function GET(request: NextRequest) {
  const period =
    request.nextUrl.searchParams.get('periodo')?.trim() || '2026-Q4';
  const cycleName = request.nextUrl.searchParams.get('ciclo')?.trim();
  const buffer = await buildBatchTemplateWorkbook({
    defaultPeriod: period,
    cycleName,
  });
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: buildDownloadHeaders(period, cycleName),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as BuildTemplateOptions;
    const period = body.defaultPeriod?.trim() || '2026-Q4';
    const buffer = await buildBatchTemplateWorkbook({
      defaultPeriod: period,
      cycleName: body.cycleName,
      baselineYear: body.baselineYear,
      endYear: body.endYear,
      periodCodes: body.periodCodes,
      onlyIndicatorIds: body.onlyIndicatorIds,
      baselines: body.baselines,
      baselineSubMetrics: body.baselineSubMetrics,
      responsibles: body.responsibles,
      prefillValues: body.prefillValues,
      prefillSubValues: body.prefillSubValues,
      prefillNotes: body.prefillNotes,
    });
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: buildDownloadHeaders(period, body.cycleName),
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Erro ao gerar planilha .xlsx.';
    return NextResponse.json({ ok: false, error: msg }, { status: 400 });
  }
}
