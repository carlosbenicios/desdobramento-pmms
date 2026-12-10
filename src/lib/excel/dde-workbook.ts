import ExcelJS from 'exceljs';
import {
  ALL_INDICATORS,
  INDICATOR_MAP,
  PERSPECTIVE_META,
  REFERENCE_PERIODS,
  STRATEGIC_OBJECTIVES,
} from '@/lib/domain/portaria-002-2025';
import { requiresBaseline } from '@/lib/domain/calculations';
import type { IndicatorDefinition } from '@/lib/domain/types';

export interface BuildTemplateOptions {
  /** Default period pre-filled in column H, e.g. '2026-Q4' */
  defaultPeriod?: string;
  /** Optional strategic cycle display name, e.g. 'DDE 2026–2027' */
  cycleName?: string;
  /** Optional baseline reference year, e.g. 2025 */
  baselineYear?: number;
  /** Optional cycle end year, e.g. 2027 */
  endYear?: number;
  /** Optional list of period codes for Excel dropdown validation */
  periodCodes?: string[];
  /** Optional subset of indicator IDs (e.g. Pilot PoC scope) */
  onlyIndicatorIds?: string[];
  /** Optional existing baselines keyed by indicatorId */
  baselines?: Record<string, number | undefined>;
  /** Optional existing sub-metric baselines keyed by indicatorId -> subMetricId */
  baselineSubMetrics?: Record<string, Record<string, number> | undefined>;
  /** Optional existing responsible units keyed by indicatorId */
  responsibles?: Record<string, string | undefined>;
  /** Optional existing values for the selected period to prefill */
  prefillValues?: Record<string, number | undefined>;
  /** Optional existing sub-metric values for the selected period */
  prefillSubValues?: Record<string, Record<string, number> | undefined>;
  /** Optional notes keyed by indicatorId */
  prefillNotes?: Record<string, string | undefined>;
}

export interface ParsedBatchMeasurement {
  indicatorId: string;
  period: string;
  value: number | null;
  subMetricValues?: Record<string, number>;
  scope?: string;
  recordedBy?: string;
  notes?: string;
}

export interface ParsedBaselineUpdate {
  indicatorId: string;
  baselineValue?: number;
  baselineSubMetrics?: Record<string, number>;
}

export interface ParsedBatchWorkbookResult {
  measurements: ParsedBatchMeasurement[];
  baselineUpdates: ParsedBaselineUpdate[];
  responsibleUpdates: Array<{ indicatorId: string; responsibleUnit: string }>;
  summary: {
    sheetName: string;
    rowsScanned: number;
    measurementsCount: number;
    baselinesCount: number;
    skippedBlankRows: number;
    warnings: string[];
  };
}

interface TemplateRowSpec {
  rowKey: string;
  indicator: IndicatorDefinition;
  objectiveCode: string;
  perspectiveLabel: string;
  displayName: string;
  unit: string;
  subMetricId?: string;
}

function getNumberFormat(indicator: IndicatorDefinition): string {
  if (indicator.inputHelper === 'currency_brl') {
    return '"R$ "#,##0.00';
  }
  if (indicator.decimals === 0) return '#,##0';
  if (indicator.decimals === 1) return '#,##0.0';
  return '#,##0.00';
}

function buildRowSpecs(): TemplateRowSpec[] {
  const specs: TemplateRowSpec[] = [];
  for (const oe of STRATEGIC_OBJECTIVES) {
    const perspLabel = PERSPECTIVE_META[oe.perspective].shortLabel;
    for (const ind of oe.indicators) {
      if (ind.inputHelper === 'multi_metric' && ind.subMetrics) {
        for (const sm of ind.subMetrics) {
          specs.push({
            rowKey: `${ind.id}::${sm.id}`,
            indicator: ind,
            objectiveCode: oe.code,
            perspectiveLabel: perspLabel,
            displayName: `${ind.name} — [${sm.label}]`,
            unit: sm.unit,
            subMetricId: sm.id,
          });
        }
      } else {
        specs.push({
          rowKey: ind.id,
          indicator: ind,
          objectiveCode: oe.code,
          perspectiveLabel: perspLabel,
          displayName: ind.name,
          unit: ind.unit,
        });
      }
    }
  }
  return specs;
}

export async function buildBatchTemplateWorkbook(
  options: BuildTemplateOptions = {}
): Promise<Buffer> {
  const cycleName = options.cycleName?.trim() || 'DDE 2026–2027';
  const baselineYear = options.baselineYear ?? 2025;
  const endYear = options.endYear ?? 2027;
  const periodCodes =
    options.periodCodes && options.periodCodes.length > 0
      ? options.periodCodes
      : REFERENCE_PERIODS.map((p) => p.code);
  const defaultPeriod = options.defaultPeriod || periodCodes[0] || '2026-Q4';
  const isPilotFiltered =
    Array.isArray(options.onlyIndicatorIds) &&
    options.onlyIndicatorIds.length > 0;
  const allowedIndicatorIds = isPilotFiltered
    ? new Set(options.onlyIndicatorIds)
    : null;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = `PMMS — ${cycleName}`;
  workbook.created = new Date();
  workbook.modified = new Date();

  const navyDark = 'FF0B1F3A';
  const navyMid = 'FF102A4C';
  const goldTint = 'FFFEF3C7';
  const amberEdit = 'FFFFFBEB';
  const blueEdit = 'FFEFF6FF';
  const grayMuted = 'FFF1F5F9';
  const greenSoft = 'FFECFDF5';
  const borderThin = { style: 'thin' as const, color: { argb: 'FFCBD5E1' } };
  const borderEdit = { style: 'thin' as const, color: { argb: 'FF93C5FD' } };
  const borderAmber = { style: 'thin' as const, color: { argb: 'FFFCD34D' } };

  // =========================================================================
  // SHEET 1: Lançamento em Lote
  // =========================================================================
  const ws = workbook.addWorksheet('Lançamento em Lote', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 3 }],
  });

  ws.columns = [
    { key: 'code', width: 26 },
    { key: 'oe', width: 9 },
    { key: 'perspective', width: 19 },
    { key: 'name', width: 52 },
    { key: 'unit', width: 18 },
    { key: 'metaLabel', width: 32 },
    { key: 'responsible', width: 26 },
    { key: 'period', width: 14 },
    { key: 'baseline', width: 19 },
    { key: 'computedTarget', width: 19 },
    { key: 'value', width: 19 },
    { key: 'previewStatus', width: 18 },
    { key: 'scope', width: 26 },
    { key: 'recordedBy', width: 24 },
    { key: 'notes', width: 36 },
  ];

  // Row 1: Institutional Title
  ws.mergeCells('A1:O1');
  const titleCell = ws.getCell('A1');
  titleCell.value = `PMMS — PLANILHA DE INSERÇÃO EM LOTE • ${cycleName.toUpperCase()}${
    isPilotFiltered ? ' (RECORTE PILOTO PoC)' : ''
  }`;
  titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyDark } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 30;

  // Row 2: Guidance Strip
  ws.mergeCells('A2:O2');
  const subCell = ws.getCell('A2');
  subCell.value = `Preencha as colunas destacadas: Período (H), Linha de Base ${baselineYear} (I, células amarelas), Valor Apurado (K, células azuis) e colunas complementares (M–O). Não altere a coluna A (Código).`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF78350F' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: goldTint } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 22;

  // Row 3: Table Headers
  const headers = [
    'Código (Não alterar)',
    'OE',
    'Perspectiva',
    'Indicador / Métrica',
    'Unidade',
    `Meta ${endYear} (Referência)`,
    'Setor Responsável',
    'Período',
    `Linha de Base (${baselineYear})`,
    `Meta ${endYear} Calculada`,
    'Valor Apurado',
    'Avaliação Prévia',
    'Abrangência / OPM',
    'Responsável Registro',
    'Observações / Evidências',
  ];
  const headerRow = ws.getRow(3);
  headerRow.values = headers;
  headerRow.height = 30;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyMid } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: borderThin,
      bottom: { style: 'medium', color: { argb: 'FFC89B3C' } },
      left: borderThin,
      right: borderThin,
    };
  });

  const allRowSpecs = buildRowSpecs();
  const rowSpecs = allowedIndicatorIds
    ? allRowSpecs.filter((s) => allowedIndicatorIds.has(s.indicator.id))
    : allRowSpecs;
  const periodListFormula = `"${periodCodes.join(',')}"`;

  rowSpecs.forEach((spec, index) => {
    const r = 4 + index;
    const { indicator } = spec;
    const needsBase = requiresBaseline(indicator);
    const numFmt = getNumberFormat(indicator);

    const existingBaseline = spec.subMetricId
      ? options.baselineSubMetrics?.[indicator.id]?.[spec.subMetricId]
      : options.baselines?.[indicator.id];

    const existingValue = spec.subMetricId
      ? options.prefillSubValues?.[indicator.id]?.[spec.subMetricId]
      : options.prefillValues?.[indicator.id];

    const responsible =
      options.responsibles?.[indicator.id] ?? indicator.defaultResponsible;

    const row = ws.getRow(r);
    row.height = 26;

    row.getCell(1).value = spec.rowKey;
    row.getCell(2).value = spec.objectiveCode;
    row.getCell(3).value = spec.perspectiveLabel;
    row.getCell(4).value = spec.displayName;
    row.getCell(5).value = spec.unit;
    row.getCell(6).value = indicator.metaLabel;
    row.getCell(7).value = responsible;
    row.getCell(8).value = defaultPeriod;

    // Column I: Baseline (2025)
    if (needsBase) {
      row.getCell(9).value =
        existingBaseline !== undefined ? existingBaseline : null;
      row.getCell(9).numFmt = numFmt;
    } else {
      row.getCell(9).value = 'Meta fixa';
    }

    // Column J: Meta 2027 Calculada (Excel formula or fixed target)
    if (
      indicator.ruleType === 'max_threshold' ||
      indicator.ruleType === 'percentage_target' ||
      indicator.ruleType === 'min_target'
    ) {
      row.getCell(10).value = indicator.targetValue ?? null;
      row.getCell(10).numFmt = numFmt;
    } else if (indicator.ruleType === 'percent_increase') {
      const pct = indicator.targetPercentChange ?? 5;
      row.getCell(10).value = {
        formula: `IF(ISNUMBER(I${r}),ROUND(I${r}*(1+${pct}/100),${indicator.decimals}),"")`,
      };
      row.getCell(10).numFmt = numFmt;
    } else if (indicator.ruleType === 'percent_reduction') {
      const pct = indicator.targetPercentChange ?? 5;
      row.getCell(10).value = {
        formula: `IF(ISNUMBER(I${r}),ROUND(I${r}*(1-${pct}/100),${indicator.decimals}),"")`,
      };
      row.getCell(10).numFmt = numFmt;
    }

    // Column K: Valor Apurado
    row.getCell(11).value = existingValue !== undefined ? existingValue : null;
    row.getCell(11).numFmt = numFmt;

    // Column L: Avaliação Prévia (live Excel formula)
    let statusFormula = '';
    if (indicator.ruleType === 'max_threshold') {
      statusFormula = `IF(NOT(ISNUMBER(K${r})),"Pendente",IF(K${r}<J${r},"Meta Atingida","Acima do Teto"))`;
    } else if (
      indicator.ruleType === 'percentage_target' ||
      indicator.ruleType === 'min_target'
    ) {
      statusFormula = `IF(NOT(ISNUMBER(K${r})),"Pendente",IF(K${r}>=J${r},"Meta Atingida","Em Evolução"))`;
    } else if (indicator.ruleType === 'percent_increase') {
      statusFormula = `IF(NOT(ISNUMBER(K${r})),"Pendente",IF(NOT(ISNUMBER(J${r})),"Definir Base ${baselineYear}",IF(K${r}>=J${r},"Meta Atingida","Em Evolução")))`;
    } else {
      statusFormula = `IF(NOT(ISNUMBER(K${r})),"Pendente",IF(NOT(ISNUMBER(J${r})),"Definir Base ${baselineYear}",IF(K${r}<=J${r},"Meta Atingida","Em Evolução")))`;
    }
    row.getCell(12).value = { formula: statusFormula };

    // Columns M, N, O
    row.getCell(13).value = 'PMMS - Estado (Consolidado)';
    row.getCell(14).value = '';
    row.getCell(15).value = options.prefillNotes?.[indicator.id] ?? '';

    // Period dropdown validation
    row.getCell(8).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [periodListFormula],
      showErrorMessage: true,
      errorStyle: 'warning',
      errorTitle: 'Formato de Período',
      error:
        'Use um trimestre da lista (ex: 2026-Q4) ou mês no formato AAAA-MM (ex: 2026-10).',
    };

    // Apply clean styling per cell
    const zebraFill = index % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';
    for (let col = 1; col <= 15; col++) {
      const cell = row.getCell(col);
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      cell.border = {
        top: borderThin,
        bottom: borderThin,
        left: borderThin,
        right: borderThin,
      };
      cell.alignment = { vertical: 'middle', wrapText: col === 4 || col === 6 || col === 15 };

      if (col === 1) {
        cell.font = { name: 'Consolas', size: 9, bold: true, color: { argb: 'FF334155' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: grayMuted } };
      } else if (col === 2) {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: navyDark } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
      } else if (col === 8) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: navyDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: blueEdit } };
        cell.border = { top: borderEdit, bottom: borderEdit, left: borderEdit, right: borderEdit };
      } else if (col === 9) {
        cell.alignment = { vertical: 'middle', horizontal: needsBase ? 'right' : 'center' };
        if (needsBase) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: amberEdit } };
          cell.border = { top: borderAmber, bottom: borderAmber, left: borderAmber, right: borderAmber };
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF92400E' } };
        } else {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: grayMuted } };
          cell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF64748B' } };
        }
      } else if (col === 10) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: greenSoft } };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
      } else if (col === 11) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: blueEdit } };
        cell.border = { top: borderEdit, bottom: borderEdit, left: borderEdit, right: borderEdit };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: navyDark } };
      } else if (col === 12) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };
      } else {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
      }
    }
  });

  ws.autoFilter = {
    from: { row: 3, column: 1 },
    to: { row: 3 + rowSpecs.length, column: 15 },
  };

  // =========================================================================
  // SHEET 2: Instruções
  // =========================================================================
  const wsHelp = workbook.addWorksheet('Instruções');
  wsHelp.columns = [
    { key: 'topic', width: 32 },
    { key: 'detail', width: 92 },
  ];

  wsHelp.mergeCells('A1:B1');
  const helpTitle = wsHelp.getCell('A1');
  helpTitle.value = `INSTRUÇÕES DE PREENCHIMENTO — PLANILHA DE INSERÇÃO EM LOTE (PMMS • ${cycleName.toUpperCase()})`;
  helpTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  helpTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyDark } };
  helpTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  wsHelp.getRow(1).height = 28;

  const instructions: Array<[string, string]> = [
    [
      '1. Como usar esta planilha',
      'Preencha os dados na aba "Lançamento em Lote", salve o arquivo (.xlsx) e importe diretamente no sistema web pelo menu "Inserção de Dados > Em Lote (Planilha) > Importar Planilha (.xlsx)".',
    ],
    [
      '2. Coluna A — Código (NÃO ALTERAR)',
      'Identificador único utilizado na importação automática. Não renomeie nem exclua esta coluna. O indicador IND 5.1 (Redes Sociais) aparece dividido em 3 linhas próprias (Seguidores, Contas alcançadas e Compartilhamentos) para facilitar o lançamento.',
    ],
    [
      '3. Coluna H — Período',
      'Selecione um trimestre na lista suspensa (2026-Q1 até 2027-Q4) ou informe um mês específico no formato AAAA-MM (ex.: 2026-10).',
    ],
    [
      '4. Coluna I — Linha de Base (2025)',
      'Destacada em AMARELO apenas nos indicadores com meta percentual relativa (+5%, +7%, +10%, +15%, -5%, -10%). Ao preencher a Linha de Base, a coluna J (Meta 2027 Calculada) é atualizada automaticamente.',
    ],
    [
      '5. Coluna K — Valor Apurado',
      'Destacada em AZUL. Informe apenas números (ex.: 15,8 para taxa; 75 para 75%; 1,75 para 1h 45min no IND 2.1; 21500000 para R$ 21.500.000,00 no IND 18.1). Linhas deixadas em branco são ignoradas na importação sem apagar lançamentos anteriores.',
    ],
    [
      '6. Indicadores percentuais (%)',
      'Para indicadores cuja unidade é "%" (ex.: 100%, 60%, 50%, 25%, 20%), digite o valor na escala de 0 a 100 (exemplo: digite 75 para representar 75%).',
    ],
    [
      '7. Tempo de Resposta (IND 2.1)',
      'Informe em horas decimais: 1h 30min = 1,50 | 1h 45min = 1,75 | 2h 00min = 2,00 | 2h 15min = 2,25.',
    ],
    [
      '8. Múltiplos períodos ou setores',
      'Você pode enviar cópias desta planilha para cada Diretoria/Setor preencher apenas suas linhas; na importação, somente as linhas preenchidas serão gravadas no sistema.',
    ],
  ];

  instructions.forEach(([topic, detail], idx) => {
    const row = wsHelp.getRow(3 + idx);
    row.height = 38;
    const c1 = row.getCell(1);
    const c2 = row.getCell(2);
    c1.value = topic;
    c2.value = detail;
    c1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: navyDark } };
    c2.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
    c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: grayMuted } };
    c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    c1.alignment = { vertical: 'middle', wrapText: true, indent: 1 };
    c2.alignment = { vertical: 'middle', wrapText: true };
    c1.border = { top: borderThin, bottom: borderThin, left: borderThin, right: borderThin };
    c2.border = { top: borderThin, bottom: borderThin, left: borderThin, right: borderThin };
  });

  // =========================================================================
  // SHEET 3: Referência OEs e IEs
  // =========================================================================
  const wsRef = workbook.addWorksheet('Referência OEs e IEs', {
    views: [{ state: 'frozen', ySplit: 2 }],
  });
  wsRef.columns = [
    { key: 'oe', width: 10 },
    { key: 'perspective', width: 24 },
    { key: 'title', width: 54 },
    { key: 'ieCode', width: 16 },
    { key: 'ieDesc', width: 64 },
  ];

  wsRef.mergeCells('A1:E1');
  const refTitle = wsRef.getCell('A1');
  refTitle.value = 'CATÁLOGO DE OBJETIVOS ESTRATÉGICOS (18 OEs) E INICIATIVAS ESTRATÉGICAS (41 IEs) — DDE 2026–2027';
  refTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  refTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyDark } };
  refTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  wsRef.getRow(1).height = 28;

  const refHeader = wsRef.getRow(2);
  refHeader.values = [
    'OE',
    'Perspectiva BSC',
    'Objetivo Estratégico',
    'Código IE',
    'Iniciativa Estratégica',
  ];
  refHeader.height = 24;
  refHeader.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyMid } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  let refRowIdx = 3;
  for (const oe of STRATEGIC_OBJECTIVES) {
    const persp = PERSPECTIVE_META[oe.perspective].label;
    for (const ie of oe.initiatives) {
      const row = wsRef.getRow(refRowIdx++);
      row.height = 24;
      row.values = [oe.code, persp, oe.title, ie.code, ie.description];
      row.eachCell((cell, colNumber) => {
        cell.font = {
          name: 'Calibri',
          size: 10,
          bold: colNumber === 1 || colNumber === 4,
          color: { argb: 'FF0F172A' },
        };
        cell.alignment = { vertical: 'middle', wrapText: true };
        cell.border = { top: borderThin, bottom: borderThin, left: borderThin, right: borderThin };
      });
    }
  }

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(rawBuffer);
}

function unwrapCellValue(raw: ExcelJS.CellValue): string | number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw === 'string') return raw.trim();
  if (typeof raw === 'boolean') return raw ? 1 : 0;
  if (raw instanceof Date) return raw.toISOString().slice(0, 10);
  if (typeof raw === 'object') {
    if ('result' in raw) {
      return unwrapCellValue(raw.result as ExcelJS.CellValue);
    }
    if ('richText' in raw && Array.isArray(raw.richText)) {
      return raw.richText.map((t) => t.text).join('').trim();
    }
    if ('text' in raw && typeof raw.text === 'string') {
      return raw.text.trim();
    }
  }
  return null;
}

function parseExcelNumber(raw: ExcelJS.CellValue): number | undefined {
  const val = unwrapCellValue(raw);
  if (val === null || val === '') return undefined;
  if (typeof val === 'number') {
    return Number.isFinite(val) && val >= 0 ? val : undefined;
  }
  const cleaned = val
    .replace(/R\$/gi, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!cleaned || cleaned === '—' || cleaned.toLowerCase() === 'meta fixa') {
    return undefined;
  }
  const normalized =
    cleaned.includes(',') && cleaned.includes('.')
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function parseTextCell(raw: ExcelJS.CellValue): string {
  const val = unwrapCellValue(raw);
  if (val === null) return '';
  return String(val).trim();
}

export async function parseBatchWorkbook(
  buffer: Buffer | ArrayBuffer
): Promise<ParsedBatchWorkbookResult> {
  const workbook = new ExcelJS.Workbook();
  const nodeBuf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  await workbook.xlsx.load(nodeBuf as unknown as Parameters<ExcelJS.Xlsx['load']>[0]);

  const ws =
    workbook.getWorksheet('Lançamento em Lote') ?? workbook.worksheets[0];

  if (!ws) {
    throw new Error('Nenhuma aba encontrada no arquivo .xlsx.');
  }

  // Locate header row (looks for row whose col 1 starts with 'Código')
  let headerRowNumber = 3;
  for (let r = 1; r <= Math.min(10, ws.rowCount); r++) {
    const col1 = parseTextCell(ws.getRow(r).getCell(1).value).toLowerCase();
    if (col1.startsWith('código') || col1.startsWith('codigo')) {
      headerRowNumber = r;
      break;
    }
  }

  const warnings: string[] = [];
  const measurements: ParsedBatchMeasurement[] = [];
  const baselineUpdates: ParsedBaselineUpdate[] = [];
  const responsibleUpdates: Array<{ indicatorId: string; responsibleUnit: string }> =
    [];

  // Staging for multi-metric indicators (grouped by indicatorId + period)
  const multiMeasurements = new Map<
    string,
    {
      indicatorId: string;
      period: string;
      subMetricValues: Record<string, number>;
      scope?: string;
      recordedBy?: string;
      notes?: string;
    }
  >();
  const multiBaselines = new Map<string, Record<string, number>>();

  let rowsScanned = 0;
  let skippedBlankRows = 0;

  for (let r = headerRowNumber + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const rawKey = parseTextCell(row.getCell(1).value);
    if (!rawKey) continue;
    rowsScanned++;

    const [indicatorId, subMetricId] = rawKey.split('::');
    const indicator = INDICATOR_MAP.get(indicatorId);
    if (!indicator) {
      warnings.push(`Linha ${r}: código "${rawKey}" não reconhecido e ignorado.`);
      continue;
    }

    const period = parseTextCell(row.getCell(8).value);
    const baselineRaw = row.getCell(9).value;
    const valueRaw = row.getCell(11).value;
    const responsible = parseTextCell(row.getCell(7).value);
    const scope = parseTextCell(row.getCell(13).value);
    const recordedBy = parseTextCell(row.getCell(14).value);
    const notes = parseTextCell(row.getCell(15).value);

    // Optional responsible update
    if (responsible && responsible !== indicator.defaultResponsible) {
      responsibleUpdates.push({ indicatorId, responsibleUnit: responsible });
    }

    // Parse baseline for relative indicators
    if (requiresBaseline(indicator)) {
      const parsedBase = parseExcelNumber(baselineRaw);
      const baseText = parseTextCell(baselineRaw);
      if (parsedBase !== undefined && parsedBase > 0) {
        if (subMetricId) {
          const map = multiBaselines.get(indicatorId) ?? {};
          map[subMetricId] = parsedBase;
          multiBaselines.set(indicatorId, map);
        } else {
          baselineUpdates.push({ indicatorId, baselineValue: parsedBase });
        }
      } else if (
        baseText &&
        baseText !== '—' &&
        baseText.toLowerCase() !== 'meta fixa'
      ) {
        warnings.push(
          `Linha ${r} (${rawKey}): Linha de Base "${baseText}" inválida.`
        );
      }
    }

    // Parse measurement value
    const valueText = parseTextCell(valueRaw);
    const parsedValue = parseExcelNumber(valueRaw);

    if (!valueText && parsedValue === undefined) {
      skippedBlankRows++;
      continue;
    }

    if (parsedValue === undefined) {
      warnings.push(
        `Linha ${r} (${rawKey}): Valor Apurado "${valueText}" não é um número válido.`
      );
      continue;
    }

    if (!period || !/^\d{4}-(Q[1-4]|\d{2})$/.test(period)) {
      warnings.push(
        `Linha ${r} (${rawKey}): Período "${period || '(vazio)'}" inválido. Use ex.: 2026-Q4 ou 2026-10.`
      );
      continue;
    }

    if (subMetricId) {
      const compositeKey = `${indicatorId}__${period}`;
      const existing = multiMeasurements.get(compositeKey) ?? {
        indicatorId,
        period,
        subMetricValues: {},
        scope: scope || undefined,
        recordedBy: recordedBy || 'Importação Planilha (.xlsx)',
        notes: notes || undefined,
      };
      existing.subMetricValues[subMetricId] = parsedValue;
      if (notes && !existing.notes) existing.notes = notes;
      multiMeasurements.set(compositeKey, existing);
    } else {
      measurements.push({
        indicatorId,
        period,
        value: parsedValue,
        scope: scope || 'PMMS - Estado (Consolidado)',
        recordedBy: recordedBy || 'Importação Planilha (.xlsx)',
        notes: notes || undefined,
      });
    }
  }

  // Finalize multi-metric baselines
  for (const [indicatorId, subMap] of multiBaselines.entries()) {
    baselineUpdates.push({ indicatorId, baselineSubMetrics: subMap });
  }

  // Finalize multi-metric measurements
  for (const entry of multiMeasurements.values()) {
    const ind = INDICATOR_MAP.get(entry.indicatorId);
    const expectedCount = ind?.subMetrics?.length ?? 0;
    const actualCount = Object.keys(entry.subMetricValues).length;
    if (actualCount < expectedCount) {
      warnings.push(
        `${entry.indicatorId} (${entry.period}): apenas ${actualCount} de ${expectedCount} sub-métricas preenchidas — preencha todas para importar.`
      );
      continue;
    }
    measurements.push({
      indicatorId: entry.indicatorId,
      period: entry.period,
      value: null,
      subMetricValues: entry.subMetricValues,
      scope: entry.scope || 'PMMS - Estado (Consolidado)',
      recordedBy: entry.recordedBy || 'Importação Planilha (.xlsx)',
      notes: entry.notes,
    });
  }

  return {
    measurements,
    baselineUpdates,
    responsibleUpdates,
    summary: {
      sheetName: ws.name,
      rowsScanned,
      measurementsCount: measurements.length,
      baselinesCount: baselineUpdates.length,
      skippedBlankRows,
      warnings,
    },
  };
}

export function getExpectedTemplateRowCount(): number {
  return ALL_INDICATORS.reduce(
    (sum, ind) =>
      sum +
      (ind.inputHelper === 'multi_metric' && ind.subMetrics
        ? ind.subMetrics.length
        : 1),
    0
  );
}
