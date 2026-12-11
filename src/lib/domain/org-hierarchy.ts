import type {
  IndicatorDefinition,
  OrgUnit,
  PdclCategory,
  SimulatedUser,
  UserRole,
} from './types';

export const ROLE_META: Record<
  UserRole,
  {
    id: UserRole;
    label: string;
    shortLabel: string;
    institutionRef: string;
    scopeLabel: string;
    badgeClass: string;
    description: string;
  }
> = {
  dpe_admin: {
    id: 'dpe_admin',
    label: 'Administrador Estratégico (DPE)',
    shortLabel: 'DPE (Admin)',
    institutionRef: 'Equipe DPE / Admin do Sistema',
    scopeLabel: 'Global (Toda a PMMS)',
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-800',
    description:
      'Cadastra PEI/Fichas/Metas, homologa Planos Setoriais/Operacionais e realiza a Homologação Final (Nível 2) das Evidências.',
  },
  pm2_auditor: {
    id: 'pm2_auditor',
    label: 'Auditor / Qualidade de Dados (PM-2)',
    shortLabel: 'PM-2 (Auditor)',
    institutionRef: '2ª Seção do Estado-Maior (PM-2)',
    scopeLabel: 'Global (Auditoria e Parecer)',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-900',
    description:
      'Consulta integral, auditoria de lastro documental, verificação de conformidade das fichas técnicas e emissão de Parecer Técnico.',
  },
  gestor_tatico: {
    id: 'gestor_tatico',
    label: 'Gestor Tático ("Dono do OE")',
    shortLabel: 'Gestor Tático',
    institutionRef: 'Diretor / Cmt Policiamento / Cmt OPM',
    scopeLabel: 'Setorial / Regional (Unidade + Vinculadas)',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-900',
    description:
      'Cria Plano Setorial/Operacional em rol taxativo, designa Executor por IE, aprova Planos 5W2H (Ida) e valida Evidências em 1º Nível (Volta).',
  },
  executor: {
    id: 'executor',
    label: 'Executor ("Dono da IE")',
    shortLabel: 'Executor',
    institutionRef: 'Oficial / Responsável na Subunidade ou Seção',
    scopeLabel: 'Local (Planos e Ações atribuídos)',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    description:
      'Elabora Planos de Ação 5W2H faseados, registra execução das fases e submete Relatórios de Evidências com lastro material.',
  },
};

export const PDCL_META: Record<
  PdclCategory,
  {
    id: PdclCategory;
    pdclStep: string;
    label: string;
    principle: string;
    badgeClass: string;
  }
> = {
  capacidade: {
    id: 'capacidade',
    pdclStep: 'P — Plan',
    label: 'Capacidade',
    principle: 'Disponibilidade / Prontidão',
    badgeClass: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  esforco: {
    id: 'esforco',
    pdclStep: 'D — Do',
    label: 'Esforço',
    principle: 'Eficiência (Processos)',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  resultado: {
    id: 'resultado',
    pdclStep: 'C — Check',
    label: 'Resultado',
    principle: 'Eficácia (Entregas)',
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  },
  impacto: {
    id: 'impacto',
    pdclStep: 'L — Learn',
    label: 'Impacto',
    principle: 'Efetividade (Transformação)',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
};

export const PMMS_ORG_UNITS: OrgUnit[] = [
  // Nível Estratégico
  {
    id: 'CMTG',
    code: 'CMT-G',
    name: 'Comando-Geral da PMMS',
    level: 'estrategico',
    headerTitle: 'POLÍCIA MILITAR DE MATO GROSSO DO SUL — COMANDO-GERAL',
    commanderTitle: 'Comandante-Geral da PMMS',
  },
  {
    id: 'EMG',
    code: 'EMG',
    name: 'Estado-Maior Geral',
    level: 'estrategico',
    parentId: 'CMTG',
    headerTitle: 'PMMS — ESTADO-MAIOR GERAL (EMG)',
    commanderTitle: 'Chefe do Estado-Maior Geral',
  },
  {
    id: 'DPE',
    code: 'DPE',
    name: 'Diretoria de Planejamento Estratégico',
    level: 'estrategico',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE PLANEJAMENTO ESTRATÉGICO (DPE)',
    commanderTitle: 'Diretor de Planejamento Estratégico',
  },
  {
    id: 'PM2',
    code: 'PM-2',
    name: '2ª Seção do Estado-Maior Geral (PM-2)',
    level: 'estrategico',
    parentId: 'EMG',
    headerTitle: 'PMMS — 2ª SEÇÃO DO ESTADO-MAIOR GERAL (PM-2)',
    commanderTitle: 'Chefe da 2ª Seção do EMG',
  },

  // Nível Setorial / Tático (Diretorias e Comandos de Policiamento)
  {
    id: 'CPM',
    code: 'CPM',
    name: 'Comando de Policiamento Metropolitano',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO METROPOLITANO (CPM)',
    commanderTitle: 'Comandante do Policiamento Metropolitano',
  },
  {
    id: 'CPA1',
    code: 'CPA-1',
    name: 'Comando de Policiamento de Área 1 (Dourados)',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 1 (CPA-1)',
    commanderTitle: 'Comandante do CPA-1',
  },
  {
    id: 'CPA2',
    code: 'CPA-2',
    name: 'Comando de Policiamento de Área 2 (Três Lagoas)',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 2 (CPA-2)',
    commanderTitle: 'Comandante do CPA-2',
  },
  {
    id: 'CPA3',
    code: 'CPA-3',
    name: 'Comando de Policiamento de Área 3 (Corumbá)',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 3 (CPA-3)',
    commanderTitle: 'Comandante do CPA-3',
  },
  {
    id: 'CPA4',
    code: 'CPA-4',
    name: 'Comando de Policiamento de Área 4 (Ponta Porã)',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 4 (CPA-4)',
    commanderTitle: 'Comandante do CPA-4',
  },
  {
    id: 'DEIP',
    code: 'DEIP',
    name: 'Diretoria de Ensino, Instrução e Pesquisa',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — DIRETORIA DE ENSINO, INSTRUÇÃO E PESQUISA (DEIP)',
    commanderTitle: 'Diretor de Ensino, Instrução e Pesquisa',
  },
  {
    id: 'DSGI',
    code: 'DSGI',
    name: 'Diretoria de Sistemas e Gestão da Informação',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — DIRETORIA DE SISTEMAS E GESTÃO DA INFORMAÇÃO (DSGI)',
    commanderTitle: 'Diretor de Sistemas e Gestão da Informação',
  },
  {
    id: 'DAL',
    code: 'DAL',
    name: 'Diretoria de Apoio Logístico',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — DIRETORIA DE APOIO LOGÍSTICO (DAL)',
    commanderTitle: 'Diretor de Apoio Logístico',
  },
  {
    id: 'DGP',
    code: 'DGP',
    name: 'Diretoria de Gestão de Pessoas',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — DIRETORIA DE GESTÃO DE PESSOAS (DGP)',
    commanderTitle: 'Diretor de Gestão de Pessoas',
  },
  {
    id: 'DOF',
    code: 'DOF',
    name: 'Diretoria de Orçamento e Finanças',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — DIRETORIA DE ORÇAMENTO E FINANÇAS (DOF)',
    commanderTitle: 'Diretor de Orçamento e Finanças',
  },
  {
    id: 'PM3',
    code: 'PM-3',
    name: '3ª Seção do Estado-Maior (Operações)',
    level: 'setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — 3ª SEÇÃO DO ESTADO-MAIOR GERAL (PM-3)',
    commanderTitle: 'Chefe da 3ª Seção do EMG',
  },
  {
    id: 'ACS',
    code: 'ACS',
    name: 'Assessoria de Comunicação Social',
    level: 'setorial',
    parentId: 'CMTG',
    headerTitle: 'PMMS — ASSESSORIA DE COMUNICAÇÃO SOCIAL (ACS)',
    commanderTitle: 'Chefe da Assessoria de Comunicação Social',
  },

  // Nível Operacional (OPMs)
  {
    id: '1BPM',
    code: '1º BPM',
    name: '1º Batalhão de Polícia Militar (Campo Grande)',
    level: 'operacional',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 1º BATALHÃO DE POLÍCIA MILITAR (1º BPM)',
    commanderTitle: 'Comandante do 1º BPM',
  },
  {
    id: '9BPM',
    code: '9º BPM',
    name: '9º Batalhão de Polícia Militar (Campo Grande)',
    level: 'operacional',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 9º BATALHÃO DE POLÍCIA MILITAR (9º BPM)',
    commanderTitle: 'Comandante do 9º BPM',
  },
  {
    id: '3BPM',
    code: '3º BPM',
    name: '3º Batalhão de Polícia Militar (Dourados)',
    level: 'operacional',
    parentId: 'CPA1',
    headerTitle: 'PMMS — CPA-1 — 3º BATALHÃO DE POLÍCIA MILITAR (3º BPM)',
    commanderTitle: 'Comandante do 3º BPM',
  },
  {
    id: 'BPMA',
    code: 'BPMA',
    name: 'Batalhão de Polícia Militar Ambiental',
    level: 'operacional',
    parentId: 'PM3',
    headerTitle: 'PMMS — BATALHÃO DE POLÍCIA MILITAR AMBIENTAL (BPMA)',
    commanderTitle: 'Comandante do BPMA',
  },
  {
    id: 'APM',
    code: 'APM / CEFAP',
    name: 'Academia de Polícia Militar / CEFAP',
    level: 'operacional',
    parentId: 'DEIP',
    headerTitle: 'PMMS — DEIP — ACADEMIA DE POLÍCIA MILITAR / CEFAP',
    commanderTitle: 'Comandante da APM / CEFAP',
  },

  // Subunidades / Seções Executoras
  {
    id: '1BPM-P3',
    code: '1º BPM / P3',
    name: 'Seção de Planejamento e Operações (P3) — 1º BPM',
    level: 'subunidade',
    parentId: '1BPM',
    headerTitle: 'PMMS — CPM — 1º BPM — SEÇÃO DE OPERAÇÕES (P3)',
    commanderTitle: 'Chefe da P3 / 1º BPM',
  },
  {
    id: '9BPM-P3',
    code: '9º BPM / P3',
    name: 'Seção de Planejamento e Operações (P3) — 9º BPM',
    level: 'subunidade',
    parentId: '9BPM',
    headerTitle: 'PMMS — CPM — 9º BPM — SEÇÃO DE OPERAÇÕES (P3)',
    commanderTitle: 'Chefe da P3 / 9º BPM',
  },
  {
    id: 'APM-DE',
    code: 'APM / Div. Ensino',
    name: 'Divisão de Ensino e Instrução — APM/CEFAP',
    level: 'subunidade',
    parentId: 'APM',
    headerTitle: 'PMMS — DEIP — APM/CEFAP — DIVISÃO DE ENSINO',
    commanderTitle: 'Chefe da Divisão de Ensino',
  },
];

export const ORG_UNIT_MAP = new Map<string, OrgUnit>(
  PMMS_ORG_UNITS.map((u) => [u.id, u])
);

export const SIMULATED_USERS: SimulatedUser[] = [
  {
    id: 'usr-dpe',
    name: 'Equipe DPE (Homologador)',
    rankAndName: 'TC QOPM Kirly Douglas / Maj QOPM Wardivan',
    matricula: '131636021',
    role: 'dpe_admin',
    unitId: 'DPE',
  },
  {
    id: 'usr-pm2',
    name: 'Equipe PM-2 (Auditoria)',
    rankAndName: 'TC QOPM José Roberto / Sd QPPM Carlos Benício',
    matricula: '127755021',
    role: 'pm2_auditor',
    unitId: 'PM2',
  },
  {
    id: 'usr-cpm',
    name: 'Gestor CPM (Dono OE 1)',
    rankAndName: 'Cel QOPM Comandante do CPM',
    matricula: '101420021',
    role: 'gestor_tatico',
    unitId: 'CPM',
  },
  {
    id: 'usr-deip',
    name: 'Gestor DEIP (Dono OE 14)',
    rankAndName: 'Cel QOPM Diretor da DEIP',
    matricula: '104890021',
    role: 'gestor_tatico',
    unitId: 'DEIP',
  },
  {
    id: 'usr-1bpm-p3',
    name: 'Executor 1º BPM / P3',
    rankAndName: 'Cap QOPM Chefe da P3 (1º BPM)',
    matricula: '382140021',
    role: 'executor',
    unitId: '1BPM-P3',
  },
  {
    id: 'usr-apm-de',
    name: 'Executor APM / Div. Ensino',
    rankAndName: 'Cap QOPM Chefe Div. Ensino (APM)',
    matricula: '395110021',
    role: 'executor',
    unitId: 'APM-DE',
  },
];

export const DEFAULT_USER_ID = 'usr-dpe';

export function getOrgUnit(unitId?: string): OrgUnit | undefined {
  if (!unitId) return undefined;
  return ORG_UNIT_MAP.get(unitId);
}

export function getOrgUnitLabel(unitId?: string): string {
  const unit = getOrgUnit(unitId);
  return unit ? `${unit.code} — ${unit.name}` : unitId || 'Não definida';
}

export function getDescendantUnitIds(rootUnitId: string): string[] {
  const visited = new Set<string>([rootUnitId]);
  const queue = [rootUnitId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const u of PMMS_ORG_UNITS) {
      if (u.parentId === current && !visited.has(u.id)) {
        visited.add(u.id);
        queue.push(u.id);
      }
    }
  }
  return Array.from(visited);
}

export function getUnitHierarchyPath(unitId: string): OrgUnit[] {
  const path: OrgUnit[] = [];
  let cursor = ORG_UNIT_MAP.get(unitId);
  let guard = 0;
  while (cursor && guard < 10) {
    path.unshift(cursor);
    cursor = cursor.parentId ? ORG_UNIT_MAP.get(cursor.parentId) : undefined;
    guard++;
  }
  return path;
}

export function getDefaultOwnerUnitForObjective(objectiveId: string): string {
  const mapping: Record<string, string> = {
    'OE-01': 'CPM',
    'OE-02': 'PM3',
    'OE-03': 'BPMA',
    'OE-04': 'CPM',
    'OE-05': 'ACS',
    'OE-06': 'EMG',
    'OE-07': 'DPE',
    'OE-08': 'DPE',
    'OE-09': 'DAL',
    'OE-10': 'PM3',
    'OE-11': 'DSGI',
    'OE-12': 'DGP',
    'OE-13': 'DGP',
    'OE-14': 'DEIP',
    'OE-15': 'DGP',
    'OE-16': 'DOF',
    'OE-17': 'DAL',
    'OE-18': 'DPE',
  };
  return mapping[objectiveId] ?? 'DPE';
}

export function getDefaultPdclForIndicator(
  ind: IndicatorDefinition
): PdclCategory {
  if (
    ind.objectiveId === 'OE-01' ||
    ind.objectiveId === 'OE-03' ||
    ind.objectiveId === 'OE-05'
  ) {
    return 'impacto';
  }
  if (
    ind.objectiveId === 'OE-02' ||
    ind.objectiveId === 'OE-04' ||
    ind.objectiveId === 'OE-14' ||
    ind.objectiveId === 'OE-18'
  ) {
    return 'resultado';
  }
  if (
    ind.objectiveId === 'OE-09' ||
    ind.objectiveId === 'OE-11' ||
    ind.objectiveId === 'OE-12' ||
    ind.objectiveId === 'OE-13' ||
    ind.objectiveId === 'OE-15'
  ) {
    return 'capacidade';
  }
  return 'esforco';
}
