import {
  AcademyUnit,
  RoburModalityName,
  RoburTrainingCenter,
  TrainingClassSession,
} from '../types/robur';

export const IMG_ROBUR_OFFICIAL_LOGO =
  '/assets/aistudio/erasebg-transformed_4b20b195.png';

export const ALL_ACADEMY_UNITS: AcademyUnit[] = [
  'Sede Vila Laura - Salvador',
  'Robur Portugal',
];

export const ALL_ROBUR_CTS: RoburTrainingCenter[] = [
  {
    id: 'ct-vila-laura',
    unit: 'Sede Vila Laura - Salvador',
    shortName: 'Robur Jiu Jitsu Brasil Salvador',
    regionTag: 'Matriz Oficial · Salvador, Bahia (Brasil)',
    cityCountry: 'Vila Laura, Salvador - Bahia (Brasil)',
    headCoachName: 'Prof. Diego Lopez Martinez — Fundador da Robur Jiu Jitsu',
    headCoachBelt: 'Faixa Preta 3º Grau',
    description:
      'Sob a liderança direta do Prof. Diego Lopez Martinez (Fundador da Robur Jiu Jitsu) na Matriz de Salvador - Bahia (Sede Vila Laura), a Robur Jiu Jitsu Brasil forma atletas desde o Infantil (4 a 7 anos) e Juvenil (7 a 14 anos) até a grade completa de Jiu-Jitsu Adulto.',
    modalities: [
      'Jiu-Jitsu Infantil (4 a 7 anos) · Terça e Quinta (18:00 às 19:00)',
      'Jiu-Jitsu Juvenil (7 a 14 anos) · Segunda e Quarta (18:00 às 19:00)',
      'Jiu-Jitsu Adulto Gi · Segunda e Quarta (19:00 às 20:30)',
      'Jiu-Jitsu Adulto No-Gi · Terça e Quinta (19:00 às 20:30)',
      'Jiu-Jitsu Adulto Combate Livre · Sexta-feira (19:00 às 20:30)',
    ],
    highlightSchedule: 'Seg a Sex · 18:00 às 20:30 (BRT)',
  },
  {
    id: 'ct-robur-portugal',
    unit: 'Robur Portugal',
    shortName: 'Robur Jiu Jitsu Portugal',
    regionTag: 'Sede Europeia · Portugal',
    cityCountry: 'Portugal (Europa)',
    headCoachName: 'Mestre Marcos Nunes',
    headCoachBelt: 'Faixa Preta 4º Grau',
    description:
      'Com o faixa preta Marcos Nunes à frente da equipe em Portugal, os alunos da Robur Jiu Jitsu Portugal têm acesso a um Jiu-Jitsu técnico, inteligente e de alto nível — forjando caráter e construindo campeões.',
    modalities: [
      'Jiu-Jitsu Infantil',
      'Jiu-Jitsu Juvenil',
      'Jiu-Jitsu Adulto',
      'Competição',
      'Aulas Privadas',
    ],
    highlightSchedule: 'Seg a Sex · 17:30 às 22:00 (WET)',
  },
];

export const MAT_STATUS_PRESETS: string[] = [
  'Treino das 18h concluído 🥋',
  'A caminho do tatame 🔥',
  'Foco no campeonato 🏆',
  'Combate Livre de Sexta — Glória e Brio!',
  'Drills de passagem de guarda 💪',
  'Pronto para o treino das 19h às 20:30 🥋',
];

export const ROBUR_PORTUGAL_VALUES: string[] = [
  'Respeito',
  'Disciplina',
  'Coragem',
  'Humildade',
  'Resiliência',
  'Espírito de Equipa',
  'Evolução Contínua',
  'Excelência Técnica',
];

export interface RoburModalityDetail {
  name: RoburModalityName;
  turmaCategory: 'Turma Juvenil' | 'Turma Adulta';
  tagline: string;
  description: string;
  scheduleSummary: string;
  leader: string;
}

/**
 * Modalidades e Horários Oficiais — Salvador, Bahia (Brasil) · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)
 */
export const ROBUR_SALVADOR_MODALITIES: RoburModalityDetail[] = [
  {
    name: 'Jiu-Jitsu Infantil',
    turmaCategory: 'Turma Juvenil',
    tagline: '4 a 7 anos · Formação Infantil no Tatame',
    description:
      'Turma oficial de Jiu-Jitsu Infantil (4 a 7 anos) em Salvador - Bahia, focada em coordenação motora, disciplina, respeito e fundamentos lúdicos.',
    scheduleSummary: 'Terça e Quinta · 18:00 às 19:00',
    leader:
      'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
  {
    name: 'Jiu-Jitsu Juvenil',
    turmaCategory: 'Turma Juvenil',
    tagline: '7 a 14 anos · Faixas Infanto-Juvenis IBJJF',
    description:
      'Turma oficial de Jiu-Jitsu Juvenil (7 a 14 anos) em Salvador - Bahia, desenvolvendo técnica estruturada, foco, defesa pessoal e preparação de graduação.',
    scheduleSummary: 'Segunda e Quarta · 18:00 às 19:00',
    leader:
      'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
  {
    name: 'Jiu-Jitsu Adulto — Gi (Com Kimono)',
    turmaCategory: 'Turma Adulta',
    tagline: 'Grade Adulto (Seg a Sex 19:00 às 20:30) · Treino Gi na Segunda e Quarta',
    description:
      'Jiu-Jitsu Adulto com Kimono (Gi) às Segundas e Quartas, das 19:00 às 20:30, com técnica, posições específicas, defesa pessoal e rolas.',
    scheduleSummary: 'Segunda e Quarta · 19:00 às 20:30',
    leader:
      'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
  {
    name: 'Jiu-Jitsu Adulto — No-Gi (Sem Kimono)',
    turmaCategory: 'Turma Adulta',
    tagline: 'Grade Adulto (Seg a Sex 19:00 às 20:30) · Treino No-Gi na Terça e Quinta',
    description:
      'Jiu-Jitsu Adulto Sem Kimono (No-Gi / Submission) no mesmo horário das 19:00 às 20:30 às Terças e Quintas, focado em domínio dinâmico, quedas e finalizações.',
    scheduleSummary: 'Terça e Quinta · 19:00 às 20:30',
    leader:
      'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
  {
    name: 'Jiu-Jitsu Adulto — Combate Livre',
    turmaCategory: 'Turma Adulta',
    tagline: 'Grade Adulto (Seg a Sex 19:00 às 20:30) · Combate Livre na Sexta-feira',
    description:
      'Sessão oficial de Combate Livre (sparring e rolas) do Jiu-Jitsu Adulto na Sexta-feira, no mesmo horário das 19:00 às 20:30.',
    scheduleSummary: 'Sexta-feira · 19:00 às 20:30',
    leader:
      'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
];

/**
 * Modalidades e Horários Oficiais — Robur Jiu Jitsu Portugal · Mestre Marcos Nunes
 */
export const ROBUR_PORTUGAL_MODALITIES: RoburModalityDetail[] = [
  {
    name: 'Jiu-Jitsu Infantil',
    turmaCategory: 'Turma Juvenil',
    tagline: 'Faixas Cinza, Amarela e Laranja (4 a 12 anos)',
    description:
      'Desenvolvimento da coordenação, disciplina, respeito e autoconfiança.',
    scheduleSummary: 'Terça e Quinta · 17:30 - 18:20',
    leader: 'Mestre Marcos Nunes · Robur Jiu Jitsu Portugal',
  },
  {
    name: 'Jiu-Jitsu Juvenil',
    turmaCategory: 'Turma Juvenil',
    tagline: 'Faixas Laranja, Verde, Azul e Roxa (13 a 17 anos)',
    description:
      'Preparação física e mental para adolescentes através de uma metodologia estruturada.',
    scheduleSummary: 'Segunda, Quarta e Sexta · 18:00 - 19:00',
    leader: 'Mestre Marcos Nunes · Robur Jiu Jitsu Portugal',
  },
  {
    name: 'Jiu-Jitsu Adulto',
    turmaCategory: 'Turma Adulta',
    tagline: 'Faixas Branca, Azul, Roxa, Marrom e Preta (18+ anos)',
    description:
      'Treino completo para condicionamento físico, defesa pessoal e evolução técnica.',
    scheduleSummary: 'Segunda a Sexta · 19:00 - 20:30',
    leader: 'Mestre Marcos Nunes · Robur Jiu Jitsu Portugal',
  },
  {
    name: 'Competição',
    turmaCategory: 'Turma Adulta',
    tagline: 'Alta Performance & Regras Oficiais IBJJF',
    description:
      'Programa específico para atletas focados em performance e resultados competitivos.',
    scheduleSummary: 'Segunda, Quarta e Sexta · 20:30 - 22:00',
    leader: 'Mestre Marcos Nunes · Robur Jiu Jitsu Portugal',
  },
  {
    name: 'Aulas Privadas',
    turmaCategory: 'Turma Adulta',
    tagline: 'Acompanhamento Individualizado no Tatami',
    description: 'Treino personalizado para objetivos específicos.',
    scheduleSummary: 'Horários flexíveis sob marcação',
    leader: 'Mestre Marcos Nunes · Robur Jiu Jitsu Portugal',
  },
];

export const INITIAL_TRAINING_SCHEDULE: TrainingClassSession[] = [
  // ROBUR JIU JITSU BRASIL SALVADOR - BAHIA (PROF. DIEGO LOPEZ — FUNDADOR DA ROBUR JIU JITSU) — ÚNICA GRADE DO BRASIL
  // 1º TURMA INFANTIL & JUVENIL (18:00 às 19:00)
  {
    id: 'sched-br-infantil',
    title: 'Jiu-Jitsu Infantil',
    tagline: '· 4 a 7 anos · Formação Infantil no Tatame',
    timeRange: '18:00 às 19:00',
    dayOfWeek: 'Terça e Quinta',
    instructorName: 'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)',
    instructorBelt: 'Faixa Preta 3º Grau',
    unit: 'Sede Vila Laura - Salvador',
    modality: 'Jiu-Jitsu Infantil',
    turmaCategory: 'Turma Juvenil',
    isCheckedIn: false,
    focusTopic:
      'Turma oficial de Jiu-Jitsu Infantil (4 a 7 anos) em Salvador - Bahia, focada em coordenação motora, disciplina, respeito e fundamentos lúdicos.',
    officialScheduleNote:
      'Horário oficial da sua sede: Terça e Quinta · 18:00 às 19:00 · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
  {
    id: 'sched-br-juvenil',
    title: 'Jiu-Jitsu Juvenil',
    tagline: '· 7 a 14 anos · Faixas Infanto-Juvenis IBJJF',
    timeRange: '18:00 às 19:00',
    dayOfWeek: 'Segunda e Quarta',
    instructorName: 'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)',
    instructorBelt: 'Faixa Preta 3º Grau',
    unit: 'Sede Vila Laura - Salvador',
    modality: 'Jiu-Jitsu Juvenil',
    turmaCategory: 'Turma Juvenil',
    isCheckedIn: false,
    focusTopic:
      'Turma oficial de Jiu-Jitsu Juvenil (7 a 14 anos) em Salvador - Bahia, desenvolvendo técnica estruturada, foco, defesa pessoal e preparação de graduação.',
    officialScheduleNote:
      'Horário oficial da sua sede: Segunda e Quarta · 18:00 às 19:00 · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
  // 2º TURMA ADULTA (19:00 às 20:30)
  {
    id: 'sched-br-adulto-gi',
    title: 'Jiu-Jitsu Adulto — Gi (Com Kimono)',
    tagline: '· Grade Adulto (Seg a Sex 19:00 às 20:30) · Treino Gi na Segunda e Quarta',
    timeRange: '19:00 às 20:30',
    dayOfWeek: 'Segunda e Quarta',
    instructorName: 'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)',
    instructorBelt: 'Faixa Preta 3º Grau',
    unit: 'Sede Vila Laura - Salvador',
    modality: 'Gi (Kimono)',
    turmaCategory: 'Turma Adulta',
    isCheckedIn: false,
    focusTopic:
      'Jiu-Jitsu Adulto com Kimono (Gi) às Segundas e Quartas, das 19:00 às 20:30, com técnica, posições específicas, defesa pessoal e rolas.',
    officialScheduleNote:
      'Horário oficial da sua sede: Segunda e Quarta · 19:00 às 20:30 · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
  {
    id: 'sched-br-adulto-nogi',
    title: 'Jiu-Jitsu Adulto — No-Gi (Sem Kimono)',
    tagline: '· Grade Adulto (Seg a Sex 19:00 às 20:30) · Treino No-Gi na Terça e Quinta',
    timeRange: '19:00 às 20:30',
    dayOfWeek: 'Terça e Quinta',
    instructorName: 'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)',
    instructorBelt: 'Faixa Preta 3º Grau',
    unit: 'Sede Vila Laura - Salvador',
    modality: 'No-Gi (Submission)',
    turmaCategory: 'Turma Adulta',
    isCheckedIn: false,
    focusTopic:
      'Jiu-Jitsu Adulto Sem Kimono (No-Gi / Submission) no mesmo horário das 19:00 às 20:30 às Terças e Quintas, focado em domínio dinâmico, quedas e finalizações.',
    officialScheduleNote:
      'Horário oficial da sua sede: Terça e Quinta · 19:00 às 20:30 · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
  {
    id: 'sched-br-adulto-combate',
    title: 'Jiu-Jitsu Adulto — Combate Livre',
    tagline: '· Grade Adulto (Seg a Sex 19:00 às 20:30) · Combate Livre na Sexta-feira',
    timeRange: '19:00 às 20:30',
    dayOfWeek: 'Sexta-feira',
    instructorName: 'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)',
    instructorBelt: 'Faixa Preta 3º Grau',
    unit: 'Sede Vila Laura - Salvador',
    modality: 'Combate Livre',
    turmaCategory: 'Turma Adulta',
    isCheckedIn: false,
    focusTopic:
      'Sessão oficial de Combate Livre (sparring e rolas) do Jiu-Jitsu Adulto na Sexta-feira, no mesmo horário das 19:00 às 20:30.',
    officialScheduleNote:
      'Horário oficial da sua sede: Sexta-feira · 19:00 às 20:30 · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia',
  },
  // ROBUR JIU JITSU PORTUGAL (MESTRE MARCOS NUNES)
  {
    id: 'sched-pt-infantil',
    title: 'Jiu-Jitsu Infantil',
    tagline: '· Faixas Cinza, Amarela e Laranja (4 a 12 anos)',
    timeRange: '17:30 às 18:20',
    dayOfWeek: 'Terça e Quinta',
    instructorName: 'Mestre Marcos Nunes',
    instructorBelt: 'Faixa Preta 4º Grau',
    unit: 'Robur Portugal',
    modality: 'Jiu-Jitsu Infantil',
    turmaCategory: 'Turma Juvenil',
    isCheckedIn: false,
    focusTopic:
      'Desenvolvimento da coordenação, disciplina, respeito e autoconfiança (Faixas Cinza, Amarela e Laranja).',
    officialScheduleNote:
      'Horário oficial da sua sede: Terça e Quinta · 17:30 às 18:20 · Mestre Marcos Nunes · Robur Jiu Jitsu Portugal',
  },
  {
    id: 'sched-pt-juvenil',
    title: 'Jiu-Jitsu Juvenil',
    tagline: '· Faixas Laranja, Verde, Azul e Roxa (13 a 17 anos)',
    timeRange: '18:00 às 19:00',
    dayOfWeek: 'Segunda, Quarta e Sexta',
    instructorName: 'Mestre Marcos Nunes',
    instructorBelt: 'Faixa Preta 4º Grau',
    unit: 'Robur Portugal',
    modality: 'Jiu-Jitsu Juvenil',
    turmaCategory: 'Turma Juvenil',
    isCheckedIn: false,
    focusTopic:
      'Preparação física e mental para adolescentes através de metodologia estruturada IBJJF.',
    officialScheduleNote:
      'Horário oficial da sua sede: Segunda, Quarta e Sexta · 18:00 às 19:00 · Mestre Marcos Nunes · Robur Jiu Jitsu Portugal',
  },
  {
    id: 'sched-pt-adulto',
    title: 'Jiu-Jitsu Adulto',
    tagline: '· Faixas Branca, Azul, Roxa, Marrom e Preta (18+ anos)',
    timeRange: '19:00 às 20:30',
    dayOfWeek: 'Segunda a Sexta',
    instructorName: 'Mestre Marcos Nunes',
    instructorBelt: 'Faixa Preta 4º Grau',
    unit: 'Robur Portugal',
    modality: 'Jiu-Jitsu Adulto',
    turmaCategory: 'Turma Adulta',
    isCheckedIn: false,
    focusTopic:
      'Treino completo para condicionamento físico, defesa pessoal e evolução técnica.',
    officialScheduleNote:
      'Horário oficial da sua sede: Segunda a Sexta · 19:00 às 20:30 · Mestre Marcos Nunes · Robur Jiu Jitsu Portugal',
  },
  {
    id: 'sched-pt-comp',
    title: 'Competição',
    tagline: '· Alta Performance & Regras Oficiais IBJJF',
    timeRange: '20:30 às 22:00',
    dayOfWeek: 'Segunda, Quarta e Sexta',
    instructorName: 'Mestre Marcos Nunes',
    instructorBelt: 'Faixa Preta 4º Grau',
    unit: 'Robur Portugal',
    modality: 'Competição',
    turmaCategory: 'Turma Adulta',
    isCheckedIn: false,
    focusTopic:
      'Programa específico para atletas focados em performance e resultados competitivos.',
    officialScheduleNote:
      'Horário oficial da sua sede: Segunda, Quarta e Sexta · 20:30 às 22:00 · Mestre Marcos Nunes · Robur Jiu Jitsu Portugal',
  },
];

