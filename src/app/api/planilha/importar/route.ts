import { NextRequest, NextResponse } from 'next/server';
import { parseBatchWorkbook } from '@/lib/excel/dde-workbook';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: 'Nenhum arquivo .xlsx enviado.' },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.xlsx')) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Formato não suportado. Envie uma planilha Excel no formato .xlsx.',
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const parsed = await parseBatchWorkbook(arrayBuffer);

    return NextResponse.json({ ok: true, result: parsed });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : 'Não foi possível ler a planilha .xlsx enviada.';
    return NextResponse.json({ ok: false, error: msg }, { status: 400 });
  }
}
