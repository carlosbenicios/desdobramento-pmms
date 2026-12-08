import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { StrategicDataProvider } from '@/components/providers/StrategicDataProvider';
import { AppShell } from '@/components/layout/AppShell';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Monitoramento DDE 2026–2027 | PMMS — Portaria Nº 002/GABCMTG/2025',
  description:
    'Ferramenta institucional de acompanhamento e inserção de indicadores do Desdobramento Estratégico (DDE 2026-2027) da Polícia Militar de Mato Grosso do Sul.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="font-sans antialiased bg-[#f3f5f9] text-slate-900">
        <StrategicDataProvider>
          <AppShell>{children}</AppShell>
        </StrategicDataProvider>
      </body>
    </html>
  );
}
