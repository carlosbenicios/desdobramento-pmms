import { NextRequest, NextResponse } from 'next/server';
import {
  generateOfficialPdfBuffer,
  type OfficialPdfPayload,
} from '@/lib/pdf/official-pdf';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as OfficialPdfPayload;
    if (!payload || !payload.title || !payload.docCode) {
      return NextResponse.json(
        { ok: false, error: 'Dados insuficientes para emissão do PDF oficial.' },
        { status: 400 }
      );
    }

    const buffer = await generateOfficialPdfBuffer(payload);
    const safeName = (payload.filename || `${payload.docCode}.pdf`)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/_+/g, '_');

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Erro ao gerar PDF oficial.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
