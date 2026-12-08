# Monitoramento do Desdobramento Estratégico (DDE 2026–2027) — PMMS

Aplicação web institucional para acompanhamento e inserção manual dos objetivos, iniciativas, indicadores e metas estabelecidos na **Portaria Normativa Nº 002/GABCMTG/2025, de 30 de dezembro de 2025** (publicada no BCG Nº 241, de 31/12/2025) da **Polícia Militar do Estado de Mato Grosso do Sul (PMMS)**.

## Escopo Modelado

- **18 Objetivos Estratégicos (OE 1 a OE 18)** agrupados nos 4 eixos do BSC (Sociedade, Processos Internos, Pessoas/Ensino e Orçamento/Finanças)
- **41 Iniciativas Estratégicas (IE)** vinculadas a cada OE
- **35 Indicadores de Desempenho** com motor automático de cálculo para todas as regras da Portaria:
  - Teto máximo (`Menor que X`)
  - Meta percentual (`>= X%`)
  - Meta absoluta mínima (`>= X`)
  - Aumento percentual sobre Linha de Base 2025 (`+5%`, `+7%`, `+10%`, `+15%`), incluindo sub-métricas independentes no IND 5.1 (*Seguidores*, *Contas alcançadas* e *Compartilhamentos*)
  - Redução percentual sobre Linha de Base 2025 (`-10%`, `-5%`)

## Menus do Sistema

1. **Dashboard (`/`)**: KPIs executivos, gráficos por Perspectiva BSC, distribuição de status, curva de evolução no biênio, matriz filtrável dos 18 OEs e painel detalhado por indicador.
2. **Inserção Manual (`/insercao`)**:
   - *Modo Guiado por Objetivo*: edição de Linha de Base 2025 com cálculo em tempo real da Meta 2027, lançamento por trimestre ou mês e calculadoras auxiliares (numerador/denominador, horas/minutos, consumo/efetivo e R$).
   - *Modo em Lote (Planilha)*: atualização rápida de todos os 35 indicadores de um período em uma única tabela.
3. **Portaria e Fontes (`/fontes`)**: Ficha normativa, exportação de relatório CSV (Excel PT-BR), backup/restauração JSON e mapeamento editável de setores responsáveis e futuras integrações de bases de dados.

## Stack Tecnológica

- **Next.js 15 (App Router)** + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Recharts** + **Lucide React**
- Arquitetura desacoplada de dados (`src/lib/data/repository.ts`), operando inicialmente em modo manual (`localStorage`) e pronta para plugar bases institucionais (PostgreSQL/Supabase, SQL Server, APIs ou planilhas).

## Execução Local

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.
