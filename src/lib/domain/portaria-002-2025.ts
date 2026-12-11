import { PEI_FULL_INITIATIVES_BY_OE, PEI_IDENTITY } from './pei-completo';
import type {
  BscPerspective,
  IndicatorDefinition,
  ReferencePeriodOption,
  StrategicCycle,
  StrategicObjective,
} from './types';

export { PEI_IDENTITY };

export const PORTARIA_METADATA = {
  title: 'PORTARIA NORMATIVA Nº 002/GABCMTG/2025, DE 30 DE DEZEMBRO DE 2025',
  shortTitle: 'Portaria Normativa Nº 002/GABCMTG/2025',
  instrument: 'Desdobramento Estratégico (DDE 2026-2027)',
  institution: 'Polícia Militar do Estado de Mato Grosso do Sul (PMMS)',
  publication: 'BCG Nº 241, de 31 de dezembro de 2025 (Páginas 4 a 8)',
  legalBasis:
    'Incisos I e VIII do Art. 10 da Lei Complementar nº 190, de 04 de abril de 2014',
  authority: 'RENATO DOS ANJOS GARNES – Coronel QOPM, Comandante-Geral da PMMS',
  locationDate: 'Campo Grande - MS, 30 de dezembro de 2025',
  biennium: '2026–2027',
} as const;

export const PERSPECTIVE_META: Record<
  BscPerspective,
  {
    id: BscPerspective;
    label: string;
    shortLabel: string;
    description: string;
    accentColor: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  sociedade: {
    id: 'sociedade',
    label: 'Sociedade e Resultados',
    shortLabel: 'Sociedade',
    description:
      'Redução criminal, tempo de resposta, meio ambiente, polícia comunitária e imagem institucional (OE 1 a OE 5).',
    accentColor: '#0F4C81',
    badgeBg: 'bg-sky-50 border-sky-200',
    badgeText: 'text-sky-900',
  },
  processos: {
    id: 'processos',
    label: 'Processos Internos e Governança',
    shortLabel: 'Processos Internos',
    description:
      'Gestão administrativa/operacional, governança, processos (POP/PAP), infraestrutura, COPOM e TI (OE 6 a OE 11).',
    accentColor: '#1E3A8A',
    badgeBg: 'bg-indigo-50 border-indigo-200',
    badgeText: 'text-indigo-900',
  },
  pessoas: {
    id: 'pessoas',
    label: 'Pessoas, Ensino e Competências',
    shortLabel: 'Pessoas e Ensino',
    description:
      'Valorização profissional, saúde ocupacional, qualidade do ensino (APM/CEFAP) e gestão de talentos (OE 12 a OE 15).',
    accentColor: '#0F766E',
    badgeBg: 'bg-teal-50 border-teal-200',
    badgeText: 'text-teal-900',
  },
  orcamento: {
    id: 'orcamento',
    label: 'Orçamento, Custeio e Captação',
    shortLabel: 'Orçamento e Finanças',
    description:
      'Controle orçamentário, racionalização de energia/água e captação de convênios e emendas (OE 16 a OE 18).',
    accentColor: '#B45309',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-900',
  },
};

export const PERSPECTIVE_ORDER: BscPerspective[] = [
  'sociedade',
  'processos',
  'pessoas',
  'orcamento',
];

export const REFERENCE_PERIODS: ReferencePeriodOption[] = [
  { code: '2026-Q1', label: '1º Trimestre / 2026', shortLabel: '1º Tri/26', year: 2026, kind: 'trimestral' },
  { code: '2026-Q2', label: '2º Trimestre / 2026', shortLabel: '2º Tri/26', year: 2026, kind: 'trimestral' },
  { code: '2026-Q3', label: '3º Trimestre / 2026', shortLabel: '3º Tri/26', year: 2026, kind: 'trimestral' },
  { code: '2026-Q4', label: '4º Trimestre / 2026', shortLabel: '4º Tri/26', year: 2026, kind: 'trimestral' },
  { code: '2027-Q1', label: '1º Trimestre / 2027', shortLabel: '1º Tri/27', year: 2027, kind: 'trimestral' },
  { code: '2027-Q2', label: '2º Trimestre / 2027', shortLabel: '2º Tri/27', year: 2027, kind: 'trimestral' },
  { code: '2027-Q3', label: '3º Trimestre / 2027', shortLabel: '3º Tri/27', year: 2027, kind: 'trimestral' },
  { code: '2027-Q4', label: '4º Trimestre / 2027', shortLabel: '4º Tri/27', year: 2027, kind: 'trimestral' },
];

const RAW_STRATEGIC_OBJECTIVES: StrategicObjective[] = [
  {
    id: 'OE-01',
    number: 1,
    code: 'OE 1',
    title:
      'Contribuir para a redução de crime violento e aumento da sensação de segurança no Estado de Mato Grosso do Sul.',
    perspective: 'sociedade',
    initiatives: [
      {
        code: 'OE1.IE1',
        description:
          'Reestruturar o policiamento de radiopatrulha nas cidades e o policiamento comunitário.',
      },
      {
        code: 'OE1.IE3',
        description:
          'Reestruturar o policiamento ostensivo nas fronteiras e divisas.',
      },
      {
        code: 'OE1.IE6',
        description: 'Aumentar a capacidade da atividade de inteligência.',
      },
      {
        code: 'OE1.IE12',
        description:
          'Aumentar a capacidade de enfrentamento à violência contra as mulheres e grupos vulneráveis.',
      },
    ],
    indicators: [
      {
        id: 'IND-01.1',
        objectiveId: 'OE-01',
        code: 'IND 1.1',
        name: 'Índice de Homicídio Doloso na área da OPM por 100 mil habitantes',
        metaLabel: 'Meta 2027: Menor que 16,5',
        ruleType: 'max_threshold',
        targetValue: 16.5,
        unit: 'por 100 mil hab.',
        decimals: 2,
        inputHelper: 'none',
        defaultResponsible: 'EMG / DGO / Grandes Comandos',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-01.2',
        objectiveId: 'OE-01',
        code: 'IND 1.2',
        name: 'Índice de Feminicídio por 100 mil habitantes',
        metaLabel: 'Meta 2027: Menor que 2,59',
        ruleType: 'max_threshold',
        targetValue: 2.59,
        unit: 'por 100 mil hab.',
        decimals: 2,
        inputHelper: 'none',
        defaultResponsible: 'EMG / PROMUSE / DGO',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-01.3',
        objectiveId: 'OE-01',
        code: 'IND 1.3',
        name: 'Morte no trânsito por 100 mil habitantes',
        metaLabel: 'Meta 2027: Menor que 9,8',
        ruleType: 'max_threshold',
        targetValue: 9.8,
        unit: 'por 100 mil hab.',
        decimals: 2,
        inputHelper: 'none',
        defaultResponsible: 'BPMTran / BPMRv / DGO',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-01.4',
        objectiveId: 'OE-01',
        code: 'IND 1.4',
        name: 'Roubo e furto de celular por 100 mil habitantes',
        metaLabel: 'Meta 2027: Menor que 430',
        ruleType: 'max_threshold',
        targetValue: 430,
        unit: 'por 100 mil hab.',
        decimals: 1,
        inputHelper: 'none',
        defaultResponsible: 'DGO / Grandes Comandos',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-02',
    number: 2,
    code: 'OE 2',
    title: 'Reduzir o custo e o tempo do atendimento de ocorrências policiais.',
    perspective: 'sociedade',
    initiatives: [
      {
        code: 'OE2.IE1',
        description:
          'Reestruturar o policiamento ostensivo da Capital para atendimento de crimes de menor potencial ofensivo.',
      },
      {
        code: 'OE2.IE2',
        description:
          'Reestruturar o policiamento ostensivo no interior para atendimento de crimes de menor potencial ofensivo.',
      },
    ],
    indicators: [
      {
        id: 'IND-02.1',
        objectiveId: 'OE-02',
        code: 'IND 2.1',
        name: 'Tempo de Resposta de Atendimento de Ocorrência (Da solicitação via 190 até a liberação da guarnição de serviço)',
        metaLabel: 'Meta: Menor que 2 horas',
        ruleType: 'max_threshold',
        targetValue: 2,
        unit: 'horas',
        decimals: 2,
        inputHelper: 'hours_minutes',
        defaultResponsible: 'COPOM / DGO',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-02.2',
        objectiveId: 'OE-02',
        code: 'IND 2.2',
        name: 'Eficiência Operacional COPOM (Demanda via 190 / Atendimento da guarnição de serviço)',
        metaLabel: 'Meta: 100% das ocorrências atendidas',
        ruleType: 'percentage_target',
        targetValue: 100,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Ocorrências atendidas pela guarnição',
        denominatorLabel: 'Total de demandas via 190',
        defaultResponsible: 'COPOM / DGO',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-03',
    number: 3,
    code: 'OE 3',
    title:
      'Promover a proteção do meio ambiente e a sustentabilidade ambiental.',
    perspective: 'sociedade',
    initiatives: [
      {
        code: 'OE3.IE1',
        description: 'Ampliar e reestruturar a fiscalização do meio ambiente.',
      },
      {
        code: 'OE3.IE2',
        description:
          'Ampliar e reestruturar a educação ambiental no Estado de Mato Grosso do Sul.',
      },
    ],
    indicators: [
      {
        id: 'IND-03.1',
        objectiveId: 'OE-03',
        code: 'IND 3.1',
        name: 'Quantidade de ações de Fiscalização ambiental',
        metaLabel: 'Meta 2027: Aumentar em 5%',
        ruleType: 'percent_increase',
        targetPercentChange: 5,
        unit: 'ações',
        decimals: 0,
        inputHelper: 'none',
        defaultResponsible: 'BPMA / CPAmb',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-03.2',
        objectiveId: 'OE-03',
        code: 'IND 3.2',
        name: 'Quantidade de ações de Educação/Prevenção ambiental',
        metaLabel: 'Meta 2027: Aumentar em 5%',
        ruleType: 'percent_increase',
        targetPercentChange: 5,
        unit: 'ações',
        decimals: 0,
        inputHelper: 'none',
        defaultResponsible: 'BPMA / CPAmb',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-04',
    number: 4,
    code: 'OE 4',
    title: 'Fomentar estratégias de aproximação da polícia com a sociedade.',
    perspective: 'sociedade',
    initiatives: [
      {
        code: 'OE4.IE1',
        description:
          'Ampliar a atuação da Polícia Militar com a sociedade tendo como base a filosofia de polícia comunitária.',
      },
      {
        code: 'OE4.IE2',
        description:
          'Ampliar a participação institucional nos conselhos estaduais.',
      },
    ],
    indicators: [
      {
        id: 'IND-04.1',
        objectiveId: 'OE-04',
        code: 'IND 4.1',
        name: 'Quantidade de participação em conselhos de segurança e ordem pública',
        metaLabel: 'Meta 2027: Aumentar em 7%',
        ruleType: 'percent_increase',
        targetPercentChange: 7,
        unit: 'participações',
        decimals: 0,
        inputHelper: 'none',
        defaultResponsible: 'DPCom / Grandes Comandos',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-04.2',
        objectiveId: 'OE-04',
        code: 'IND 4.2',
        name: 'Quantidade de atendimento de pessoas na prevenção primária',
        metaLabel: 'Meta 2027: Aumentar em 5%',
        ruleType: 'percent_increase',
        targetPercentChange: 5,
        unit: 'pessoas',
        decimals: 0,
        inputHelper: 'none',
        defaultResponsible: 'DPCom / PROERD / Polícia Comunitária',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-05',
    number: 5,
    code: 'OE 5',
    title: 'Fortalecer a imagem da instituição.',
    perspective: 'sociedade',
    initiatives: [
      {
        code: 'OE5.IE1',
        description: 'Fortalecer a comunicação social institucional.',
      },
      {
        code: 'OE5.IE2',
        description:
          'Consolidar e modernizar a imagem institucional alicerçada com a missão constitucional de polícia ostensiva.',
      },
    ],
    indicators: [
      {
        id: 'IND-05.1',
        objectiveId: 'OE-05',
        code: 'IND 5.1',
        name: 'Engajamento nas redes sociais (Seguidores, Contas alcançadas e Compartilhamentos)',
        metaLabel: 'Meta: Aumentar em 10% cada métrica',
        ruleType: 'percent_increase',
        targetPercentChange: 10,
        unit: 'métricas',
        decimals: 0,
        inputHelper: 'multi_metric',
        subMetrics: [
          { id: 'seguidores', label: 'Seguidores', unit: 'seguidores' },
          { id: 'contas_alcancadas', label: 'Contas alcançadas', unit: 'contas' },
          { id: 'compartilhamentos', label: 'Compartilhamentos', unit: 'compartilhamentos' },
        ],
        defaultResponsible: 'ACS / PM-5',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-05.2',
        objectiveId: 'OE-05',
        code: 'IND 5.2',
        name: 'Presença institucional em eventos externos e entrevistas',
        metaLabel: 'Meta: Aumentar em 5%',
        ruleType: 'percent_increase',
        targetPercentChange: 5,
        unit: 'eventos/entrevistas',
        decimals: 0,
        inputHelper: 'none',
        defaultResponsible: 'ACS / PM-5',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-05.3',
        objectiveId: 'OE-05',
        code: 'IND 5.3',
        name: 'Número de participantes em eventos institucionais da PM (corridas, concertos, festas etc.)',
        metaLabel: 'Meta: Aumentar em 5%',
        ruleType: 'percent_increase',
        targetPercentChange: 5,
        unit: 'participantes',
        decimals: 0,
        inputHelper: 'none',
        defaultResponsible: 'ACS / PM-5 / Cerimonial',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-06',
    number: 6,
    code: 'OE 6',
    title: 'Melhorar a gestão administrativa e operacional.',
    perspective: 'processos',
    initiatives: [
      {
        code: 'OE6.IE1',
        description: 'Reestruturar a gestão de pessoas.',
      },
      {
        code: 'OE6.IE2',
        description: 'Reestruturar a gestão de operações.',
      },
      {
        code: 'OE6.IE3',
        description: 'Reestruturar a gestão administrativa.',
      },
    ],
    indicators: [
      {
        id: 'IND-06.1',
        objectiveId: 'OE-06',
        code: 'IND 6.1',
        name: 'Número de programas de policiamento revisados',
        metaLabel: 'Meta 2027: 100% revisados',
        ruleType: 'percentage_target',
        targetValue: 100,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Programas de policiamento revisados',
        denominatorLabel: 'Total de programas previstos',
        defaultResponsible: 'EMG / PM-3 / DGO',
        defaultFrequency: 'Semestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-07',
    number: 7,
    code: 'OE 7',
    title: 'Consolidar a gestão estratégica.',
    perspective: 'processos',
    initiatives: [
      {
        code: 'OE7.IE1',
        description: 'Implantar e sistematizar a gestão estratégica da PMMS.',
      },
      {
        code: 'OE7.IE2',
        description: 'Criar o modelo de excelência em gestão.',
      },
      {
        code: 'OE7.IE3',
        description:
          'Implementar a Política de Gestão de Risco no âmbito da governança.',
      },
      {
        code: 'OE7.IE4',
        description: 'Aprovar o plano de governança.',
      },
    ],
    indicators: [
      {
        id: 'IND-07.1',
        objectiveId: 'OE-07',
        code: 'IND 7.1',
        name: 'Nível de maturidade do MEG',
        metaLabel: 'Meta 2027: Atingir 125 pontos',
        ruleType: 'min_target',
        targetValue: 125,
        unit: 'pontos',
        decimals: 1,
        inputHelper: 'none',
        defaultResponsible: 'EMG / Assessoria de Gestão Estratégica',
        defaultFrequency: 'Semestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-07.2',
        objectiveId: 'OE-07',
        code: 'IND 7.2',
        name: 'Nível de Maturidade da gestão pública gov',
        metaLabel: 'Meta 2027: Atingir 60% dos pré-requisitos (validação)',
        ruleType: 'percentage_target',
        targetValue: 60,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Pré-requisitos validados',
        denominatorLabel: 'Total de pré-requisitos gov',
        defaultResponsible: 'EMG / Governança Institucional',
        defaultFrequency: 'Semestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-07.3',
        objectiveId: 'OE-07',
        code: 'IND 7.3',
        name: 'Número de unidades com plano de gestão',
        metaLabel: 'Meta 2027: 100% das unidades',
        ruleType: 'percentage_target',
        targetValue: 100,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Unidades com plano de gestão aprovado',
        denominatorLabel: 'Total de unidades da PMMS',
        defaultResponsible: 'EMG / Subcomando-Geral',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-08',
    number: 8,
    code: 'OE 8',
    title: 'Implementar gestão por processos.',
    perspective: 'processos',
    initiatives: [
      {
        code: 'OE8.IE1',
        description: 'Racionalizar os processos.',
      },
      {
        code: 'OE8.IE2',
        description: 'Racionalizar as estruturas organizacionais.',
      },
    ],
    indicators: [
      {
        id: 'IND-08.1',
        objectiveId: 'OE-08',
        code: 'IND 8.1',
        name: 'Número de processos finalísticos mapeados (Ambiente Operacional - POP)',
        metaLabel: 'Meta: 20% mapeados',
        ruleType: 'percentage_target',
        targetValue: 20,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Processos finalísticos (POP) mapeados',
        denominatorLabel: 'Total de processos finalísticos inventariados',
        defaultResponsible: 'EMG / Escritório de Processos / DGO',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-08.2',
        objectiveId: 'OE-08',
        code: 'IND 8.2',
        name: 'Número de processos de suporte mapeados (Ambiente Administrativo - PAP)',
        metaLabel: 'Meta: 20% mapeados',
        ruleType: 'percentage_target',
        targetValue: 20,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Processos de suporte (PAP) mapeados',
        denominatorLabel: 'Total de processos de suporte inventariados',
        defaultResponsible: 'EMG / Escritório de Processos / Diretorias',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-09',
    number: 9,
    code: 'OE 9',
    title:
      'Promover a reestruturação da infraestrutura, logística e setor operacional.',
    perspective: 'processos',
    initiatives: [
      {
        code: 'OE9.IE1 a IE4',
        description:
          'Reestruturar Unidades de Policiamento Especializado, Aéreo, Capital e Interior.',
      },
      {
        code: 'OE9.IE10',
        description: 'Proporcionar a segurança das instalações.',
      },
    ],
    indicators: [
      {
        id: 'IND-09.1',
        objectiveId: 'OE-09',
        code: 'IND 9.1',
        name: 'Número de projetos de melhoria de condições de trabalho (infraestrutura, logística, fardamento, EPI e armamento)',
        metaLabel: 'Meta 2027: 50% de unidades com projetos prontos',
        ruleType: 'percentage_target',
        targetValue: 50,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Unidades com projetos prontos',
        denominatorLabel: 'Total de unidades previstas',
        defaultResponsible: 'DAL / PM-4 / Engenharia',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-10',
    number: 10,
    code: 'OE 10',
    title: 'Ampliar a capacidade de atendimento do COPOM em todas as cidades.',
    perspective: 'processos',
    initiatives: [
      {
        code: 'OE10.IE1',
        description: 'Estruturar o Centro de Comando e Controle na capital.',
      },
      {
        code: 'OE10.IE2',
        description:
          'Estruturar o Centro de Comando e Controle nas cidades do interior.',
      },
    ],
    indicators: [
      {
        id: 'IND-10.1',
        objectiveId: 'OE-10',
        code: 'IND 10.1',
        name: 'Taxa de COPOM’s com protocolos de atendimento e despacho padronizados',
        metaLabel: 'Meta 2027: 100% das unidades padronizadas',
        ruleType: 'percentage_target',
        targetValue: 100,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'COPOMs com protocolos padronizados',
        denominatorLabel: 'Total de COPOMs do Estado',
        defaultResponsible: 'COPOM / DGO',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-10.2',
        objectiveId: 'OE-10',
        code: 'IND 10.2',
        name: 'Taxa implementação de COPOM’s Regionais (Grandes Comandos)',
        metaLabel: 'Meta 2027: 25% dos COPOM’s',
        ruleType: 'percentage_target',
        targetValue: 25,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'COPOMs Regionais implementados',
        denominatorLabel: 'Total de COPOMs / Grandes Comandos',
        defaultResponsible: 'COPOM / DGO / DTIC',
        defaultFrequency: 'Semestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-11',
    number: 11,
    code: 'OE 11',
    title: 'Adequar a infraestrutura tecnológica às necessidades institucionais.',
    perspective: 'processos',
    initiatives: [
      {
        code: 'OE11.IE1',
        description:
          'Ampliar as capacidades de armazenamento, proteção e utilização de dados.',
      },
      {
        code: 'OE11.IE2',
        description:
          'Proporcionar o local adequado para a atividade tecnológica.',
      },
    ],
    indicators: [
      {
        id: 'IND-11.1',
        objectiveId: 'OE-11',
        code: 'IND 11.1',
        name: 'Protocolo de segurança cibernético publicado',
        metaLabel: 'Meta 2027: 100% publicado',
        ruleType: 'percentage_target',
        targetValue: 100,
        unit: '%',
        decimals: 0,
        inputHelper: 'none',
        defaultResponsible: 'DTIC / Segurança da Informação',
        defaultFrequency: 'Semestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-11.2',
        objectiveId: 'OE-11',
        code: 'IND 11.2',
        name: 'Data center em pleno funcionamento',
        metaLabel: 'Meta 2027: 100% de funcionamento',
        ruleType: 'percentage_target',
        targetValue: 100,
        unit: '%',
        decimals: 1,
        inputHelper: 'none',
        defaultResponsible: 'DTIC',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-12',
    number: 12,
    code: 'OE 12',
    title: 'Valorizar o profissional de segurança pública.',
    perspective: 'pessoas',
    initiatives: [
      {
        code: 'OE12.IE6',
        description:
          'Implementar o Programa de Saúde Ocupacional (PSOPM).',
      },
      {
        code: 'OE12.IE9',
        description: 'Criar Programa para Redução do Absenteísmo.',
      },
    ],
    indicators: [
      {
        id: 'IND-12.1',
        objectiveId: 'OE-12',
        code: 'IND 12.1',
        name: 'Taxa de implementação do PSOPM',
        metaLabel: 'Meta 2027: 25% implementado',
        ruleType: 'percentage_target',
        targetValue: 25,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Etapas/unidades do PSOPM implementadas',
        denominatorLabel: 'Total de etapas/unidades previstas',
        defaultResponsible: 'DS / DGP / PSOPM',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-12.2',
        objectiveId: 'OE-12',
        code: 'IND 12.2',
        name: 'Taxa de redução de absenteísmo',
        metaLabel: 'Meta: Redução de 10%',
        ruleType: 'percent_reduction',
        targetPercentChange: 10,
        unit: '% absenteísmo',
        decimals: 2,
        inputHelper: 'none',
        defaultResponsible: 'DGP / DS / Junta Médica',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-13',
    number: 13,
    code: 'OE 13',
    title:
      'Aumentar a qualidade técnica científica dos cursos da APM e CEFAP.',
    perspective: 'pessoas',
    initiatives: [
      {
        code: 'OE13.IE1',
        description:
          'Fomentar termos de cooperação técnica entre instituições de ensino superior com a PM.',
      },
      {
        code: 'OE13.IE2',
        description:
          'Aperfeiçoar o sistema de ensino, pesquisa e extensão da PMMS.',
      },
    ],
    indicators: [
      {
        id: 'IND-13.1',
        objectiveId: 'OE-13',
        code: 'IND 13.1',
        name: 'Número de capacitações em parcerias com organizações de ensino',
        metaLabel: 'Meta 2027: Aumentar em 10% o número de capacitações',
        ruleType: 'percent_increase',
        targetPercentChange: 10,
        unit: 'capacitações',
        decimals: 0,
        inputHelper: 'none',
        defaultResponsible: 'DEIP / APM / CEFAP',
        defaultFrequency: 'Semestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-14',
    number: 14,
    code: 'OE 14',
    title: 'Promover o nivelamento de conhecimento e treinamento continuado.',
    perspective: 'pessoas',
    initiatives: [
      {
        code: 'OE14.IE1',
        description:
          'Capacitar continuadamente policiais para os tipos de Policiamento Ostensivo.',
      },
      {
        code: 'OE14.IE4',
        description:
          'Fomentar simpósios, seminários, workshops e encontros de interesse institucional.',
      },
    ],
    indicators: [
      {
        id: 'IND-14.1',
        objectiveId: 'OE-14',
        code: 'IND 14.1',
        name: 'Percentual de unidades com plano de desenvolvimento de competência implementado',
        metaLabel: 'Meta 2027: 50% das unidades',
        ruleType: 'percentage_target',
        targetValue: 50,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Unidades com plano implementado',
        denominatorLabel: 'Total de unidades da PMMS',
        defaultResponsible: 'DEIP / DGP',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-14.2',
        objectiveId: 'OE-14',
        code: 'IND 14.2',
        name: 'Número de eventos institucionais de nivelamento de conhecimento',
        metaLabel: 'Meta 2027: 4 eventos',
        ruleType: 'min_target',
        targetValue: 4,
        unit: 'eventos',
        decimals: 0,
        inputHelper: 'none',
        defaultResponsible: 'DEIP / APM / CEFAP',
        defaultFrequency: 'Semestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-15',
    number: 15,
    code: 'OE 15',
    title: 'Promover a Gestão de Talentos e Competências.',
    perspective: 'pessoas',
    initiatives: [
      {
        code: 'OE15.IE1',
        description: 'Implementar os indicadores de gestão de pessoas.',
      },
      {
        code: 'OE15.IE3',
        description: 'Implementar a gestão de talentos.',
      },
    ],
    indicators: [
      {
        id: 'IND-15.1',
        objectiveId: 'OE-15',
        code: 'IND 15.1',
        name: 'Percentual de indicadores de gestão de pessoas implementado',
        metaLabel: 'Meta 2027: 75% dos indicadores',
        ruleType: 'percentage_target',
        targetValue: 75,
        unit: '%',
        decimals: 1,
        inputHelper: 'ratio_percent',
        numeratorLabel: 'Indicadores de gestão de pessoas implementados',
        denominatorLabel: 'Total de indicadores mapeados',
        defaultResponsible: 'DGP / PM-1',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-15.2',
        objectiveId: 'OE-15',
        code: 'IND 15.2',
        name: 'Percentual de implantação do sistema de gestão de talentos',
        metaLabel: 'Meta 2027: 25%',
        ruleType: 'percentage_target',
        targetValue: 25,
        unit: '%',
        decimals: 1,
        inputHelper: 'none',
        defaultResponsible: 'DGP / DTIC',
        defaultFrequency: 'Semestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-16',
    number: 16,
    code: 'OE 16',
    title:
      'Garantir os Recursos Orçamentários Necessários ao Pleno Funcionamento da Organização.',
    perspective: 'orcamento',
    initiatives: [
      {
        code: 'OE16.IE5',
        description:
          'Implementar e sistematizar o controle orçamentário da PMMS.',
      },
      {
        code: 'OE16.IE7',
        description:
          'Elaborar de forma técnica a distinção entre investimentos e custeio.',
      },
    ],
    indicators: [
      {
        id: 'IND-16.1',
        objectiveId: 'OE-16',
        code: 'IND 16.1',
        name: 'Percentual de implementação do sistema de controle financeiro e orçamentário',
        metaLabel: 'Meta 2027: 50%',
        ruleType: 'percentage_target',
        targetValue: 50,
        unit: '%',
        decimals: 1,
        inputHelper: 'none',
        defaultResponsible: 'DOF / PM-6',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-17',
    number: 17,
    code: 'OE 17',
    title: 'Promover Iniciativas para Redução do Custeio.',
    perspective: 'orcamento',
    initiatives: [
      {
        code: 'OE17.IE1',
        description: 'Promover o uso racional de recursos energéticos.',
      },
      {
        code: 'OE17.IE2',
        description: 'Promover o uso racional de recursos hídricos.',
      },
    ],
    indicators: [
      {
        id: 'IND-17.1',
        objectiveId: 'OE-17',
        code: 'IND 17.1',
        name: 'Índice de Consumo de Energia Elétrica (Consumo / Efetivo)',
        metaLabel: 'Meta 2027: Redução de 5%',
        ruleType: 'percent_reduction',
        targetPercentChange: 5,
        unit: 'kWh / efetivo',
        decimals: 2,
        inputHelper: 'consumption_per_staff',
        numeratorLabel: 'Consumo total de energia (kWh)',
        denominatorLabel: 'Efetivo total de referência',
        defaultResponsible: 'DOF / DAL / Unidades',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
      {
        id: 'IND-17.2',
        objectiveId: 'OE-17',
        code: 'IND 17.2',
        name: 'Índice de Consumo de Água (Consumo / Efetivo)',
        metaLabel: 'Meta 2027: Redução de 5%',
        ruleType: 'percent_reduction',
        targetPercentChange: 5,
        unit: 'm³ / efetivo',
        decimals: 2,
        inputHelper: 'consumption_per_staff',
        numeratorLabel: 'Consumo total de água (m³)',
        denominatorLabel: 'Efetivo total de referência',
        defaultResponsible: 'DOF / DAL / Unidades',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
  {
    id: 'OE-18',
    number: 18,
    code: 'OE 18',
    title:
      'Ampliar a Captação de Recursos Advindos de Convênios e Emendas Parlamentares.',
    perspective: 'orcamento',
    initiatives: [
      {
        code: 'OE18.IE2',
        description: 'Gerir os convênios e emendas parlamentares da PMMS.',
      },
      {
        code: 'OE18.IE4',
        description:
          'Fomentar o funcionamento do escritório de projetos e captação de recursos.',
      },
    ],
    indicators: [
      {
        id: 'IND-18.1',
        objectiveId: 'OE-18',
        code: 'IND 18.1',
        name: 'Quantidade de recursos advindos de convênios e emendas parlamentares (R$)',
        metaLabel: 'Meta 2027: Aumentar em 15%',
        ruleType: 'percent_increase',
        targetPercentChange: 15,
        unit: 'R$',
        decimals: 2,
        inputHelper: 'currency_brl',
        defaultResponsible: 'Escritório de Projetos / DOF',
        defaultFrequency: 'Trimestral',
        suggestedFutureSource: '',
      },
    ],
  },
];

export const STRATEGIC_OBJECTIVES: StrategicObjective[] =
  RAW_STRATEGIC_OBJECTIVES.map((oe) => {
    const ddeCodes = new Set(oe.initiatives.map((i) => i.code));
    const fullList = PEI_FULL_INITIATIVES_BY_OE[oe.id];
    const mergedInitiatives = fullList
      ? fullList.map((item) => ({
          code: item.code,
          description: item.description,
          inDde2026: ddeCodes.has(item.code),
        }))
      : oe.initiatives.map((i) => ({ ...i, inDde2026: true }));

    return {
      ...oe,
      initiatives: mergedInitiatives,
    };
  });

export const ALL_INDICATORS: IndicatorDefinition[] = STRATEGIC_OBJECTIVES.flatMap(
  (oe) => oe.indicators
);

export const INDICATOR_MAP: Map<string, IndicatorDefinition> = new Map(
  ALL_INDICATORS.map((ind) => [ind.id, ind])
);

export const OBJECTIVE_MAP: Map<string, StrategicObjective> = new Map(
  STRATEGIC_OBJECTIVES.map((oe) => [oe.id, oe])
);

export const TOTAL_INITIATIVES_COUNT = STRATEGIC_OBJECTIVES.reduce(
  (acc, oe) => acc + oe.initiatives.length,
  0
);

export const TOTAL_DDE_2026_INITIATIVES_COUNT = STRATEGIC_OBJECTIVES.reduce(
  (acc, oe) =>
    acc + oe.initiatives.filter((ie) => ie.inDde2026 !== false).length,
  0
);

export const DEFAULT_CYCLE_ID = 'DDE-2026-2027';

export const DEFAULT_CYCLES: StrategicCycle[] = [
  {
    id: 'DDE-2026-2027',
    name: 'DDE 2026–2027',
    shortName: '2026–2027',
    startYear: 2026,
    endYear: 2027,
    baselineYear: 2025,
    normativeRef: 'Portaria Normativa Nº 002/GABCMTG/2025',
    status: 'vigente',
  },
  {
    id: 'DDE-2028-2029',
    name: 'DDE 2028–2029',
    shortName: '2028–2029',
    startYear: 2028,
    endYear: 2029,
    baselineYear: 2027,
    normativeRef: 'Ciclo Subsequente (Projeção Multi-Ciclo — Art. 1º, Par. único)',
    status: 'planejamento',
  },
];

export const PILOT_PRESET_IDS: Record<'enxuto' | 'estratificado', string[]> = {
  enxuto: ['IND-01.1', 'IND-01.2', 'IND-02.1', 'IND-02.2'],
  estratificado: [
    'IND-01.1',
    'IND-01.2',
    'IND-02.1',
    'IND-02.2',
    'IND-03.1',
    'IND-05.1',
    'IND-07.1',
    'IND-07.3',
    'IND-12.2',
    'IND-17.1',
    'IND-18.1',
  ],
};

export function buildReferencePeriodsForCycle(
  cycle: StrategicCycle
): ReferencePeriodOption[] {
  const list: ReferencePeriodOption[] = [];
  const start = Math.min(cycle.startYear, cycle.endYear);
  const end = Math.max(cycle.startYear, cycle.endYear);
  for (let year = start; year <= end; year++) {
    const yy = String(year).slice(2);
    for (let q = 1; q <= 4; q++) {
      list.push({
        code: `${year}-Q${q}`,
        label: `${q}º Trimestre / ${year}`,
        shortLabel: `${q}º Tri/${yy}`,
        year,
        kind: 'trimestral',
      });
    }
  }
  return list;
}
