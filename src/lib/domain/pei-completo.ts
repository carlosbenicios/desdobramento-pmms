export const PEI_IDENTITY = {
  edition: 'Plano Estratégico da PMMS — 1ª Edição (2023–2026 / ISBN 978-65-87086-81-1)',
  mission:
    'Servir e proteger a sociedade de Mato Grosso do Sul promovendo a segurança cidadã.',
  purpose:
    'Proteger vidas, patrimônio e o meio ambiente, garantir direitos, preservar a ordem pública, combater o crime e fazer cumprir a lei.',
  vision:
    'Ser reconhecida como instituição policial efetiva, na garantia de direitos e proteção de pessoas, sendo referência nacional e internacional na prevenção e na repressão imediata da criminalidade e da violência, pautada na defesa e respeito aos direitos humanos e na qualidade profissional de seus integrantes.',
  values: [
    'Hierarquia e Disciplina',
    'Profissionalismo',
    'Honestidade',
    'Honra',
    'Comprometimento',
    'Lealdade',
    'Respeito aos Direitos Humanos',
    'Dignidade Humana',
    'Coragem',
    'Responsabilidade',
  ],
} as const;

/**
 * Catálogo integral das 94 Iniciativas Estratégicas oficiais do Plano Estratégico da PMMS
 * (1ª edição — 18 Objetivos Estratégicos).
 */
export const PEI_FULL_INITIATIVES_BY_OE: Record<
  string,
  Array<{ code: string; description: string }>
> = {
  'OE-01': [
    {
      code: 'OE1.IE1',
      description:
        'Reestruturar o policiamento de radiopatrulha nas cidades e o policiamento comunitário.',
    },
    {
      code: 'OE1.IE2',
      description:
        'Reestruturar o policiamento ostensivo das unidades do Comando de Policiamento Especializado - CPE.',
    },
    {
      code: 'OE1.IE3',
      description:
        'Reestruturar o policiamento ostensivo nas fronteiras e divisas.',
    },
    {
      code: 'OE1.IE4',
      description:
        'Sedimentar o patrulhamento rural e o policiamento comunitário.',
    },
    {
      code: 'OE1.IE5',
      description: 'Aumentar a capacidade de ação da polícia administrativa.',
    },
    {
      code: 'OE1.IE6',
      description: 'Aumentar a capacidade da atividade de inteligência.',
    },
    {
      code: 'OE1.IE7',
      description: 'Aumentar a capacidade de investigações de crimes militares.',
    },
    {
      code: 'OE1.IE8',
      description:
        'Manter a capacidade de preservação da ordem pública em caso de falência de outros órgãos de segurança pública.',
    },
    {
      code: 'OE1.IE9',
      description: 'Apoiar outros órgãos públicos.',
    },
    {
      code: 'OE1.IE10',
      description: 'Executar o Plano de Defesa na capital.',
    },
    {
      code: 'OE1.IE11',
      description: 'Executar o Plano de Defesa no interior.',
    },
    {
      code: 'OE1.IE12',
      description:
        'Aumentar a capacidade de enfrentamento à violência contra as mulheres e grupos vulneráveis.',
    },
  ],
  'OE-02': [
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
  'OE-03': [
    {
      code: 'OE3.IE1',
      description: 'Ampliar e reestruturar a fiscalização do meio ambiente.',
    },
    {
      code: 'OE3.IE2',
      description:
        'Ampliar e reestruturar a educação ambiental no Estado de Mato Grosso do Sul.',
    },
    {
      code: 'OE3.IE3',
      description:
        'Implantar energia fotovoltaica nas unidades da Polícia Militar.',
    },
    {
      code: 'OE3.IE4',
      description:
        'Implantar a transformação digital nos documentos que tramitam na instituição.',
    },
    {
      code: 'OE3.IE5',
      description:
        'Implantar a logística reversa em papéis e cartuchos de munições.',
    },
  ],
  'OE-04': [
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
    {
      code: 'OE4.IE3',
      description: 'Ampliar a capacidade de atendimento do 181.',
    },
  ],
  'OE-05': [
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
  'OE-06': [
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
    {
      code: 'OE6.IE4',
      description: 'Criar o plano de segurança cibernética.',
    },
    {
      code: 'OE6.IE5',
      description: 'Fomentar a inovação tecnológica e/ou administrativa.',
    },
  ],
  'OE-07': [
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
  'OE-08': [
    {
      code: 'OE8.IE1',
      description: 'Racionalizar os processos.',
    },
    {
      code: 'OE8.IE2',
      description: 'Racionalizar as estruturas organizacionais.',
    },
    {
      code: 'OE8.IE3',
      description:
        'Terceirizar os processos de suporte (administrativos) com objetivo de liberar efetivo policial para os processos finalísticos (atividade-fim).',
    },
  ],
  'OE-09': [
    {
      code: 'OE9.IE1',
      description: 'Reestruturar as Unidades de Policiamento Especializado.',
    },
    {
      code: 'OE9.IE2',
      description:
        'Reestruturar o Grupo de Policiamento Aéreo da Polícia Militar.',
    },
    {
      code: 'OE9.IE3',
      description: 'Reestruturar as Unidades de Policiamento de Área na Capital.',
    },
    {
      code: 'OE9.IE4',
      description:
        'Reestruturar as Unidades de Policiamento de Área no Interior.',
    },
    {
      code: 'OE9.IE5',
      description:
        'Reestruturar a infraestrutura predial e logística da Academia de Polícia Militar – APM.',
    },
    {
      code: 'OE9.IE6',
      description:
        'Reestruturar a infraestrutura predial e logística do Centro de Ensino, Formação e Aperfeiçoamento de Praças – CEFAP.',
    },
    {
      code: 'OE9.IE7',
      description: 'Adquirir bens para execução de serviços administrativos.',
    },
    {
      code: 'OE9.IE8',
      description:
        'Adequar efetivo na Polícia Militar com metodologia de distribuição de efetivo.',
    },
    {
      code: 'OE9.IE9',
      description:
        'Adquirir e adequar a quantidade de viaturas da Polícia Militar com metodologia de distribuição de viaturas.',
    },
    {
      code: 'OE9.IE10',
      description: 'Proporcionar a segurança das instalações.',
    },
    {
      code: 'OE9.IE11',
      description:
        'Adquirir fardamento e equipamento de proteção individual para o efetivo.',
    },
    {
      code: 'OE9.IE12',
      description:
        'Adquirir armamentos e instrumentos de menor potencial ofensivo.',
    },
  ],
  'OE-10': [
    {
      code: 'OE10.IE1',
      description: 'Estruturar o Centro de Comando e Controle na capital.',
    },
    {
      code: 'OE10.IE2',
      description:
        'Estruturar o Centro de Comando e Controle nas cidades do interior.',
    },
    {
      code: 'OE10.IE3',
      description:
        'Ampliar a comunicação digital para todas as cidades do Estado.',
    },
    {
      code: 'OE10.IE4',
      description:
        'Fomentar o videomonitoramento na capital e interior com leitura OCR (Optical Character Recognition).',
    },
  ],
  'OE-11': [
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
    {
      code: 'OE11.IE3',
      description:
        'Implementar rádios portáteis e de viaturas com tecnologia digital.',
    },
    {
      code: 'OE11.IE4',
      description:
        'Adquirir equipamentos adequados e compatíveis de tecnologia da informação e comunicação para atendimento direto ao cidadão, proporcionando assim o atendimento pleno no local da ocorrência.',
    },
  ],
  'OE-12': [
    {
      code: 'OE12.IE1',
      description:
        'Fomentar a criação da Diretoria de Assistência e Saúde da Polícia Militar.',
    },
    {
      code: 'OE12.IE2',
      description:
        'Fortalecer o acompanhamento de policiais militares ameaçados.',
    },
    {
      code: 'OE12.IE3',
      description:
        'Ampliar o atendimento da Policlínica, transformando em centro de especialidades médicas.',
    },
    {
      code: 'OE12.IE4',
      description: 'Realizar estudos sobre a saúde dos policiais militares.',
    },
    {
      code: 'OE12.IE5',
      description:
        'Proporcionar o treinamento para Atendimento Pré-Hospitalar Tático - APH para os policiais militares.',
    },
    {
      code: 'OE12.IE6',
      description: 'Implementar o Programa de Saúde Ocupacional (PSOPM).',
    },
    {
      code: 'OE12.IE7',
      description: 'Implementar o Sistema de Atenção Prévia (SAP).',
    },
    {
      code: 'OE12.IE8',
      description: 'Realizar Programa para Prevenção ao Suicídio.',
    },
    {
      code: 'OE12.IE9',
      description: 'Criar Programa para Redução do Absenteísmo.',
    },
  ],
  'OE-13': [
    {
      code: 'OE13.IE1',
      description:
        'Fomentar termos de cooperação técnica entre instituições de ensino superior com a Polícia Militar.',
    },
    {
      code: 'OE13.IE2',
      description:
        'Aperfeiçoar o sistema de ensino, pesquisa e extensão da PMMS.',
    },
    {
      code: 'OE13.IE3',
      description: 'Criar a revista de ciência policial da PMMS.',
    },
    {
      code: 'OE13.IE4',
      description:
        'Revisar e aperfeiçoar a matriz curricular de ensino dos cursos de formação, aperfeiçoamento e especialização.',
    },
    {
      code: 'OE13.IE5',
      description:
        'Implantar o Instituto Superior de Segurança Pública da Polícia Militar (ISPM), conforme legislação vigente.',
    },
    {
      code: 'OE13.IE6',
      description:
        'Implantar o Colégio Tiradentes da Polícia Militar (CTPM), conforme legislação vigente.',
    },
  ],
  'OE-14': [
    {
      code: 'OE14.IE1',
      description:
        'Capacitar continuadamente policiais para os tipos de Policiamento Ostensivo.',
    },
    {
      code: 'OE14.IE2',
      description:
        'Capacitar continuadamente os policiais para a prevenção e investigações de crimes militares.',
    },
    {
      code: 'OE14.IE3',
      description:
        'Capacitar continuadamente os policiais para atendimento pleno ao cidadão no local da ocorrência, conforme a Lei 9.099/95.',
    },
    {
      code: 'OE14.IE4',
      description:
        'Fomentar simpósios, seminários, workshops, encontros de interesse da instituição.',
    },
    {
      code: 'OE14.IE5',
      description:
        'Fomentar intercâmbio com instituições de segurança pública e defesa nacional, brasileiras e estrangeiras.',
    },
  ],
  'OE-15': [
    {
      code: 'OE15.IE1',
      description: 'Implementar os indicadores de gestão de pessoas.',
    },
    {
      code: 'OE15.IE2',
      description:
        'Criar o Plano de Desenvolvimento Individual (PDI) para as funções operacionais e administrativas.',
    },
    {
      code: 'OE15.IE3',
      description: 'Implementar a gestão de talentos.',
    },
    {
      code: 'OE15.IE4',
      description:
        'Fortalecer o reconhecimento profissional por meio da meritocracia.',
    },
  ],
  'OE-16': [
    {
      code: 'OE16.IE1',
      description:
        'Inserir a Polícia Militar no Plano Plurianual (PPA) dentro das ações orçamentárias e localizadores programáticas.',
    },
    {
      code: 'OE16.IE2',
      description:
        'Inserir a Polícia Militar na Lei de Diretrizes Orçamentárias (LDO) dentro das ações orçamentárias e localizadores programáticas.',
    },
    {
      code: 'OE16.IE3',
      description:
        'Inserir a Polícia Militar na Lei Orçamentária Anual (LOA) dentro das ações orçamentárias e localizadores programáticas.',
    },
    {
      code: 'OE16.IE4',
      description:
        'Garantir orçamentos compatíveis com as missões ordinárias e extraordinárias da Polícia Militar.',
    },
    {
      code: 'OE16.IE5',
      description: 'Implementar e sistematizar o controle orçamentário da PMMS.',
    },
    {
      code: 'OE16.IE6',
      description:
        'Estruturar a Assessoria Parlamentar para em conjunto com o Escritório de Projetos construir o portfólio institucional para captação de recursos.',
    },
    {
      code: 'OE16.IE7',
      description:
        'Elaborar de forma técnica a distinção entre investimentos necessários para o aperfeiçoamento da instituição e o custeio obrigatório para a prestação dos serviços.',
    },
  ],
  'OE-17': [
    {
      code: 'OE17.IE1',
      description: 'Promover o uso racional de recursos energéticos.',
    },
    {
      code: 'OE17.IE2',
      description: 'Promover o uso racional de recursos hídricos.',
    },
    {
      code: 'OE17.IE3',
      description:
        'Promover iniciativas para redução do tempo-resposta de atendimento fazendo com que a viatura permaneça menos tempo fora do policiamento preventivo, reduzindo gastos e aumentando resultados.',
    },
  ],
  'OE-18': [
    {
      code: 'OE18.IE1',
      description:
        'Encaminhar e divulgar o portfólio de projetos para diversos órgãos federais, estaduais e municipais.',
    },
    {
      code: 'OE18.IE2',
      description:
        'Gerir os convênios e emendas parlamentares da PMMS.',
    },
    {
      code: 'OE18.IE3',
      description: 'Estruturar a assessoria parlamentar.',
    },
    {
      code: 'OE18.IE4',
      description:
        'Fomentar o funcionamento do escritório de projetos e captação de recursos.',
    },
  ],
};
