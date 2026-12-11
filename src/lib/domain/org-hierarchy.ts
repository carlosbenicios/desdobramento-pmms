import type {
  IndicatorDefinition,
  OrganogramGroup,
  OrgUnit,
  PdclCategory,
  SimulatedUser,
  UserRole,
} from './types';

export const ORGANOGRAM_GROUP_META: Record<
  OrganogramGroup,
  {
    id: OrganogramGroup;
    label: string;
    shortLabel: string;
    badgeClass: string;
    panelClass: string;
    legalRef: string;
  }
> = {
  direcao: {
    id: 'direcao',
    label: 'Órgãos de Direção',
    shortLabel: 'Direção',
    badgeClass: 'bg-sky-700 text-white',
    panelClass: 'border-sky-200 bg-sky-50/40',
    legalRef: 'Comando-Geral, Subcomando, EMG, Seções (PM-1 a PM-5) e Assessorias',
  },
  direcao_setorial: {
    id: 'direcao_setorial',
    label: 'Órgãos de Direção Setorial',
    shortLabel: 'Direção Setorial',
    badgeClass: 'bg-amber-800 text-white',
    panelClass: 'border-amber-200 bg-amber-50/40',
    legalRef: '12 Diretorias vinculadas ao Estado-Maior Geral (LC nº 190/2014)',
  },
  apoio: {
    id: 'apoio',
    label: 'Órgãos de Apoio',
    shortLabel: 'Apoio',
    badgeClass: 'bg-yellow-500 text-[#071426]',
    panelClass: 'border-yellow-200 bg-yellow-50/40',
    legalRef: 'CJur, GPA, PPM, CSM e CMus',
  },
  execucao: {
    id: 'execucao',
    label: 'Órgãos de Execução',
    shortLabel: 'Execução',
    badgeClass: 'bg-emerald-700 text-white',
    panelClass: 'border-emerald-200 bg-emerald-50/40',
    legalRef: '13 Grandes Comandos, 38 OPMs e Unidades de Ensino (APM)',
  },
};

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
    institutionRef: 'Diretorias / Comandos de Área / Grandes Comandos',
    scopeLabel: 'Setorial / Regional (Unidade + Vinculadas)',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-900',
    description:
      'Cria Plano Setorial/Operacional em rol taxativo, designa Executor por IE, aprova Planos 5W2H/OKR (Ida) e valida Evidências em 1º Nível (Volta).',
  },
  executor: {
    id: 'executor',
    label: 'Executor OPM',
    shortLabel: 'Executor OPM',
    institutionRef: 'Executor na OPM',
    scopeLabel: 'Local (Planos e Ações atribuídos à OPM)',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    description:
      'Elabora Planos de Ação 5W2H ou OKR, registra execução das fases/KRs e submete Relatórios de Evidências com lastro material.',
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

/**
 * Organograma Oficial da Polícia Militar de Mato Grosso do Sul (PMMS)
 * Base Legal: Lei Complementar nº 190, de 4 de abril de 2014 (e atualizações).
 * 86 unidades estruturadas em:
 *  - 14 Órgãos de Direção
 *  - 12 Órgãos de Direção Setorial (Diretorias)
 *  - 5 Órgãos de Apoio
 *  - 13 Grandes Comandos + 38 OPMs + 4 Unidades de Ensino (APM/ISPM/CEFAP/CTPM)
 */
export const PMMS_ORG_UNITS: OrgUnit[] = [
  // =========================================================================
  // 1. ÓRGÃOS DE DIREÇÃO (14)
  // =========================================================================
  {
    id: 'CMTG',
    code: 'CMT-G',
    name: 'Comandante-Geral da PMMS',
    level: 'estrategico',
    organogramGroup: 'direcao',
    headerTitle: 'POLÍCIA MILITAR DE MATO GROSSO DO SUL — COMANDO-GERAL',
    commanderTitle: 'Comandante-Geral',
  },
  {
    id: 'CORREG',
    code: 'Corregedoria-Geral',
    name: 'Corregedoria-Geral da PMMS',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'CMTG',
    headerTitle: 'PMMS — CORREGEDORIA-GERAL',
    commanderTitle: 'Corregedor-Geral',
  },
  {
    id: 'CMIL',
    code: 'Coordenadoria Militar',
    name: 'Coordenadoria Militar',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'CMTG',
    headerTitle: 'PMMS — COORDENADORIA MILITAR',
    commanderTitle: 'Coordenador Militar',
  },
  {
    id: 'AJG',
    code: 'Ajudância-Geral',
    name: 'Ajudância-Geral',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'CMTG',
    headerTitle: 'PMMS — AJUDÂNCIA-GERAL',
    commanderTitle: 'Ajudante-Geral',
  },
  {
    id: 'ASPAR',
    code: 'Assessoria Parlamentar',
    name: 'Assessoria Parlamentar',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'CMTG',
    headerTitle: 'PMMS — ASSESSORIA PARLAMENTAR',
    commanderTitle: 'Assessor Parlamentar',
  },
  {
    id: 'ASSES',
    code: 'Assessorias',
    name: 'Assessorias do Comando-Geral',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'CMTG',
    headerTitle: 'PMMS — ASSESSORIAS DO COMANDO-GERAL',
    commanderTitle: 'Chefia das Assessorias',
  },
  {
    id: 'COMIS',
    code: 'Comissões',
    name: 'Comissões Permanentes e Especiais',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'CMTG',
    headerTitle: 'PMMS — COMISSÕES',
    commanderTitle: 'Presidência das Comissões',
  },
  {
    id: 'SUBCMTG',
    code: 'Sub Cmt Geral',
    name: 'Subcomandante-Geral da PMMS',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'CMTG',
    headerTitle: 'PMMS — SUBCOMANDO-GERAL',
    commanderTitle: 'Subcomandante-Geral',
  },
  {
    id: 'EMG',
    code: 'EMG',
    name: 'Estado-Maior Geral',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'CMTG',
    headerTitle: 'PMMS — ESTADO-MAIOR GERAL (EMG)',
    commanderTitle: 'Chefe do Estado-Maior Geral',
  },
  {
    id: 'PM1',
    code: 'PM-1',
    name: '1ª Seção do Estado-Maior Geral (Pessoal)',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'EMG',
    headerTitle: 'PMMS — 1ª SEÇÃO DO ESTADO-MAIOR GERAL (PM-1)',
    commanderTitle: 'Chefe da PM-1',
  },
  {
    id: 'PM2',
    code: 'PM-2',
    name: '2ª Seção do Estado-Maior Geral (Inteligência / Monitoramento)',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'EMG',
    headerTitle: 'PMMS — 2ª SEÇÃO DO ESTADO-MAIOR GERAL (PM-2)',
    commanderTitle: 'Chefe da PM-2',
  },
  {
    id: 'PM3',
    code: 'PM-3',
    name: '3ª Seção do Estado-Maior Geral (Operações e Doutrina)',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'EMG',
    headerTitle: 'PMMS — 3ª SEÇÃO DO ESTADO-MAIOR GERAL (PM-3)',
    commanderTitle: 'Chefe da PM-3',
  },
  {
    id: 'PM4',
    code: 'PM-4',
    name: '4ª Seção do Estado-Maior Geral (Logística)',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'EMG',
    headerTitle: 'PMMS — 4ª SEÇÃO DO ESTADO-MAIOR GERAL (PM-4)',
    commanderTitle: 'Chefe da PM-4',
  },
  {
    id: 'PM5',
    code: 'PM-5',
    name: '5ª Seção do Estado-Maior Geral (Comunicação Social)',
    level: 'estrategico',
    organogramGroup: 'direcao',
    parentId: 'EMG',
    headerTitle: 'PMMS — 5ª SEÇÃO DO ESTADO-MAIOR GERAL (PM-5)',
    commanderTitle: 'Chefe da PM-5',
  },

  // =========================================================================
  // 2. ÓRGÃOS DE DIREÇÃO SETORIAL (12 Diretorias sob o EMG)
  // =========================================================================
  {
    id: 'DOP',
    code: 'DOP',
    name: 'Diretoria de Operações',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE OPERAÇÕES (DOP)',
    commanderTitle: 'Diretor de Operações',
  },
  {
    id: 'DSAU',
    code: 'DSAU',
    name: 'Diretoria de Saúde',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE SAÚDE (DSAU)',
    commanderTitle: 'Diretor de Saúde',
  },
  {
    id: 'DGP',
    code: 'DGP',
    name: 'Diretoria de Gestão de Pessoas',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE GESTÃO DE PESSOAS (DGP)',
    commanderTitle: 'Diretor de Gestão de Pessoas',
  },
  {
    id: 'DRSP',
    code: 'DRSP',
    name: 'Diretoria de Recrutamento, Seleção e Promoção',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE RECRUTAMENTO, SELEÇÃO E PROMOÇÃO (DRSP)',
    commanderTitle: 'Diretor da DRSP',
  },
  {
    id: 'DINTEL',
    code: 'DINTEL',
    name: 'Diretoria de Inteligência',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE INTELIGÊNCIA (DINTEL)',
    commanderTitle: 'Diretor de Inteligência',
  },
  {
    id: 'DSGI',
    code: 'DSGI',
    name: 'Diretoria de Sistemas e Gestão da Informação',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE SISTEMAS E GESTÃO DA INFORMAÇÃO (DSGI)',
    commanderTitle: 'Diretor da DSGI',
  },
  {
    id: 'DPCOM',
    code: 'DPCOM',
    name: 'Diretoria de Polícia Comunitária e Direitos Humanos',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle:
      'PMMS — DIRETORIA DE POLÍCIA COMUNITÁRIA E DIREITOS HUMANOS (DPCOM)',
    commanderTitle: 'Diretor da DPCOM',
  },
  {
    id: 'DGPME',
    code: 'DGPME',
    name: 'Diretoria de Gestão do Presídio Militar Estadual',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle:
      'PMMS — DIRETORIA DE GESTÃO DO PRESÍDIO MILITAR ESTADUAL (DGPME)',
    commanderTitle: 'Diretor da DGPME',
  },
  {
    id: 'DF',
    code: 'DF',
    name: 'Diretoria de Finanças',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE FINANÇAS (DF)',
    commanderTitle: 'Diretor de Finanças',
  },
  {
    id: 'DEIP',
    code: 'DEIP',
    name: 'Diretoria de Ensino, Instrução e Pesquisa',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE ENSINO, INSTRUÇÃO E PESQUISA (DEIP)',
    commanderTitle: 'Diretor da DEIP',
  },
  {
    id: 'DGPL',
    code: 'DGPL',
    name: 'Diretoria de Gestão de Patrimônio e Logística',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE GESTÃO DE PATRIMÔNIO E LOGÍSTICA (DGPL)',
    commanderTitle: 'Diretor da DGPL',
  },
  {
    id: 'DPE',
    code: 'DPE',
    name: 'Diretoria de Planejamento Estratégico',
    level: 'setorial',
    organogramGroup: 'direcao_setorial',
    parentId: 'EMG',
    headerTitle: 'PMMS — DIRETORIA DE PLANEJAMENTO ESTRATÉGICO (DPE)',
    commanderTitle: 'Diretor da DPE',
  },

  // =========================================================================
  // 3. ÓRGÃOS DE APOIO (5)
  // =========================================================================
  {
    id: 'CJUR',
    code: 'CJur',
    name: 'Coordenadoria Jurídica',
    level: 'setorial',
    organogramGroup: 'apoio',
    parentId: 'CMTG',
    headerTitle: 'PMMS — COORDENADORIA JURÍDICA (CJur)',
    commanderTitle: 'Coordenador Jurídico',
  },
  {
    id: 'GPA',
    code: 'GPA',
    name: 'Grupamento de Policiamento Aéreo',
    level: 'setorial',
    organogramGroup: 'apoio',
    parentId: 'CMTG',
    headerTitle: 'PMMS — GRUPAMENTO DE POLICIAMENTO AÉREO (GPA)',
    commanderTitle: 'Comandante do GPA',
  },
  {
    id: 'PPM',
    code: 'PPM',
    name: 'Policlínica da Polícia Militar',
    level: 'setorial',
    organogramGroup: 'apoio',
    parentId: 'EMG',
    headerTitle: 'PMMS — POLICLÍNICA DA POLÍCIA MILITAR (PPM)',
    commanderTitle: 'Diretor da PPM',
  },
  {
    id: 'CSM',
    code: 'CSM',
    name: 'Centro de Suprimento e Manutenção',
    level: 'setorial',
    organogramGroup: 'apoio',
    parentId: 'DGPL',
    headerTitle: 'PMMS — CENTRO DE SUPRIMENTO E MANUTENÇÃO (CSM)',
    commanderTitle: 'Chefe do CSM',
  },
  {
    id: 'CMUS',
    code: 'CMus',
    name: 'Corpo Musical da Polícia Militar',
    level: 'setorial',
    organogramGroup: 'apoio',
    parentId: 'DEIP',
    headerTitle: 'PMMS — CORPO MUSICAL DA POLÍCIA MILITAR (CMus)',
    commanderTitle: 'Chefe do CMus',
  },

  // =========================================================================
  // 4. ÓRGÃOS DE EXECUÇÃO — 13 GRANDES COMANDOS (sob Sub Cmt Geral)
  // =========================================================================
  {
    id: 'CPM',
    code: 'CPM',
    name: 'Comando de Policiamento Metropolitano',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO METROPOLITANO (CPM)',
    commanderTitle: 'Comandante do CPM',
  },
  {
    id: 'CPA1',
    code: 'CPA-1',
    name: 'Comando de Policiamento de Área 1',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 1 (CPA-1)',
    commanderTitle: 'Comandante do CPA-1',
  },
  {
    id: 'CPA2',
    code: 'CPA-2',
    name: 'Comando de Policiamento de Área 2',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 2 (CPA-2)',
    commanderTitle: 'Comandante do CPA-2',
  },
  {
    id: 'CPA3',
    code: 'CPA-3',
    name: 'Comando de Policiamento de Área 3',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 3 (CPA-3)',
    commanderTitle: 'Comandante do CPA-3',
  },
  {
    id: 'CPA4',
    code: 'CPA-4',
    name: 'Comando de Policiamento de Área 4',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 4 (CPA-4)',
    commanderTitle: 'Comandante do CPA-4',
  },
  {
    id: 'CPA5',
    code: 'CPA-5',
    name: 'Comando de Policiamento de Área 5',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 5 (CPA-5)',
    commanderTitle: 'Comandante do CPA-5',
  },
  {
    id: 'CPA6',
    code: 'CPA-6',
    name: 'Comando de Policiamento de Área 6',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 6 (CPA-6)',
    commanderTitle: 'Comandante do CPA-6',
  },
  {
    id: 'CPA7',
    code: 'CPA-7',
    name: 'Comando de Policiamento de Área 7',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE ÁREA 7 (CPA-7)',
    commanderTitle: 'Comandante do CPA-7',
  },
  {
    id: 'CPE',
    code: 'CPE',
    name: 'Comando de Policiamento Especializado',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO ESPECIALIZADO (CPE)',
    commanderTitle: 'Comandante do CPE',
  },
  {
    id: 'CPFRON',
    code: 'CPFron',
    name: 'Comando de Policiamento de Fronteira',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO DE FRONTEIRA (CPFron)',
    commanderTitle: 'Comandante do CPFron',
  },
  {
    id: 'CPAMB',
    code: 'CPAmb',
    name: 'Comando de Policiamento Ambiental',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO AMBIENTAL (CPAmb)',
    commanderTitle: 'Comandante do CPAmb',
  },
  {
    id: 'CPRV',
    code: 'CPRv',
    name: 'Comando de Policiamento Rodoviário',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO RODOVIÁRIO (CPRv)',
    commanderTitle: 'Comandante do CPRv',
  },
  {
    id: 'CPRUR',
    code: 'CPRur',
    name: 'Comando de Policiamento Rural',
    level: 'setorial',
    organogramGroup: 'execucao',
    isGrandeComando: true,
    parentId: 'SUBCMTG',
    headerTitle: 'PMMS — COMANDO DE POLICIAMENTO RURAL (CPRur)',
    commanderTitle: 'Comandante do CPRur',
  },

  // =========================================================================
  // 5. ÓRGÃOS DE EXECUÇÃO — OPMs SUBORDINADAS AOS GRANDES COMANDOS (38)
  // =========================================================================
  // --- CPM (9) ---
  {
    id: '1BPM',
    code: '1º BPM',
    name: '1º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 1º BATALHÃO DE POLÍCIA MILITAR (1º BPM)',
    commanderTitle: 'Comandante do 1º BPM',
  },
  {
    id: '9BPM',
    code: '9º BPM',
    name: '9º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 9º BATALHÃO DE POLÍCIA MILITAR (9º BPM)',
    commanderTitle: 'Comandante do 9º BPM',
  },
  {
    id: '10BPM',
    code: '10º BPM',
    name: '10º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 10º BATALHÃO DE POLÍCIA MILITAR (10º BPM)',
    commanderTitle: 'Comandante do 10º BPM',
  },
  {
    id: 'BPMTRAN',
    code: 'BPMTRAN',
    name: 'Batalhão de Polícia Militar de Trânsito',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — BATALHÃO DE POLÍCIA MILITAR DE TRÂNSITO (BPMTRAN)',
    commanderTitle: 'Comandante do BPMTRAN',
  },
  {
    id: '5CIPM',
    code: '5ª CIPM',
    name: '5ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 5ª COMPANHIA INDEPENDENTE DE PM (5ª CIPM)',
    commanderTitle: 'Comandante da 5ª CIPM',
  },
  {
    id: '6CIPM',
    code: '6ª CIPM',
    name: '6ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 6ª COMPANHIA INDEPENDENTE DE PM (6ª CIPM)',
    commanderTitle: 'Comandante da 6ª CIPM',
  },
  {
    id: '8CIPM',
    code: '8ª CIPM',
    name: '8ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 8ª COMPANHIA INDEPENDENTE DE PM (8ª CIPM)',
    commanderTitle: 'Comandante da 8ª CIPM',
  },
  {
    id: '10CIPM',
    code: '10ª CIPM',
    name: '10ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 10ª COMPANHIA INDEPENDENTE DE PM (10ª CIPM)',
    commanderTitle: 'Comandante da 10ª CIPM',
  },
  {
    id: '11CIPM',
    code: '11ª CIPM',
    name: '11ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPM',
    headerTitle: 'PMMS — CPM — 11ª COMPANHIA INDEPENDENTE DE PM (11ª CIPM)',
    commanderTitle: 'Comandante da 11ª CIPM',
  },

  // --- CPA-1 (5) ---
  {
    id: '3BPM',
    code: '3º BPM',
    name: '3º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA1',
    headerTitle: 'PMMS — CPA-1 — 3º BATALHÃO DE POLÍCIA MILITAR (3º BPM)',
    commanderTitle: 'Comandante do 3º BPM',
  },
  {
    id: '14BPM',
    code: '14º BPM',
    name: '14º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA1',
    headerTitle: 'PMMS — CPA-1 — 14º BATALHÃO DE POLÍCIA MILITAR (14º BPM)',
    commanderTitle: 'Comandante do 14º BPM',
  },
  {
    id: '15BPM',
    code: '15º BPM',
    name: '15º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA1',
    headerTitle: 'PMMS — CPA-1 — 15º BATALHÃO DE POLÍCIA MILITAR (15º BPM)',
    commanderTitle: 'Comandante do 15º BPM',
  },
  {
    id: '2CIPM',
    code: '2ª CIPM',
    name: '2ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA1',
    headerTitle: 'PMMS — CPA-1 — 2ª COMPANHIA INDEPENDENTE DE PM (2ª CIPM)',
    commanderTitle: 'Comandante da 2ª CIPM',
  },
  {
    id: '9CIPM',
    code: '9ª CIPM',
    name: '9ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA1',
    headerTitle: 'PMMS — CPA-1 — 9ª COMPANHIA INDEPENDENTE DE PM (9ª CIPM)',
    commanderTitle: 'Comandante da 9ª CIPM',
  },

  // --- CPA-2 (3) ---
  {
    id: '2BPM',
    code: '2º BPM',
    name: '2º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA2',
    headerTitle: 'PMMS — CPA-2 — 2º BATALHÃO DE POLÍCIA MILITAR (2º BPM)',
    commanderTitle: 'Comandante do 2º BPM',
  },
  {
    id: '13BPM',
    code: '13º BPM',
    name: '13º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA2',
    headerTitle: 'PMMS — CPA-2 — 13º BATALHÃO DE POLÍCIA MILITAR (13º BPM)',
    commanderTitle: 'Comandante do 13º BPM',
  },
  {
    id: '13CIPM',
    code: '13ª CIPM',
    name: '13ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA2',
    headerTitle: 'PMMS — CPA-2 — 13ª COMPANHIA INDEPENDENTE DE PM (13ª CIPM)',
    commanderTitle: 'Comandante da 13ª CIPM',
  },

  // --- CPA-3 (2) ---
  {
    id: '6BPM',
    code: '6º BPM',
    name: '6º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA3',
    headerTitle: 'PMMS — CPA-3 — 6º BATALHÃO DE POLÍCIA MILITAR (6º BPM)',
    commanderTitle: 'Comandante do 6º BPM',
  },
  {
    id: '7BPM',
    code: '7º BPM',
    name: '7º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA3',
    headerTitle: 'PMMS — CPA-3 — 7º BATALHÃO DE POLÍCIA MILITAR (7º BPM)',
    commanderTitle: 'Comandante do 7º BPM',
  },

  // --- CPA-4 (3) ---
  {
    id: '4BPM',
    code: '4º BPM',
    name: '4º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA4',
    headerTitle: 'PMMS — CPA-4 — 4º BATALHÃO DE POLÍCIA MILITAR (4º BPM)',
    commanderTitle: 'Comandante do 4º BPM',
  },
  {
    id: '3CIPM',
    code: '3ª CIPM',
    name: '3ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA4',
    headerTitle: 'PMMS — CPA-4 — 3ª COMPANHIA INDEPENDENTE DE PM (3ª CIPM)',
    commanderTitle: 'Comandante da 3ª CIPM',
  },
  {
    id: '14CIPM',
    code: '14ª CIPM',
    name: '14ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA4',
    headerTitle: 'PMMS — CPA-4 — 14ª COMPANHIA INDEPENDENTE DE PM (14ª CIPM)',
    commanderTitle: 'Comandante da 14ª CIPM',
  },

  // --- CPA-5 (3) ---
  {
    id: '8BPM',
    code: '8º BPM',
    name: '8º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA5',
    headerTitle: 'PMMS — CPA-5 — 8º BATALHÃO DE POLÍCIA MILITAR (8º BPM)',
    commanderTitle: 'Comandante do 8º BPM',
  },
  {
    id: '12BPM',
    code: '12º BPM',
    name: '12º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA5',
    headerTitle: 'PMMS — CPA-5 — 12º BATALHÃO DE POLÍCIA MILITAR (12º BPM)',
    commanderTitle: 'Comandante do 12º BPM',
  },
  {
    id: '7CIPM',
    code: '7ª CIPM',
    name: '7ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA5',
    headerTitle: 'PMMS — CPA-5 — 7ª COMPANHIA INDEPENDENTE DE PM (7ª CIPM)',
    commanderTitle: 'Comandante da 7ª CIPM',
  },

  // --- CPA-6 (3) ---
  {
    id: '5BPM',
    code: '5º BPM',
    name: '5º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA6',
    headerTitle: 'PMMS — CPA-6 — 5º BATALHÃO DE POLÍCIA MILITAR (5º BPM)',
    commanderTitle: 'Comandante do 5º BPM',
  },
  {
    id: '4CIPM',
    code: '4ª CIPM',
    name: '4ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA6',
    headerTitle: 'PMMS — CPA-6 — 4ª COMPANHIA INDEPENDENTE DE PM (4ª CIPM)',
    commanderTitle: 'Comandante da 4ª CIPM',
  },
  {
    id: '12CIPM',
    code: '12ª CIPM',
    name: '12ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA6',
    headerTitle: 'PMMS — CPA-6 — 12ª COMPANHIA INDEPENDENTE DE PM (12ª CIPM)',
    commanderTitle: 'Comandante da 12ª CIPM',
  },

  // --- CPA-7 (2) ---
  {
    id: '11BPM',
    code: '11º BPM',
    name: '11º Batalhão de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA7',
    headerTitle: 'PMMS — CPA-7 — 11º BATALHÃO DE POLÍCIA MILITAR (11º BPM)',
    commanderTitle: 'Comandante do 11º BPM',
  },
  {
    id: '1CIPM',
    code: '1ª CIPM',
    name: '1ª Companhia Independente de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPA7',
    headerTitle: 'PMMS — CPA-7 — 1ª COMPANHIA INDEPENDENTE DE PM (1ª CIPM)',
    commanderTitle: 'Comandante da 1ª CIPM',
  },

  // --- CPE (3) ---
  {
    id: 'BOPE',
    code: 'BOPE',
    name: 'Batalhão de Operações Policiais Especiais',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPE',
    headerTitle: 'PMMS — CPE — BATALHÃO DE OPERAÇÕES POLICIAIS ESPECIAIS (BOPE)',
    commanderTitle: 'Comandante do BOPE',
  },
  {
    id: 'BPMCHQ',
    code: 'BPMChq',
    name: 'Batalhão de Polícia Militar de Choque',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPE',
    headerTitle: 'PMMS — CPE — BATALHÃO DE POLÍCIA MILITAR DE CHOQUE (BPMChq)',
    commanderTitle: 'Comandante do BPMChq',
  },
  {
    id: 'EIPMMONT',
    code: 'EIPMMont',
    name: 'Esquadrão Independente de Polícia Militar Montada',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPE',
    headerTitle:
      'PMMS — CPE — ESQUADRÃO INDEPENDENTE DE POLÍCIA MILITAR MONTADA (EIPMMont)',
    commanderTitle: 'Comandante do EIPMMont',
  },

  // --- CPFron (1) ---
  {
    id: 'DOF',
    code: 'DOF',
    name: 'Departamento de Operações de Fronteira',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPFRON',
    headerTitle: 'PMMS — CPFron — DEPARTAMENTO DE OPERAÇÕES DE FRONTEIRA (DOF)',
    commanderTitle: 'Diretor do DOF',
  },

  // --- CPAmb (2) ---
  {
    id: '1BPMA',
    code: '1º BPMA',
    name: '1º Batalhão de Polícia Militar Ambiental',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPAMB',
    headerTitle: 'PMMS — CPAmb — 1º BATALHÃO DE POLÍCIA MILITAR AMBIENTAL (1º BPMA)',
    commanderTitle: 'Comandante do 1º BPMA',
  },
  {
    id: '2BPMA',
    code: '2º BPMA',
    name: '2º Batalhão de Polícia Militar Ambiental',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPAMB',
    headerTitle: 'PMMS — CPAmb — 2º BATALHÃO DE POLÍCIA MILITAR AMBIENTAL (2º BPMA)',
    commanderTitle: 'Comandante do 2º BPMA',
  },

  // --- CPRv (1) ---
  {
    id: 'BPMRV',
    code: 'BPMRv',
    name: 'Batalhão de Polícia Militar Rodoviária',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPRV',
    headerTitle: 'PMMS — CPRv — BATALHÃO DE POLÍCIA MILITAR RODOVIÁRIA (BPMRv)',
    commanderTitle: 'Comandante do BPMRv',
  },

  // --- CPRur (1) ---
  {
    id: 'BPMRU',
    code: 'BPMRu',
    name: 'Batalhão de Polícia Militar Rural',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'CPRUR',
    headerTitle: 'PMMS — CPRur — BATALHÃO DE POLÍCIA MILITAR RURAL (BPMRu)',
    commanderTitle: 'Comandante do BPMRu',
  },

  // =========================================================================
  // 6. ÓRGÃOS DE EXECUÇÃO — ENSINO (4, sob DEIP -> APM)
  // =========================================================================
  {
    id: 'APM',
    code: 'APM',
    name: 'Academia de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'DEIP',
    headerTitle: 'PMMS — DEIP — ACADEMIA DE POLÍCIA MILITAR (APM)',
    commanderTitle: 'Comandante da APM',
  },
  {
    id: 'ISPM',
    code: 'ISPM',
    name: 'Instituto Superior de Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'APM',
    headerTitle: 'PMMS — DEIP — APM — INSTITUTO SUPERIOR DE POLÍCIA MILITAR (ISPM)',
    commanderTitle: 'Diretor do ISPM',
  },
  {
    id: 'CEFAP',
    code: 'CEFAP',
    name: 'Centro de Formação e Aperfeiçoamento de Praças',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'APM',
    headerTitle:
      'PMMS — DEIP — APM — CENTRO DE FORMAÇÃO E APERFEIÇOAMENTO DE PRAÇAS (CEFAP)',
    commanderTitle: 'Comandante do CEFAP',
  },
  {
    id: 'CTPM',
    code: 'CTPM',
    name: 'Colégio Tiradentes da Polícia Militar',
    level: 'operacional',
    organogramGroup: 'execucao',
    parentId: 'APM',
    headerTitle:
      'PMMS — DEIP — APM — COLÉGIO TIRADENTES DA POLÍCIA MILITAR (CTPM)',
    commanderTitle: 'Diretor do CTPM',
  },
];

export const ORG_UNIT_MAP = new Map<string, OrgUnit>(
  PMMS_ORG_UNITS.map((u) => [u.id, u])
);

/** Mapeia IDs legados (anteriores à adoção integral do Organograma LC 190/2014) */
export function normalizeLegacyUnitId(unitId: string): string {
  const legacyMap: Record<string, string> = {
    '1BPM-P3': '1BPM',
    '9BPM-P3': '9BPM',
    'APM-DE': 'APM',
    DAL: 'DGPL',
    ACS: 'PM5',
    BPMA: '1BPMA',
  };
  return legacyMap[unitId] ?? unitId;
}

export const SIMULATED_USERS: SimulatedUser[] = [
  {
    id: 'usr-dpe',
    name: 'Equipe DPE (Homologador)',
    rankAndName: 'Homologador DPE',
    matricula: '131636021',
    role: 'dpe_admin',
    unitId: 'DPE',
  },
  {
    id: 'usr-pm2',
    name: 'Equipe PM-2 (Auditoria)',
    rankAndName: 'Auditor PM-2',
    matricula: '127755021',
    role: 'pm2_auditor',
    unitId: 'PM2',
  },
  {
    id: 'usr-cpm',
    name: 'Gestor CPM (Dono OE 1)',
    rankAndName: 'Gestor CPM',
    matricula: '101420021',
    role: 'gestor_tatico',
    unitId: 'CPM',
  },
  {
    id: 'usr-deip',
    name: 'Gestor DEIP (Dono OE 14)',
    rankAndName: 'Gestor DEIP',
    matricula: '104890021',
    role: 'gestor_tatico',
    unitId: 'DEIP',
  },
  {
    id: 'usr-executor-opm',
    name: 'Executor OPM',
    rankAndName: 'Executor OPM',
    matricula: '382140021',
    role: 'executor',
    unitId: '1BPM',
  },
];

export const DEFAULT_USER_ID = 'usr-dpe';

export function getOrgUnit(unitId?: string): OrgUnit | undefined {
  if (!unitId) return undefined;
  return ORG_UNIT_MAP.get(unitId) ?? ORG_UNIT_MAP.get(normalizeLegacyUnitId(unitId));
}

export function getOrgUnitLabel(unitId?: string): string {
  const unit = getOrgUnit(unitId);
  return unit ? `${unit.code} — ${unit.name}` : unitId || 'Não definida';
}

export function getDescendantUnitIds(rootUnitId: string): string[] {
  const normalizedRoot = normalizeLegacyUnitId(rootUnitId);
  const visited = new Set<string>([normalizedRoot]);
  const queue = [normalizedRoot];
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
  let cursor = getOrgUnit(unitId);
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
    'OE-02': 'DOP',
    'OE-03': 'CPAMB',
    'OE-04': 'DPCOM',
    'OE-05': 'PM5',
    'OE-06': 'EMG',
    'OE-07': 'DPE',
    'OE-08': 'DPE',
    'OE-09': 'DGPL',
    'OE-10': 'DOP',
    'OE-11': 'DSGI',
    'OE-12': 'DGP',
    'OE-13': 'DSAU',
    'OE-14': 'DEIP',
    'OE-15': 'DGP',
    'OE-16': 'DF',
    'OE-17': 'DGPL',
    'OE-18': 'DF',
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
