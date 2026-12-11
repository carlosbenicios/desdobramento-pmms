import type { OfficialPdfPayload } from './official-pdf';

export async function downloadOfficialPdf(
  payload: OfficialPdfPayload
): Promise<void> {
  const response = await fetch('/api/pdf/documento', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error('Falha ao gerar o PDF oficial no servidor.');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = payload.filename || `${payload.docCode}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}
