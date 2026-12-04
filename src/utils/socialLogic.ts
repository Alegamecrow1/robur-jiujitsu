import {
  AcademyUnit,
  AthleteProfile,
  BeltColor,
  BeltStripes,
  CalendarDateTrainingOverride,
  ChatConversation,
  ConfirmedTrainingAttendee,
  FeedPost,
  PostFilterStyle,
  PostReactions,
  RegisteredAthleteAccount,
  StoryItem,
  TrainingClassSession,
  TurmaGroupCategory,
} from '../types/robur';

export interface BeltVisualConfig {
  beltName: BeltColor;
  mainBgHex: string;
  centerStripeHex?: string;
  secondaryBgHex: string;
  borderHex: string;
  textColorHex: string;
  tipBarBgHex: string;
  hasInstructorRedBar: boolean;
  isJuvenileBelt: boolean;
  stripesCount: BeltStripes;
  label: string;
}

export const JUVENILE_BELTS: BeltColor[] = [
  'Cinza e Branca','Cinza','Cinza e Preta',
  'Amarela e Branca','Amarela','Amarela e Preta',
  'Laranja e Branca','Laranja','Laranja e Preta',
  'Verde e Branca','Verde','Verde e Preta',
];
export const ADULT_BELTS: BeltColor[] = ['Branca', 'Azul', 'Roxa', 'Marrom', 'Preta'];
export const ALL_BELT_COLORS: BeltColor[] = [...JUVENILE_BELTS, ...ADULT_BELTS];

export function isJuvenileBeltColor(belt: BeltColor): boolean {
  return JUVENILE_BELTS.includes(belt);
}

/** IBJJF uses calendar-year age, not the birthday already completed. */
export function birthDateAge(birthDate: string, today = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const d = new Date(birthDate+'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0,10)!==birthDate || birthDate>formatLocalDateIso(today)) return null;
  const age=today.getFullYear()-d.getUTCFullYear();
  return age>=4 && age<=120 ? age : null;
}
export function ageCategoryFromBirthDate(birthDate: string, today = new Date()): AthleteProfile['ageCategory'] {
  const age=birthDateAge(birthDate,today);
  return age===null?undefined:age<=15?'Infantil/Juvenil (4 a 15 anos)':age<=17?'Juvenil (16 a 17 anos)':'Adulto / Master (18+ anos)';
}
export function beltsForBirthDate(birthDate: string, today = new Date()): BeltColor[] {
  const age=birthDateAge(birthDate,today);
  if(age===null)return [];
  if(age<=15) return ['Branca',...JUVENILE_BELTS.filter(b=>age >= (b.startsWith('Cinza')?4:b.startsWith('Amarela')?7:b.startsWith('Laranja')?10:13))];
  return ADULT_BELTS.filter(b=>b==='Marrom'?age>=18:b==='Preta'?age>=19:true);
}

export function clampStripes(stripes: number): BeltStripes {
  if (stripes <= 0) return 0;
  if (stripes >= 4) return 4;
  return Math.round(stripes) as BeltStripes;
}

export function sanitizeHandle(rawHandle: string, fallbackName: string): string {
  const cleaned = rawHandle
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '');
  if (cleaned.length >= 2) return cleaned;

  const fromName = fallbackName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return fromName ? `${fromName}.robur` : `atleta.robur`;
}

export function isValidRealGmailAddress(email: string): boolean {
  const cleaned = email.trim().toLowerCase();
  return /^[a-z0-9._%+-]{3,}@(gmail|googlemail)\.com$/.test(cleaned);
}

export function generateGmailVerificationCode(seedNumber?: number): string {
  if (typeof seedNumber === 'number') {
    return String(100000 + (Math.abs(Math.floor(seedNumber)) % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function filterSessionsByAthleteSede(
  sessions: TrainingClassSession[],
  athleteUnit: AcademyUnit
): TrainingClassSession[] {
  return sessions.filter((s) => s.unit === athleteUnit);
}

export function getAthleteTurmaCategory(
  athlete?: Pick<
    AthleteProfile,
    'trainingClass' | 'turmaCategory' | 'belt' | 'role' | 'ageCategory'
  > | null
): TurmaGroupCategory {
  if (!athlete) return 'Turma Adulta';
  // The actual class chosen by the athlete takes precedence over age, belt and legacy fields.
  if (athlete.trainingClass === 'Adulta') return 'Turma Adulta';
  if (athlete.trainingClass === 'Juvenil' || athlete.trainingClass === 'Infantil') return 'Turma Juvenil';
  if (
    athlete.turmaCategory === 'Turma Juvenil' ||
    athlete.turmaCategory === 'Turma Adulta'
  ) {
    return athlete.turmaCategory;
  }
  if (isJuvenileBeltColor(athlete.belt)) {
    return 'Turma Juvenil';
  }
  if (
    athlete.role === 'Atleta Juvenil' ||
    (athlete.ageCategory &&
      athlete.ageCategory.toLowerCase().includes('infantil/juvenil'))
  ) {
    return 'Turma Juvenil';
  }
  return 'Turma Adulta';
}

export function filterSessionsByAthleteTurma(
  sessions: TrainingClassSession[],
  athleteTurma: TurmaGroupCategory
): TrainingClassSession[] {
  return sessions.filter((s) => getSessionTurmaCategory(s) === athleteTurma);
}

export function filterSessionsByAthleteSedeAndTurma(
  sessions: TrainingClassSession[],
  athleteUnit: AcademyUnit,
  athleteTurma: TurmaGroupCategory
): TrainingClassSession[] {
  return sessions.filter(
    (s) =>
      s.unit === athleteUnit && getSessionTurmaCategory(s) === athleteTurma
  );
}

export const PRIMARY_ADMIN_NAME = 'Alessandro Martins';

export function isPrimaryAdminIdentity(identity?: { name?: string; handle?: string; email?: string; isPrimaryAdmin?: boolean } | null): boolean {
  return identity?.isPrimaryAdmin === true;
}

export function isAthleteAdmin(athlete?: Pick<AthleteProfile, 'name' | 'handle' | 'email' | 'isAdmin' | 'isPrimaryAdmin'> | null): boolean {
  return athlete?.isAdmin === true || athlete?.isPrimaryAdmin === true;
}

export function computeVisibleAthleteRole(
  belt: BeltColor,
  isAdmin: boolean
): AthleteProfile['role'] {
  if (isAdmin && belt === 'Preta') {
    return 'Administrador';
  }
  if (belt === 'Preta') {
    return 'Professor';
  }
  if (isJuvenileBeltColor(belt)) {
    return 'Atleta Juvenil';
  }
  return 'Atleta';
}

export function getVisibleAthleteRole(
  athlete?: Pick<
    AthleteProfile,
    'belt' | 'isAdmin' | 'name' | 'handle' | 'email' | 'isPrimaryAdmin'
  > | null
): AthleteProfile['role'] {
  if (!athlete) return 'Atleta';
  return computeVisibleAthleteRole(athlete.belt, isAthleteAdmin(athlete));
}

export function canRemoveAdminStatus(
  actor?: Pick<AthleteProfile, 'name' | 'handle' | 'email' | 'isAdmin' | 'isPrimaryAdmin'> | null,
  target?: Pick<AthleteProfile, 'name' | 'handle' | 'email' | 'isAdmin' | 'isPrimaryAdmin'> | null
): boolean {
  if (!actor || !target) return false;
  if (isPrimaryAdminIdentity(target)) return false;
  return isPrimaryAdminIdentity(actor);
}

export function createRegisteredAthleteAccount(
  input: {
    name: string;
    handle: string;
    email: string;
    unit: AcademyUnit;
    belt: BeltColor;
    stripes: BeltStripes;
    bio?: string;
    turmaCategory?: TurmaGroupCategory;
    trainingClass?: AthleteProfile['trainingClass'];
    preferredSessionId?: string;
    ageCategory?: AthleteProfile['ageCategory'];
    birthDate?: string;
    avatar?: string;
    roleOverride?: AthleteProfile['role'];
    isGmailVerified?: boolean;
    gmailVerificationCode?: string;
    isAdmin?: boolean;
  },
  id = `athlete-${Date.now()}`
): RegisteredAthleteAccount {
  const cleanName = input.name.trim();
  const cleanHandle = sanitizeHandle(input.handle, cleanName);
  const cleanEmail =
    input.email.trim().toLowerCase() || `${cleanHandle}@gmail.com`;
  // This factory does not infer privileges from profile names or emails.
  const grantedAdmin = Boolean(input.isAdmin);

  const resolvedTurma: TurmaGroupCategory =
    input.trainingClass ? (input.trainingClass === 'Adulta' ? 'Turma Adulta' : 'Turma Juvenil') :
    input.turmaCategory ||
    (isJuvenileBeltColor(input.belt) ? 'Turma Juvenil' : 'Turma Adulta');

  const defaultRole: AthleteProfile['role'] =
    (input.ageCategory ? !input.ageCategory.startsWith('Adulto') : resolvedTurma === 'Turma Juvenil') && !grantedAdmin
      ? 'Atleta Juvenil'
      : computeVisibleAthleteRole(input.belt, grantedAdmin);

  const verificationCode =
    input.gmailVerificationCode || generateGmailVerificationCode();

  const athlete: AthleteProfile = {
    id,
    name: cleanName,
    handle: cleanHandle,
    email: cleanEmail,
    role: input.roleOverride || defaultRole,
    birthDate: input.birthDate,
    ageCategory: input.ageCategory ?? (
      isJuvenileBeltColor(input.belt) ? 'Infantil/Juvenil (4 a 15 anos)' : undefined
    ),
    turmaCategory: resolvedTurma,
    trainingClass: input.trainingClass,
    preferredSessionId: input.preferredSessionId,
    // Only store a photo if the real user uploaded one; otherwise empty string ("se n tem conta n tem foto")
    avatar: input.avatar ? input.avatar.trim() : '',
    belt: input.belt,
    stripes: clampStripes(input.stripes),
    unit: input.unit,
    bio:
      (input.bio || '').trim() ||
      `Atleta da família Robur Jiu Jitsu (${input.unit}). Glória e Brio! Oss!`,
    statusNoTatame: 'Pronto para o treino no tatame 🥋',
    stats: {
      followersCount: 0,
      followingCount: 0,
    },
    isOnline: true,
    isGmailVerified: Boolean(input.isGmailVerified) || grantedAdmin,
    gmailVerificationCode: verificationCode,
    isAdmin: grantedAdmin,
  };

  return {
    athlete,
    email: cleanEmail,
    createdAt: new Date().toISOString(),
  };
}

export function toggleFollowAthlete(
  followedIds: string[],
  targetAthleteId: string
): string[] {
  if (followedIds.includes(targetAthleteId)) {
    return followedIds.filter((id) => id !== targetAthleteId);
  }
  return [...followedIds, targetAthleteId];
}

export function getBeltVisualConfig(belt: BeltColor, stripes: number): BeltVisualConfig {
  const validStripes = clampStripes(stripes);
  const degreeSuffix = validStripes === 0 ? 'Lisa' : `${validStripes}º Grau`;
  if(belt.includes(' e ')){
    const base=belt.split(' e ')[0] as BeltColor;
    return {...getBeltVisualConfig(base,validStripes),beltName:belt,centerStripeHex:belt.endsWith('Branca')?'#F8FAFC':'#111111',label:`Faixa ${belt} (Infantil/Juvenil) · ${degreeSuffix}`};
  }

  switch (belt) {
    case 'Cinza':
      return {
        beltName: 'Cinza',
        mainBgHex: '#9CA3AF',
        secondaryBgHex: '#6B7280',
        borderHex: '#D1D5DB',
        textColorHex: '#111827',
        tipBarBgHex: '#111111',
        hasInstructorRedBar: false,
        isJuvenileBelt: true,
        stripesCount: validStripes,
        label: `Faixa Cinza (Infantil/Juvenil) · ${degreeSuffix}`,
      };
    case 'Amarela':
      return {
        beltName: 'Amarela',
        mainBgHex: '#EAB308',
        secondaryBgHex: '#CA8A04',
        borderHex: '#FDE047',
        textColorHex: '#111827',
        tipBarBgHex: '#111111',
        hasInstructorRedBar: false,
        isJuvenileBelt: true,
        stripesCount: validStripes,
        label: `Faixa Amarela (Infantil/Juvenil) · ${degreeSuffix}`,
      };
    case 'Laranja':
      return {
        beltName: 'Laranja',
        mainBgHex: '#EA580C',
        secondaryBgHex: '#C2410C',
        borderHex: '#FB923C',
        textColorHex: '#FFFFFF',
        tipBarBgHex: '#111111',
        hasInstructorRedBar: false,
        isJuvenileBelt: true,
        stripesCount: validStripes,
        label: `Faixa Laranja (Infantil/Juvenil) · ${degreeSuffix}`,
      };
    case 'Verde':
      return {
        beltName: 'Verde',
        mainBgHex: '#16A34A',
        secondaryBgHex: '#15803D',
        borderHex: '#4ADE80',
        textColorHex: '#FFFFFF',
        tipBarBgHex: '#111111',
        hasInstructorRedBar: false,
        isJuvenileBelt: true,
        stripesCount: validStripes,
        label: `Faixa Verde (Juvenil) · ${degreeSuffix}`,
      };
    case 'Branca':
      return {
        beltName: 'Branca',
        mainBgHex: '#F3F4F6',
        secondaryBgHex: '#E5E7EB',
        borderHex: '#D1D5DB',
        textColorHex: '#111827',
        tipBarBgHex: '#111111',
        hasInstructorRedBar: false,
        isJuvenileBelt: false,
        stripesCount: validStripes,
        label: `Faixa Branca · ${degreeSuffix}`,
      };
    case 'Azul':
      return {
        beltName: 'Azul',
        mainBgHex: '#1D4ED8',
        secondaryBgHex: '#1E40AF',
        borderHex: '#3B82F6',
        textColorHex: '#FFFFFF',
        tipBarBgHex: '#111111',
        hasInstructorRedBar: false,
        isJuvenileBelt: false,
        stripesCount: validStripes,
        label: `Faixa Azul · ${degreeSuffix}`,
      };
    case 'Roxa':
      return {
        beltName: 'Roxa',
        mainBgHex: '#6D28D9',
        secondaryBgHex: '#5B21B6',
        borderHex: '#8B5CF6',
        textColorHex: '#FFFFFF',
        tipBarBgHex: '#111111',
        hasInstructorRedBar: false,
        isJuvenileBelt: false,
        stripesCount: validStripes,
        label: `Faixa Roxa · ${degreeSuffix}`,
      };
    case 'Marrom':
      return {
        beltName: 'Marrom',
        mainBgHex: '#78350F',
        secondaryBgHex: '#5C280B',
        borderHex: '#92400E',
        textColorHex: '#FFFFFF',
        tipBarBgHex: '#111111',
        hasInstructorRedBar: false,
        isJuvenileBelt: false,
        stripesCount: validStripes,
        label: `Faixa Marrom · ${degreeSuffix}`,
      };
    case 'Preta':
      return {
        beltName: 'Preta',
        mainBgHex: '#171717',
        secondaryBgHex: '#0A0A0A',
        borderHex: '#404040',
        textColorHex: '#FFFFFF',
        tipBarBgHex: '#B91C1C',
        hasInstructorRedBar: true,
        isJuvenileBelt: false,
        stripesCount: validStripes,
        label: `Faixa Preta · ${degreeSuffix}`,
      };
  }
}

export function togglePostLike(
  posts: FeedPost[],
  postId: string,
  likerHandle?: string
): FeedPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const nextLiked = !post.isLiked;
    const prevHandles = post.likedByHandles || [];
    const nextHandles = likerHandle
      ? nextLiked
        ? Array.from(new Set([likerHandle, ...prevHandles]))
        : prevHandles.filter((h) => h !== likerHandle)
      : prevHandles;

    return {
      ...post,
      isLiked: nextLiked,
      likesCount: Math.max(0, post.likesCount + (nextLiked ? 1 : -1)),
      likedByHandles: nextHandles,
    };
  });
}

export function addReactionToPost(
  posts: FeedPost[],
  postId: string,
  reactionKey: keyof PostReactions
): FeedPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const currentReactions: PostReactions = post.reactions || {
      oss: 0,
      fire: 0,
      strength: 0,
      trophy: 0,
    };
    return {
      ...post,
      reactions: {
        ...currentReactions,
        [reactionKey]: currentReactions[reactionKey] + 1,
      },
    };
  });
}

export function togglePostSave(posts: FeedPost[], postId: string): FeedPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    return {
      ...post,
      isSaved: !post.isSaved,
    };
  });
}

export function addCommentToPost(
  posts: FeedPost[],
  postId: string,
  author: AthleteProfile,
  rawText: string,
  commentId = `comment-${Date.now()}`
): FeedPost[] {
  const trimmed = rawText.trim();
  if (!trimmed) return posts;

  return posts.map((post) => {
    if (post.id !== postId) return post;
    return {
      ...post,
      comments: [
        ...post.comments,
        {
          id: commentId,
          athleteId: author.id,
          athleteName: author.name,
          athleteHandle: author.handle,
          athleteBelt: author.belt,
          athleteStripes: author.stripes,
          text: trimmed,
          timestamp: 'Agora mesmo',
        },
      ],
    };
  });
}

export function createNewPost(
  posts: FeedPost[],
  author: AthleteProfile,
  input: {
    caption: string;
    mediaUrl: string;
    mediaType?: 'photo' | 'video';
    filterStyle?: PostFilterStyle;
    location?: AcademyUnit;
    techniqueTag?: string;
  },
  newId = `post-${Date.now()}`
): FeedPost[] {
  const trimmedCaption = input.caption.trim();
  const trimmedMedia = input.mediaUrl.trim();
  if (!trimmedCaption || !trimmedMedia) return posts;

  const created: FeedPost = {
    id: newId,
    athleteId: author.id,
    athleteName: author.name,
    athleteHandle: author.handle,
    athleteRole: author.role,
    athleteAvatar: author.avatar,
    athleteBelt: author.belt,
    athleteStripes: author.stripes,
    location: input.location || author.unit,
    mediaUrl: trimmedMedia,
    mediaType: input.mediaType || 'photo',
    filterStyle: input.filterStyle || 'normal',
    videoDuration: input.mediaType === 'video' ? '00:45' : undefined,
    techniqueTag: input.techniqueTag?.trim() || undefined,
    caption: trimmedCaption,
    likesCount: 0,
    isLiked: false,
    likedByHandles: [],
    isSaved: false,
    timestamp: 'AGORA MESMO',
    comments: [],
    reactions: {
      oss: 0,
      fire: 0,
      strength: 0,
      trophy: 0,
    },
  };

  return [created, ...posts];
}

export function appendChatMessage(
  conversations: ChatConversation[],
  conversationId: string,
  senderId: string,
  rawText: string,
  messageId = `msg-${Date.now()}`
): ChatConversation[] {
  const trimmed = rawText.trim();
  if (!trimmed) return conversations;

  return conversations.map((conv) => {
    if (conv.id !== conversationId) return conv;
    return {
      ...conv,
      unreadCount: 0,
      lastActivity: 'Agora',
      messages: [
        ...conv.messages,
        {
          id: messageId,
          senderId,
          text: trimmed,
          timestamp: new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ],
    };
  });
}

export interface CalendarDayInfo {
  dateIso: string;
  dayNumber: string;
  monthNumber: string;
  yearNumber: string;
  shortDateLabel: string;
  fullDateLabel: string;
  weekdayIndex: number;
  weekdayShort: string;
  weekdayFull: string;
  isToday: boolean;
  isPastDay: boolean;
}

const WEEKDAY_SHORT_NAMES = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const WEEKDAY_FULL_NAMES = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export function formatLocalDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateIso(dateIso: string): Date {
  const parts = dateIso.split('-').map((p) => Number(p));
  if (parts.length === 3 && !parts.some((n) => Number.isNaN(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  }
  return new Date();
}

export function getSessionWeekdays(dayOfWeekStr: string): number[] {
  const norm = dayOfWeekStr
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (
    norm.includes('segunda a sexta') ||
    norm.includes('seg a sex') ||
    norm.includes('segunda-feira a sexta-feira')
  ) {
    return [1, 2, 3, 4, 5];
  }
  if (norm.includes('segunda a sabado') || norm.includes('seg a sab')) {
    return [1, 2, 3, 4, 5, 6];
  }
  if (norm.includes('todos os dias') || norm.includes('diario')) {
    return [0, 1, 2, 3, 4, 5, 6];
  }

  const days = new Set<number>();
  if (norm.includes('domingo') || /\bdom\b/.test(norm)) days.add(0);
  if (norm.includes('segunda') || /\bseg\b/.test(norm)) days.add(1);
  if (norm.includes('terca') || /\bter\b/.test(norm)) days.add(2);
  if (norm.includes('quarta') || /\bqua\b/.test(norm)) days.add(3);
  if (norm.includes('quinta') || /\bqui\b/.test(norm)) days.add(4);
  if (norm.includes('sexta') || /\bsex\b/.test(norm)) days.add(5);
  if (norm.includes('sabado') || /\bsab\b/.test(norm)) days.add(6);

  if (days.size === 0) {
    return [1, 2, 3, 4, 5];
  }
  return Array.from(days).sort((a, b) => a - b);
}

export function canChangeDateTrainingStatus(
  actor?: Pick<AthleteProfile, 'name' | 'handle' | 'email' | 'isAdmin' | 'isPrimaryAdmin'> | null
): boolean {
  return isPrimaryAdminIdentity(actor);
}

export interface DateTrainingMutationResult {
  ok: boolean;
  error?: string;
  overrides: Record<string, CalendarDateTrainingOverride>;
}

export function setCalendarDateTrainingStatus(
  overrides: Record<string, CalendarDateTrainingOverride>,
  actor: Pick<AthleteProfile, 'name' | 'handle' | 'email' | 'isAdmin' | 'isPrimaryAdmin'> | null,
  dateIso: string,
  hasTraining: boolean,
  note?: string,
  now: Date = new Date()
): DateTrainingMutationResult {
  if (!canChangeDateTrainingStatus(actor)) {
    return {
      ok: false,
      error:
        'Apenas Alessandro Martins pode mudar se a data vai ter treino ou não.',
      overrides,
    };
  }

  const cleanDate = dateIso.trim();
  if (!cleanDate) {
    return {
      ok: false,
      error: 'Data inválida no calendário.',
      overrides,
    };
  }

  const nextOverrides: Record<string, CalendarDateTrainingOverride> = {
    ...overrides,
    [cleanDate]: {
      dateIso: cleanDate,
      hasTraining,
      updatedBy: PRIMARY_ADMIN_NAME,
      updatedAt: `${cleanDate.split('-').reverse().join('/')} às ${String(
        now.getHours()
      ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      ...(note ? { note: note.trim() } : {}),
    },
  };

  return {
    ok: true,
    overrides: nextOverrides,
  };
}

export function getSessionTurmaCategory(
  session: Pick<TrainingClassSession, 'title' | 'modality' | 'turmaCategory'>
): TurmaGroupCategory {
  if (session.turmaCategory) {
    return session.turmaCategory;
  }
  if (session.modality === 'Jiu-Jitsu Infantil' || session.modality === 'Jiu-Jitsu Juvenil') {
    return 'Turma Juvenil';
  }
  return 'Turma Adulta';
}

export function splitSessionsByTurma(sessions: TrainingClassSession[]): {
  turmaJuvenilSessions: TrainingClassSession[];
  turmaAdultaSessions: TrainingClassSession[];
} {
  const sortByStart = (a: TrainingClassSession, b: TrainingClassSession) =>
    parseSessionTimeRange(a.timeRange).startMinutes -
    parseSessionTimeRange(b.timeRange).startMinutes;

  const turmaJuvenilSessions = sessions
    .filter((s) => getSessionTurmaCategory(s) === 'Turma Juvenil')
    .sort(sortByStart);
  const turmaAdultaSessions = sessions
    .filter((s) => getSessionTurmaCategory(s) === 'Turma Adulta')
    .sort(sortByStart);

  return {
    turmaJuvenilSessions,
    turmaAdultaSessions,
  };
}

export function doesSessionRunOnDate(
  session: Pick<TrainingClassSession, 'dayOfWeek'>,
  dateIso: string,
  dateOverrides?: Record<string, CalendarDateTrainingOverride>
): boolean {
  const override = dateOverrides?.[dateIso];
  if (override && override.hasTraining === false) {
    return false;
  }
  if (override && override.hasTraining === true) {
    const dateObj = parseLocalDateIso(dateIso);
    const weekday = dateObj.getDay();
    const regularDays = getSessionWeekdays(session.dayOfWeek);
    // If regular weekday matches, or if it's a weekend/extra day enabled by Alessandro Martins
    if (regularDays.includes(weekday) || weekday === 0 || weekday === 6) {
      return true;
    }
  }
  const dateObj = parseLocalDateIso(dateIso);
  const weekday = dateObj.getDay();
  return getSessionWeekdays(session.dayOfWeek).includes(weekday);
}

export function buildCalendarDayInfoForDate(
  d: Date,
  todayIso: string
): CalendarDayInfo {
  const dateIso = formatLocalDateIso(d);
  const dayNumber = String(d.getDate()).padStart(2, '0');
  const monthNumber = String(d.getMonth() + 1).padStart(2, '0');
  const yearNumber = String(d.getFullYear());
  const weekdayIndex = d.getDay();

  return {
    dateIso,
    dayNumber,
    monthNumber,
    yearNumber,
    shortDateLabel: `${dayNumber}/${monthNumber}`,
    fullDateLabel: `${dayNumber}/${monthNumber}/${yearNumber}`,
    weekdayIndex,
    weekdayShort: WEEKDAY_SHORT_NAMES[weekdayIndex],
    weekdayFull: WEEKDAY_FULL_NAMES[weekdayIndex],
    isToday: dateIso === todayIso,
    isPastDay: dateIso < todayIso,
  };
}

export function resolveCheckInDayForSession(
  session: Pick<TrainingClassSession, 'dayOfWeek' | 'timeRange'>,
  selectedDayInfo: CalendarDayInfo,
  weekDays: CalendarDayInfo[],
  now: Date = new Date(),
  dateOverrides?: Record<string, CalendarDateTrainingOverride>
): { dayInfo: CalendarDayInfo; runsOnSelectedDay: boolean } {
  const overrideOnSelected = dateOverrides?.[selectedDayInfo.dateIso];
  if (overrideOnSelected && overrideOnSelected.hasTraining === false) {
    return { dayInfo: selectedDayInfo, runsOnSelectedDay: false };
  }
  if (
    doesSessionRunOnDate(session, selectedDayInfo.dateIso, dateOverrides) &&
    evaluateSessionCheckInAvailability(
      session,
      selectedDayInfo.dateIso,
      now,
      dateOverrides
    ).canCheckIn
  ) {
    return { dayInfo: selectedDayInfo, runsOnSelectedDay: true };
  }

  const todayIso = formatLocalDateIso(now);
  // Look for an open/upcoming day in the current week first
  const matchingInWeek = weekDays.filter((d) =>
    doesSessionRunOnDate(session, d.dateIso, dateOverrides)
  );
  const upcomingOpen = matchingInWeek.find(
    (d) =>
      d.dateIso >= todayIso &&
      evaluateSessionCheckInAvailability(session, d.dateIso, now, dateOverrides)
        .canCheckIn
  );
  if (upcomingOpen) {
    return { dayInfo: upcomingOpen, runsOnSelectedDay: false };
  }

  // Scan the next 14 days from today so classes whose weekday already passed this week resolve to their next upcoming open date
  for (let offset = 0; offset <= 14; offset++) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      12,
      0,
      0,
      0
    );
    const candidateIso = formatLocalDateIso(candidate);
    if (
      doesSessionRunOnDate(session, candidateIso, dateOverrides) &&
      evaluateSessionCheckInAvailability(
        session,
        candidateIso,
        now,
        dateOverrides
      ).canCheckIn
    ) {
      return {
        dayInfo: buildCalendarDayInfoForDate(candidate, todayIso),
        runsOnSelectedDay: candidateIso === selectedDayInfo.dateIso,
      };
    }
  }

  if (matchingInWeek.length > 0) {
    return {
      dayInfo: matchingInWeek[matchingInWeek.length - 1],
      runsOnSelectedDay: false,
    };
  }
  return { dayInfo: selectedDayInfo, runsOnSelectedDay: false };
}


export function parseSessionTimeRange(timeRange: string): {
  startMinutes: number;
  endMinutes: number;
  startFormatted: string;
  endFormatted: string;
} {
  const match = timeRange.match(
    /(\d{1,2})[:h](\d{2})?\s*(?:-|–|—|a|às|as|ate|até)\s*(\d{1,2})[:h]?(\d{2})?/i
  );
  if (!match) {
    return {
      startMinutes: 19 * 60,
      endMinutes: 20 * 60 + 30,
      startFormatted: '19:00',
      endFormatted: '20:30',
    };
  }
  const sh = Math.min(23, Math.max(0, Number(match[1]) || 0));
  const sm = Math.min(59, Math.max(0, Number(match[2]) || 0));
  const eh = Math.min(23, Math.max(0, Number(match[3]) || 0));
  const em = Math.min(59, Math.max(0, Number(match[4]) || 0));

  return {
    startMinutes: sh * 60 + sm,
    endMinutes: eh * 60 + em,
    startFormatted: `${String(sh).padStart(2, '0')}:${String(sm).padStart(2, '0')}`,
    endFormatted: `${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}`,
  };
}

export interface SessionCheckInAvailability {
  canCheckIn: boolean;
  hasTimePassed: boolean;
  isSuspendedByAlessandro?: boolean;
  status: 'aberto' | 'em_andamento' | 'encerrado';
  statusLabel: string;
  reason: string;
  startMinutes: number;
  endMinutes: number;
  startFormatted: string;
  endFormatted: string;
}

export function evaluateSessionCheckInAvailability(
  session: Pick<TrainingClassSession, 'timeRange' | 'dayOfWeek'>,
  dateIso: string,
  now: Date = new Date(),
  dateOverrides?: Record<string, CalendarDateTrainingOverride>
): SessionCheckInAvailability {
  const parsedTime = parseSessionTimeRange(session.timeRange);
  const todayIso = formatLocalDateIso(now);
  const override = dateOverrides?.[dateIso];

  if (override && override.hasTraining === false) {
    return {
      ...parsedTime,
      canCheckIn: false,
      hasTimePassed: false,
      isSuspendedByAlessandro: true,
      status: 'encerrado',
      statusLabel: 'Sem Treino nesta Data · Suspenso por Alessandro Martins',
      reason:
        override.note ||
        `Alessandro Martins definiu que não haverá treino na data ${dateIso
          .split('-')
          .reverse()
          .join('/')}.`,
    };
  }

  if (!doesSessionRunOnDate(session, dateIso, dateOverrides)) {
    return { ...parsedTime, canCheckIn: false, hasTimePassed: false, status: 'encerrado', statusLabel: 'Sem treino nesta data', reason: 'Este treino não está agendado para o dia selecionado.' };
  }

  if (dateIso < todayIso) {
    return {
      ...parsedTime,
      canCheckIn: false,
      hasTimePassed: true,
      status: 'encerrado',
      statusLabel: 'Dia Encerrado · Check-in Bloqueado',
      reason: `A data ${dateIso.split('-').reverse().join('/')} já passou no calendário.`,
    };
  }

  if (dateIso === todayIso) {
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    if (nowMinutes > parsedTime.endMinutes) {
      return {
        ...parsedTime,
        canCheckIn: false,
        hasTimePassed: true,
        status: 'encerrado',
        statusLabel: `Horário Encerrado (${parsedTime.endFormatted}) · Sem Check-in`,
        reason: `O horário do treino (${parsedTime.startFormatted} às ${parsedTime.endFormatted}) já passou hoje.`,
      };
    }

    if (
      nowMinutes >= parsedTime.startMinutes &&
      nowMinutes <= parsedTime.endMinutes
    ) {
      return {
        ...parsedTime,
        canCheckIn: true,
        hasTimePassed: false,
        status: 'em_andamento',
        statusLabel: `Treino em Andamento (${parsedTime.startFormatted} - ${parsedTime.endFormatted})`,
        reason: `Treino em andamento — check-in aberto até às ${parsedTime.endFormatted}.`,
      };
    }

    return {
      ...parsedTime,
      canCheckIn: true,
      hasTimePassed: false,
      status: 'aberto',
      statusLabel: `Check-in Aberto (até ${parsedTime.endFormatted})`,
      reason: `Horário disponível hoje até às ${parsedTime.endFormatted}.`,
    };
  }

  return {
    ...parsedTime,
    canCheckIn: true,
    hasTimePassed: false,
    status: 'aberto',
    statusLabel: `Check-in Disponível (${parsedTime.startFormatted} - ${parsedTime.endFormatted})`,
    reason: `Treino agendado para ${dateIso.split('-').reverse().join('/')}.`,
  };
}

export function filterSessionsForDate(
  sessions: TrainingClassSession[],
  athleteUnit: AcademyUnit,
  dateIso: string,
  dateOverrides?: Record<string, CalendarDateTrainingOverride>,
  athleteTurma?: TurmaGroupCategory
): TrainingClassSession[] {
  const override = dateOverrides?.[dateIso];
  if (override && override.hasTraining === false) {
    return [];
  }
  return sessions
    .filter(
      (s) =>
        s.unit === athleteUnit &&
        (!athleteTurma || getSessionTurmaCategory(s) === athleteTurma) &&
        doesSessionRunOnDate(s, dateIso, dateOverrides)
    )
    .sort((a, b) => {
      const catA = getSessionTurmaCategory(a) === 'Turma Juvenil' ? 0 : 1;
      const catB = getSessionTurmaCategory(b) === 'Turma Juvenil' ? 0 : 1;
      if (catA !== catB) return catA - catB;
      const ta = parseSessionTimeRange(a.timeRange).startMinutes;
      const tb = parseSessionTimeRange(b.timeRange).startMinutes;
      return ta - tb;
    });
}

export function buildCalendarWeekDays(
  referenceDate: Date = new Date(),
  weekOffset = 0
): CalendarDayInfo[] {
  const todayIso = formatLocalDateIso(referenceDate);
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    12,
    0,
    0,
    0
  );
  // Shift to Monday of the current week (1 = Monday, ..., 0 = Sunday -> offset -6)
  const currentDay = base.getDay();
  const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
  base.setDate(base.getDate() + diffToMonday + weekOffset * 7);

  const days: CalendarDayInfo[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const dateIso = formatLocalDateIso(d);
    const dayNumber = String(d.getDate()).padStart(2, '0');
    const monthNumber = String(d.getMonth() + 1).padStart(2, '0');
    const yearNumber = String(d.getFullYear());
    const weekdayIndex = d.getDay();

    days.push({
      dateIso,
      dayNumber,
      monthNumber,
      yearNumber,
      shortDateLabel: `${dayNumber}/${monthNumber}`,
      fullDateLabel: `${dayNumber}/${monthNumber}/${yearNumber}`,
      weekdayIndex,
      weekdayShort: WEEKDAY_SHORT_NAMES[weekdayIndex],
      weekdayFull: WEEKDAY_FULL_NAMES[weekdayIndex],
      isToday: dateIso === todayIso,
      isPastDay: dateIso < todayIso,
    });
  }
  return days;
}

export interface CalendarDayGeneratedSlot {
  session: TrainingClassSession;
  turmaCategory: TurmaGroupCategory;
  turmaOrderLabel: '1º Turma Juvenil' | '2º Turma Adulta';
  dayInfo: CalendarDayInfo;
  availability: SessionCheckInAvailability;
  confirmedAttendeesCount: number;
}

export interface CalendarDayCheckInAnalysis {
  dayInfo: CalendarDayInfo;
  unit: AcademyUnit;
  currentTimeFormatted: string;
  hasTrainingOnDay: boolean;
  isSuspendedByAlessandro: boolean;
  turmaJuvenilSlots: CalendarDayGeneratedSlot[];
  turmaAdultaSlots: CalendarDayGeneratedSlot[];
  allSlots: CalendarDayGeneratedSlot[];
  openSlotsCount: number;
  closedSlotsCount: number;
  analysisHeader: string;
  analysisDetail: string;
}

export function analyzeCalendarDayAndCreateCheckIns(
  sessions: TrainingClassSession[],
  athleteUnit: AcademyUnit,
  dateIso: string,
  now: Date = new Date(),
  dateOverrides?: Record<string, CalendarDateTrainingOverride>,
  athleteTurma?: TurmaGroupCategory
): CalendarDayCheckInAnalysis {
  const todayIso = formatLocalDateIso(now);
  const parsedDate = parseLocalDateIso(dateIso);
  const dayInfo = buildCalendarDayInfoForDate(parsedDate, todayIso);
  const currentTimeFormatted = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  const override = dateOverrides?.[dateIso];
  const isSuspendedByAlessandro = Boolean(
    override && override.hasTraining === false
  );

  const daySessions = filterSessionsForDate(
    sessions,
    athleteUnit,
    dateIso,
    dateOverrides,
    athleteTurma
  );
  const { turmaJuvenilSessions, turmaAdultaSessions } =
    splitSessionsByTurma(daySessions);

  const buildSlot = (session: TrainingClassSession): CalendarDayGeneratedSlot => {
    const turmaCategory = getSessionTurmaCategory(session);
    const availability = evaluateSessionCheckInAvailability(
      session,
      dateIso,
      now,
      dateOverrides
    );
    const attendeesForDay = getSessionAttendeesForDate(session, dateIso);
    const confirmedAttendeesCount =
      attendeesForDay.length > 0
        ? attendeesForDay.length
        : (session.confirmedAttendees || []).length;

    return {
      session,
      turmaCategory,
      turmaOrderLabel:
        turmaCategory === 'Turma Juvenil'
          ? '1º Turma Juvenil'
          : '2º Turma Adulta',
      dayInfo,
      availability,
      confirmedAttendeesCount,
    };
  };

  const turmaJuvenilSlots = turmaJuvenilSessions.map(buildSlot);
  const turmaAdultaSlots = turmaAdultaSessions.map(buildSlot);
  const allSlots = [...turmaJuvenilSlots, ...turmaAdultaSlots];
  const openSlotsCount = allSlots.filter((s) => s.availability.canCheckIn).length;
  const closedSlotsCount = allSlots.length - openSlotsCount;

  const analysisHeader = `Calendário Analisado: ${dayInfo.weekdayFull} (${dayInfo.fullDateLabel}) · Relógio: ${currentTimeFormatted}`;

  let analysisDetail = '';
  if (isSuspendedByAlessandro) {
    analysisDetail = `Data suspensa por Alessandro Martins em ${dayInfo.fullDateLabel} (${dayInfo.weekdayFull}) — check-in desativado nesta data.`;
  } else if (allSlots.length === 0) {
    analysisDetail = `Dia da semana analisado (${dayInfo.weekdayFull}, ${dayInfo.fullDateLabel}): sem treinos regulares na grade para a sua turma neste dia.`;
  } else {
    const parts = allSlots.map(
      (slot) =>
        `${slot.turmaCategory}: ${slot.session.title} (${slot.session.timeRange} · ${
          slot.availability.canCheckIn
            ? 'Check-in Aberto'
            : 'Horário Encerrado'
        })`
    );
    analysisDetail = `Treinos criados pelo calendário para ${dayInfo.weekdayFull} (${dayInfo.shortDateLabel}): ${parts.join(
      ' | '
    )}.`;
  }

  return {
    dayInfo,
    unit: athleteUnit,
    currentTimeFormatted,
    hasTrainingOnDay: allSlots.length > 0 && !isSuspendedByAlessandro,
    isSuspendedByAlessandro,
    turmaJuvenilSlots,
    turmaAdultaSlots,
    allSlots,
    openSlotsCount,
    closedSlotsCount,
    analysisHeader,
    analysisDetail,
  };
}

export function analyzeWeekCalendarAndCreateCheckIns(
  sessions: TrainingClassSession[],
  athleteUnit: AcademyUnit,
  referenceDate: Date = new Date(),
  weekOffset = 0,
  dateOverrides?: Record<string, CalendarDateTrainingOverride>,
  athleteTurma?: TurmaGroupCategory
): CalendarDayCheckInAnalysis[] {
  const weekDays = buildCalendarWeekDays(referenceDate, weekOffset);
  return weekDays.map((day) =>
    analyzeCalendarDayAndCreateCheckIns(
      sessions,
      athleteUnit,
      day.dateIso,
      referenceDate,
      dateOverrides,
      athleteTurma
    )
  );
}

export interface CalendarCheckInCreationBlueprint {
  dateIso: string;
  weekdayIndex: number;
  weekdayFull: string;
  fullDateLabel: string;
  unit: AcademyUnit;
  turmaCategory: TurmaGroupCategory;
  title: string;
  dayOfWeek: string;
  timeRange: string;
  modality: TrainingClassSession['modality'];
  turmaCategory?: TurmaGroupCategory;
  instructorName: string;
  instructorBelt: string;
  focusTopic: string;
  canCheckInNow: boolean;
  availabilityLabel: string;
}

export function analyzeCalendarForCheckInCreation(
  dateIso: string,
  athleteUnit: AcademyUnit,
  turmaCategory: TurmaGroupCategory = 'Turma Adulta',
  now: Date = new Date()
): CalendarCheckInCreationBlueprint {
  const todayIso = formatLocalDateIso(now);
  const parsedDate = parseLocalDateIso(dateIso);
  const dayInfo = buildCalendarDayInfoForDate(parsedDate, todayIso);
  const weekday = dayInfo.weekdayIndex;
  const isPortugal = athleteUnit === 'Robur Portugal';

  const instructorName = isPortugal
    ? 'Mestre Marcos Nunes'
    : 'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)';
  const instructorBelt = isPortugal
    ? 'Professor Responsável'
    : 'Fundador da Robur Jiu Jitsu';

  let title = '';
  let dayOfWeek = '';
  let timeRange = '';
  let modality: TrainingClassSession['modality'] = 'Jiu-Jitsu Adulto';
  let focusTopic = '';

  if (isPortugal) {
    if (turmaCategory === 'Turma Juvenil') {
      if (weekday === 2 || weekday === 4) {
        title = 'Jiu-Jitsu Infantil (4 a 9 anos)';
        dayOfWeek = 'Terça e Quinta';
        timeRange = '17:30 às 18:20';
        modality = 'Jiu-Jitsu Infantil';
        focusTopic =
          'Coordenação motora, disciplina, respeito e fundamentos lúdicos no tatame sob supervisão do Mestre Marcos Nunes.';
      } else {
        title = 'Jiu-Jitsu Juvenil (10 a 15 anos)';
        dayOfWeek = 'Segunda, Quarta e Sexta';
        timeRange = '18:00 às 19:00';
        modality = 'Jiu-Jitsu Juvenil';
        focusTopic =
          'Técnica estruturada, defesa pessoal e preparação de graduação juvenil IBJJF com Mestre Marcos Nunes.';
      }
    } else {
      title = 'Jiu-Jitsu Adulto (Fundamentos & Avançado)';
      dayOfWeek = 'Segunda a Sexta';
      timeRange = '19:00 às 20:30';
      modality = 'Jiu-Jitsu Adulto';
      focusTopic =
        'Técnica de Jiu-Jitsu com kimono, drills específicos e rolas supervisionados por Mestre Marcos Nunes.';
    }
  } else {
    // Salvador - Bahia (Prof. Diego Lopez - Fundador da Robur Jiu Jitsu)
    if (turmaCategory === 'Turma Juvenil') {
      if (weekday === 2 || weekday === 4) {
        title = 'Jiu-Jitsu Infantil';
        dayOfWeek = 'Terça e Quinta';
        timeRange = '18:00 às 19:00';
        modality = 'Jiu-Jitsu Infantil';
        focusTopic =
          'Turma oficial de Jiu-Jitsu Infantil (4 a 7 anos) em Salvador - Bahia, focada em coordenação motora, disciplina, respeito e fundamentos lúdicos.';
      } else {
        title = 'Jiu-Jitsu Juvenil';
        dayOfWeek = 'Segunda e Quarta';
        timeRange = '18:00 às 19:00';
        modality = 'Jiu-Jitsu Juvenil';
        focusTopic =
          'Turma oficial de Jiu-Jitsu Juvenil (7 a 14 anos) em Salvador - Bahia, desenvolvendo técnica estruturada, foco, defesa pessoal e preparação de graduação.';
      }
    } else {
      if (weekday === 2 || weekday === 4) {
        title = 'Jiu-Jitsu Adulto — No-Gi (Sem Kimono)';
        dayOfWeek = 'Terça e Quinta';
        timeRange = '19:00 às 20:30';
        modality = 'No-Gi (Submission)';
        focusTopic =
          'Jiu-Jitsu Adulto Sem Kimono (No-Gi / Submission) no mesmo horário das 19:00 às 20:30 às Terças e Quintas, focado em domínio dinâmico, quedas e finalizações.';
      } else if (weekday === 5) {
        title = 'Jiu-Jitsu Adulto — Combate Livre';
        dayOfWeek = 'Sexta-feira';
        timeRange = '19:00 às 20:30';
        modality = 'Combate Livre';
        focusTopic =
          'Sessão oficial de Combate Livre (sparring e rolas) do Jiu-Jitsu Adulto na Sexta-feira, no mesmo horário das 19:00 às 20:30.';
      } else {
        title = 'Jiu-Jitsu Adulto — Gi (Com Kimono)';
        dayOfWeek = 'Segunda e Quarta';
        timeRange = '19:00 às 20:30';
        modality = 'Gi (Kimono)';
        focusTopic =
          'Jiu-Jitsu Adulto com Kimono (Gi) às Segundas e Quartas, das 19:00 às 20:30, com técnica, posições específicas, defesa pessoal e rolas.';
      }
    }
  }

  // If the selected calendar date is a Saturday or Sunday, bind dayOfWeek explicitly to that weekday name so it runs on that date
  if (weekday === 0 || weekday === 6) {
    dayOfWeek = dayInfo.weekdayFull;
  }

  const availability = evaluateSessionCheckInAvailability(
    { dayOfWeek, timeRange },
    dateIso,
    now
  );

  return {
    dateIso,
    weekdayIndex: weekday,
    weekdayFull: dayInfo.weekdayFull,
    fullDateLabel: dayInfo.fullDateLabel,
    unit: athleteUnit,
    turmaCategory,
    title,
    dayOfWeek,
    timeRange,
    modality,
    instructorName,
    instructorBelt,
    focusTopic,
    canCheckInNow: availability.canCheckIn,
    availabilityLabel: availability.statusLabel,
  };
}

export function getSessionAttendeesForDate(
  session: TrainingClassSession,
  dateIso?: string
) {
  const list = session.confirmedAttendees || [];
  if (!dateIso) return list;
  return list.filter((a) => a.dateIso === dateIso);
}

export interface VisibleConfirmedCheckInRecord {
  sessionId: string;
  sessionTitle: string;
  turmaCategory: TurmaGroupCategory;
  timeRange: string;
  dayOfWeek: string;
  attendee: ConfirmedTrainingAttendee;
}

export function getVisibleConfirmedCheckInsForSede(
  sessions: TrainingClassSession[],
  athleteUnit: AcademyUnit,
  dateIso?: string,
  athleteTurma?: TurmaGroupCategory
): VisibleConfirmedCheckInRecord[] {
  const records: VisibleConfirmedCheckInRecord[] = [];
  const sedeSessions = athleteTurma
    ? filterSessionsByAthleteSedeAndTurma(sessions, athleteUnit, athleteTurma)
    : filterSessionsByAthleteSede(sessions, athleteUnit);
  const { turmaJuvenilSessions, turmaAdultaSessions } =
    splitSessionsByTurma(sedeSessions);
  const orderedSessions = [...turmaJuvenilSessions, ...turmaAdultaSessions];

  for (const sess of orderedSessions) {
    const attendees = getSessionAttendeesForDate(sess, dateIso);
    const turmaCategory = getSessionTurmaCategory(sess);
    for (const att of attendees) {
      records.push({
        sessionId: sess.id,
        sessionTitle: sess.title,
        turmaCategory,
        timeRange: sess.timeRange,
        dayOfWeek: sess.dayOfWeek,
        attendee: att,
      });
    }
  }
  return records;
}

export function canModifyTrainingSchedule(
  actor?: Pick<AthleteProfile, 'name' | 'handle' | 'email' | 'isAdmin' | 'isPrimaryAdmin'> | null
): boolean {
  return isAthleteAdmin(actor);
}

export function isAthleteConfirmedInSession(
  session: TrainingClassSession,
  athlete?: AthleteProfile | null,
  dateIso?: string
): boolean {
  if (!athlete) {
    return Boolean(session.isCheckedIn);
  }
  if (session.confirmedAttendees && session.confirmedAttendees.length > 0) {
    return session.confirmedAttendees.some(
      (a) =>
        a.athleteId === athlete.id &&
        (!dateIso || a.dateIso === dateIso)
    );
  }
  return !dateIso && Boolean(session.isCheckedIn);
}

export function mergeStoredScheduleWithOfficialDefaults(
  storedSessions: TrainingClassSession[],
  officialDefaults: TrainingClassSession[]
): TrainingClassSession[] {
  if (!Array.isArray(storedSessions) || storedSessions.length === 0) {
    return officialDefaults;
  }
  const storedById = new Map<string, TrainingClassSession>();
  for (const s of storedSessions) {
    if (s && s.id) {
      storedById.set(s.id, s);
    }
  }

  const mergedOfficial = officialDefaults.map((def) => {
    const stored = storedById.get(def.id);
    if (!stored) return def;
    storedById.delete(def.id);
    return {
      ...def,
      isCheckedIn: Boolean(stored.isCheckedIn) || Boolean(def.isCheckedIn),
      confirmedAttendees:
        stored.confirmedAttendees && stored.confirmedAttendees.length > 0
          ? stored.confirmedAttendees
          : def.confirmedAttendees || [],
      ...(stored.lastUpdatedByHandle
        ? {
            title: stored.title || def.title,
            timeRange: stored.timeRange || def.timeRange,
            dayOfWeek: stored.dayOfWeek || def.dayOfWeek,
            instructorName: stored.instructorName || def.instructorName,
            focusTopic: stored.focusTopic || def.focusTopic,
            lastUpdatedByHandle: stored.lastUpdatedByHandle,
          }
        : {}),
    };
  });

  // Also preserve any custom admin-added sessions
  const customSessions = Array.from(storedById.values());
  return [...customSessions, ...mergedOfficial];
}

export function toggleScheduleCheckIn(
  sessions: TrainingClassSession[],
  sessionId: string,
  athlete?: AthleteProfile,
  dateIso?: string,
  now: Date = new Date(),
  dateOverrides?: Record<string, CalendarDateTrainingOverride>
): TrainingClassSession[] {
  return sessions.map((session) => {
    if (session.id !== sessionId) return session;

    // Rule: "so tem o cheking da pessoa ir não tem de não ir" -> strictly one-way confirmation to GO
    if (!athlete) {
      return {
        ...session,
        isCheckedIn: true,
      };
    }

    // Rule: "e o treino do chekin tem que ser dea cordo com a sede" -> athlete can only check in to their own Sede's trainings
    if (athlete.unit && session.unit !== athlete.unit) {
      return session;
    }

    // Rule: "se eu for da turma adulta, só vai aparecer da turma adulta. Se eu for juvenil, só vai aparecer" -> athlete can only check in to their own Turma
    if (getSessionTurmaCategory(session) !== getAthleteTurmaCategory(athlete)) {
      return session;
    }

    const existingList = session.confirmedAttendees || [];
    const alreadyConfirmed = existingList.some(
      (a) =>
        a.athleteId === athlete.id &&
        (!dateIso || a.dateIso === dateIso)
    );

    // Once confirmed to go, check-in is permanently saved ("guarda") and cannot be un-checked ("não tem de não ir")
    if (alreadyConfirmed) {
      return {
        ...session,
        isCheckedIn: true,
        confirmedAttendees: existingList,
      };
    }

    // If the user is trying to check in on a specific calendar date whose training horario has passed or was suspended by Alessandro Martins, block it!
    if (dateIso) {
      const availability = evaluateSessionCheckInAvailability(
        session,
        dateIso,
        now,
        dateOverrides
      );
      if (!availability.canCheckIn) {
        return session;
      }
    }

    const nextList = [
      {
        athleteId: athlete.id,
        athleteName: athlete.name,
        athleteHandle: athlete.handle,
        athleteBelt: athlete.belt,
        athleteStripes: athlete.stripes,
        athleteAvatar: athlete.avatar,
        confirmedAt: dateIso
          ? `${dateIso.split('-').reverse().join('/')} às ${String(
              now.getHours()
            ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
          : 'Agora mesmo',
        ...(dateIso ? { dateIso } : {}),
      },
      ...existingList,
    ];

    return {
      ...session,
      isCheckedIn: true,
      confirmedAttendees: nextList,
    };
  });
}

export interface TrainingSessionInput {
  id?: string;
  title: string;
  unit: AcademyUnit;
  timeRange: string;
  dayOfWeek: string;
  modality: TrainingClassSession['modality'];
  instructorName: string;
  instructorBelt: string;
  focusTopic: string;
}

export interface ScheduleMutationResult {
  ok: boolean;
  error?: string;
  sessions: TrainingClassSession[];
}

export function addOrUpdateTrainingSession(
  sessions: TrainingClassSession[],
  actor: Pick<AthleteProfile, 'belt' | 'handle' | 'name' | 'email' | 'isAdmin'>,
  input: TrainingSessionInput,
  newId = `sched-${Date.now()}`
): ScheduleMutationResult {
  if (!canModifyTrainingSchedule(actor)) {
    return {
      ok: false,
      error:
        'Apenas o Administrador (Alessandro Martins ou administradores autorizados por ele) pode adicionar ou alterar treinos.',
      sessions,
    };
  }

  const cleanTitle = input.title.trim();
  const cleanTime = input.timeRange.trim();
  const cleanDays = input.dayOfWeek.trim();
  const cleanInstructor = input.instructorName.trim();
  const cleanInstructorBelt = input.instructorBelt.trim() || 'Professor';
  const cleanFocus = input.focusTopic.trim();

  if (!cleanTitle || !cleanTime || !cleanDays || !cleanInstructor || !cleanFocus) {
    return {
      ok: false,
      error: 'Preencha o título, horário, dias da semana, responsável e foco técnico do treino.',
      sessions,
    };
  }

  if (input.id) {
    const updatedSessions = sessions.map((s) =>
      s.id === input.id
        ? {
            ...s,
            title: cleanTitle,
            unit: input.unit,
            timeRange: cleanTime,
            dayOfWeek: cleanDays,
            modality: input.modality,
            turmaCategory: input.turmaCategory || getSessionTurmaCategory({ title: cleanTitle, modality: input.modality }),
            instructorName: cleanInstructor,
            instructorBelt: cleanInstructorBelt,
            focusTopic: cleanFocus,
            lastUpdatedByHandle: actor.handle,
          }
        : s
    );
    return {
      ok: true,
      sessions: updatedSessions,
    };
  }

  const createdSession: TrainingClassSession = {
    id: newId,
    title: cleanTitle,
    unit: input.unit,
    timeRange: cleanTime,
    dayOfWeek: cleanDays,
    modality: input.modality,
    turmaCategory: input.turmaCategory || getSessionTurmaCategory({ title: cleanTitle, modality: input.modality }),
    instructorName: cleanInstructor,
    instructorBelt: cleanInstructorBelt,
    focusTopic: cleanFocus,
    isCheckedIn: false,
    confirmedAttendees: [],
    lastUpdatedByHandle: actor.handle,
  };

  return {
    ok: true,
    sessions: [createdSession, ...sessions],
  };
}

export function deleteTrainingSession(
  sessions: TrainingClassSession[],
  sessionId: string,
  actor: Pick<AthleteProfile, 'belt' | 'handle' | 'name' | 'email' | 'isAdmin'>
): ScheduleMutationResult {
  if (!canModifyTrainingSchedule(actor)) {
    return {
      ok: false,
      error:
        'Apenas o Administrador (Alessandro Martins ou administradores autorizados por ele) pode remover um treino.',
      sessions,
    };
  }

  return {
    ok: true,
    sessions: sessions.filter((s) => s.id !== sessionId),
  };
}

export interface AdminAccountMutationResult {
  ok: boolean;
  error?: string;
  accounts: RegisteredAthleteAccount[];
}

export function adminUpdateAthleteAccount(
  accounts: RegisteredAthleteAccount[],
  actor: Pick<AthleteProfile, 'name' | 'handle' | 'email' | 'isAdmin' | 'isPrimaryAdmin'> | null,
  targetAthleteId: string,
  updates: {
    belt?: BeltColor;
    stripes?: BeltStripes;
    unit?: AcademyUnit;
    isAdmin?: boolean;
    name?: string;
    role?: AthleteProfile['role'];
  }
): AdminAccountMutationResult {
  if (!isAthleteAdmin(actor)) {
    return {
      ok: false,
      error:
        'Apenas administradores podem alterar faixas, sedes ou permissões.',
      accounts,
    };
  }

  const targetAccount = accounts.find(
    (acc) => acc.athlete.id === targetAthleteId
  );
  if (!targetAccount) {
    return { ok: true, accounts };
  }

  const isTargetPrimaryAdmin = isPrimaryAdminIdentity(targetAccount.athlete);
  const isActorPrimaryAdmin = isPrimaryAdminIdentity(actor);

  if (isTargetPrimaryAdmin && !isActorPrimaryAdmin) {
    return {
      ok: false,
      error:
        'Nenhum administrador consegue alterar o perfil principal de Alessandro Martins.',
      accounts,
    };
  }

  // Rule: "somente eu conssigo tirar de adm alguem de adm nenhum adm conssegue"
  if (
    isAthleteAdmin(targetAccount.athlete) &&
    updates.isAdmin === false &&
    !canRemoveAdminStatus(actor, targetAccount.athlete)
  ) {
    return {
      ok: false,
      error:
        'Apenas Alessandro Martins consegue tirar alguém de Administrador. Nenhum outro administrador consegue remover um ADM.',
      accounts,
    };
  }

  const updatedAccounts: RegisteredAthleteAccount[] = accounts.map(
    (acc): RegisteredAthleteAccount => {
      if (acc.athlete.id !== targetAthleteId) return acc;
      const nextBelt = updates.belt ?? acc.athlete.belt;
      const nextStripes =
        updates.stripes !== undefined
          ? clampStripes(updates.stripes)
          : acc.athlete.stripes;
      const nextUnit = updates.unit ?? acc.athlete.unit;
      const nextIsAdmin = isTargetPrimaryAdmin
        ? true
        : updates.isAdmin !== undefined
        ? updates.isAdmin
        : Boolean(acc.athlete.isAdmin);
      const nextRole: AthleteProfile['role'] =
        updates.role || computeVisibleAthleteRole(nextBelt, nextIsAdmin);
      const nextTurma = getAthleteTurmaCategory(acc.athlete);

      return {
        ...acc,
        athlete: {
          ...acc.athlete,
          name: updates.name ? updates.name.trim() : acc.athlete.name,
          belt: nextBelt,
          stripes: nextStripes,
          unit: nextUnit,
          isAdmin: nextIsAdmin,
          role: nextRole,
          turmaCategory: nextTurma,
          ageCategory: acc.athlete.ageCategory,
        },
      };
    }
  );

  return {
    ok: true,
    accounts: updatedAccounts,
  };
}

export function adminDeleteAthleteAccount(
  accounts: RegisteredAthleteAccount[],
  actor: Pick<AthleteProfile, 'name' | 'handle' | 'email' | 'isAdmin' | 'isPrimaryAdmin'> | null,
  targetAthleteId: string
): AdminAccountMutationResult {
  if (!isAthleteAdmin(actor)) {
    return {
      ok: false,
      error: 'Apenas administradores podem excluir contas.',
      accounts,
    };
  }

  const target = accounts.find((acc) => acc.athlete.id === targetAthleteId);
  if (!target) {
    return { ok: true, accounts };
  }

  if (isPrimaryAdminIdentity(target.athlete)) {
    return {
      ok: false,
      error:
        'A conta principal de Alessandro Martins não pode ser excluída.',
      accounts,
    };
  }

  if (isAthleteAdmin(target.athlete) && !isPrimaryAdminIdentity(actor)) {
    return {
      ok: false,
      error:
        'Apenas Alessandro Martins pode remover ou excluir outro Administrador.',
      accounts,
    };
  }

  return {
    ok: true,
    accounts: accounts.filter((acc) => acc.athlete.id !== targetAthleteId),
  };
}


export interface OfficialIbjjfGraduationFacts {
  currentRankLabel: string;
  nextMilestoneLabel: string;
  systemCategory: string;
  minimumAgeFact: string;
  minimumTimeFact: string;
  degreesStructureFact: string;
  ibjjfRuleDetail: string;
  stripeStepPercent: number;
}

export function getOfficialIbjjfGraduationFacts(
  belt: BeltColor,
  stripes: BeltStripes
): OfficialIbjjfGraduationFacts {
  const validStripes = clampStripes(stripes);
  const currentConfig = getBeltVisualConfig(belt, validStripes);
  const stripeStepPercent = Math.round(((validStripes + 1) / 5) * 100);
  if(isJuvenileBeltColor(belt)){
    const min=belt.startsWith('Cinza')?4:belt.startsWith('Amarela')?7:belt.startsWith('Laranja')?10:13;
    const next=JUVENILE_BELTS[JUVENILE_BELTS.indexOf(belt)+1];
    return {currentRankLabel:currentConfig.label,nextMilestoneLabel:next?'Faixa '+next+' (a critério do professor)':'Transição para graduação juvenil aos 16 anos',systemCategory:'Sistema Infantil/Juvenil IBJJF',minimumAgeFact:min+' a 15 anos (ano civil)',minimumTimeFact:'Sem tempo mínimo obrigatório entre faixas infantis; graduação a critério do professor.',degreesStructureFact:validStripes+' graus registrados na ponteira',ibjjfRuleDetail:'A idade estabelece elegibilidade, não graduação automática. As faixas infantis têm variações com listra longitudinal branca, lisa e com listra longitudinal preta.',stripeStepPercent};
  }

  switch (belt) {
    case 'Cinza':
      return {
        currentRankLabel: currentConfig.label,
        nextMilestoneLabel:
          validStripes < 4
            ? `Faixa Cinza · ${validStripes + 1}º Grau`
            : 'Graduação para Faixa Amarela (a partir dos 7 anos)',
        systemCategory: 'Sistema Infantil & Juvenil IBJJF (4 a 15 anos)',
        minimumAgeFact: '4 a 15 anos completos (ano civil)',
        minimumTimeFact: 'Progressão por faixa etária e 4 graus na ponteira preta',
        degreesStructureFact: `${validStripes} de 4 graus na ponteira preta`,
        ibjjfRuleDetail:
          'Regra Oficial IBJJF: Primeira faixa colorida infantil (4 a 15 anos). Aos 16 anos (ano civil), o atleta em faixa Cinza transita obrigatoriamente para a Faixa Azul.',
        stripeStepPercent,
      };

    case 'Amarela':
      return {
        currentRankLabel: currentConfig.label,
        nextMilestoneLabel:
          validStripes < 4
            ? `Faixa Amarela · ${validStripes + 1}º Grau`
            : 'Graduação para Faixa Laranja (a partir dos 10 anos)',
        systemCategory: 'Sistema Infantil & Juvenil IBJJF (7 a 15 anos)',
        minimumAgeFact: '7 a 15 anos completos (ano civil)',
        minimumTimeFact: 'Progressão técnica e etária (reduz tempo mínimo na Azul para 1 ano)',
        degreesStructureFact: `${validStripes} de 4 graus na ponteira preta`,
        ibjjfRuleDetail:
          'Regra Oficial IBJJF: Faixa para atletas de 7 a 15 anos. No ano em que completa 16 anos, gradua para Faixa Azul e o tempo mínimo exigido na Azul cai de 2 anos para 1 ano.',
        stripeStepPercent,
      };

    case 'Laranja':
      return {
        currentRankLabel: currentConfig.label,
        nextMilestoneLabel:
          validStripes < 4
            ? `Faixa Laranja · ${validStripes + 1}º Grau`
            : 'Graduação para Faixa Verde (a partir dos 13 anos) ou Azul (aos 16 anos)',
        systemCategory: 'Sistema Infantil & Juvenil IBJJF (10 a 15 anos)',
        minimumAgeFact: '10 a 15 anos completos (ano civil)',
        minimumTimeFact: 'Progressão técnica até os 15 anos (4 graus na ponteira preta)',
        degreesStructureFact: `${validStripes} de 4 graus na ponteira preta`,
        ibjjfRuleDetail:
          'Regra Oficial IBJJF: Destinada a jovens de 10 a 15 anos. Aos 16 anos transita para a Faixa Azul com carência reduzida de 1 ano para a Faixa Roxa.',
        stripeStepPercent,
      };

    case 'Verde':
      return {
        currentRankLabel: currentConfig.label,
        nextMilestoneLabel:
          validStripes < 4
            ? `Faixa Verde · ${validStripes + 1}º Grau`
            : 'Transição Juvenil (16 anos): Faixa Azul ou direto para Faixa Roxa',
        systemCategory: 'Sistema Juvenil IBJJF (13 a 15 anos)',
        minimumAgeFact: '13 a 15 anos completos (ano civil)',
        minimumTimeFact: 'Mais alta graduação até os 15 anos (transição aos 16 anos)',
        degreesStructureFact: `${validStripes} de 4 graus na ponteira preta`,
        ibjjfRuleDetail:
          'Regra Oficial IBJJF Art. 2.2.3: Mais alta faixa juvenil até 15 anos. No ano em que completa 16 anos, o atleta Faixa Verde pode ser graduado para Faixa Azul ou diretamente para Faixa Roxa a critério do Mestre.',
        stripeStepPercent,
      };

    case 'Branca':
      return {
        currentRankLabel: currentConfig.label,
        nextMilestoneLabel:
          validStripes < 4
            ? `Faixa Branca · ${validStripes + 1}º Grau`
            : 'Graduação para Faixa Azul (mínimo 16 anos IBJJF)',
        systemCategory: 'Sistema Juvenil (16-17) & Adulto IBJJF',
        minimumAgeFact: 'Qualquer idade (para graduar à Azul exige-se 16 anos no ano civil)',
        minimumTimeFact: 'Sem carência mínima fixa na IBJJF (critério técnico do Mestre)',
        degreesStructureFact: `${validStripes} de 4 graus na ponteira preta`,
        ibjjfRuleDetail:
          'Regra Oficial IBJJF: A Faixa Branca possui 4 graus na ponteira preta para marcar o domínio de defesa pessoal, fugas de quadril, reposição de guarda e ataques fundamentais.',
        stripeStepPercent,
      };

    case 'Azul':
      return {
        currentRankLabel: currentConfig.label,
        nextMilestoneLabel:
          validStripes < 4
            ? `Faixa Azul · ${validStripes + 1}º Grau`
            : 'Graduação para Faixa Roxa (após 2 anos de permanência IBJJF)',
        systemCategory: 'Sistema Juvenil (16-17) & Adulto IBJJF',
        minimumAgeFact: 'Mínimo 16 anos completos no ano civil',
        minimumTimeFact: '2 anos (24 meses) — ou 1 ano se oriundo das faixas Amarela, Laranja ou Verde',
        degreesStructureFact: `${validStripes} de 4 graus na ponteira preta`,
        ibjjfRuleDetail:
          'Regra Oficial IBJJF: Carência mínima obrigatória de 2 anos na Faixa Azul antes da Faixa Roxa (reduzida para 1 ano para atletas registrados anteriormente nas faixas Amarela, Laranja ou Verde).',
        stripeStepPercent,
      };

    case 'Roxa':
      return {
        currentRankLabel: currentConfig.label,
        nextMilestoneLabel:
          validStripes < 4
            ? `Faixa Roxa · ${validStripes + 1}º Grau`
            : 'Graduação para Faixa Marrom (após 1 ano e 6 meses IBJJF)',
        systemCategory: 'Sistema Juvenil (16-17) & Adulto IBJJF',
        minimumAgeFact: '16 anos (se graduado direto da Faixa Verde) ou 17+ anos',
        minimumTimeFact: '1 ano e 6 meses (18 meses) — ou 1 ano na categoria Juvenil vindo da Verde',
        degreesStructureFact: `${validStripes} de 4 graus na ponteira preta`,
        ibjjfRuleDetail:
          'Regra Oficial IBJJF: Carência mínima obrigatória de 1 ano e meio (18 meses) na Faixa Roxa antes de receber a Faixa Marrom (e idade mínima de 18 anos para a Marrom).',
        stripeStepPercent,
      };

    case 'Marrom':
      return {
        currentRankLabel: currentConfig.label,
        nextMilestoneLabel:
          validStripes < 4
            ? `Faixa Marrom · ${validStripes + 1}º Grau`
            : 'Graduação para Faixa Preta (após 1 ano de permanência e 19 anos IBJJF)',
        systemCategory: 'Sistema Adulto & Master IBJJF (18+ anos)',
        minimumAgeFact: 'Mínimo 18 anos completos no ano civil',
        minimumTimeFact: '1 ano (12 meses) de permanência mínima oficial IBJJF',
        degreesStructureFact: `${validStripes} de 4 graus na ponteira preta`,
        ibjjfRuleDetail:
          'Regra Oficial IBJJF: Carência mínima obrigatória de 1 ano (12 meses) na Faixa Marrom para graduar à Faixa Preta. Permite ataques avançados como chave de pé reta, mata-leão no pé, chave de joelho (kneebar) e mão de vaca.',
        stripeStepPercent,
      };

    case 'Preta':
      return {
        currentRankLabel: currentConfig.label,
        nextMilestoneLabel:
          validStripes < 4
            ? `Faixa Preta · ${validStripes + 1}º Grau`
            : 'Faixa Preta · 5º Grau (Ciclo de 5 anos por grau IBJJF)',
        systemCategory: 'Mestres & Professores · Sistema Oficial IBJJF',
        minimumAgeFact: 'Mínimo 19 anos completos no ano civil',
        minimumTimeFact: '3 anos por grau (1º ao 3º grau) · 5 anos por grau (4º ao 6º grau)',
        degreesStructureFact: `${validStripes}º Grau na Ponteira Vermelha com bordas brancas`,
        ibjjfRuleDetail:
          'Regra Oficial IBJJF: Na Faixa Preta, os 1º, 2º e 3º graus exigem 3 anos de permanência cada (3, 6 e 9 anos de faixa preta). O 4º, 5º e 6º graus exigem 5 anos cada (14, 19 e 24 anos de faixa preta).',
        stripeStepPercent,
      };
  }
}

export function filterFeedPosts(
  posts: FeedPost[],
  unitFilter: 'ALL' | AcademyUnit,
  searchQuery: string
): FeedPost[] {
  const q = searchQuery.trim().toLowerCase();
  return posts.filter((post) => {
    if (unitFilter !== 'ALL' && post.location !== unitFilter) {
      return false;
    }
    if (!q) return true;
    return (
      post.athleteName.toLowerCase().includes(q) ||
      post.athleteHandle.toLowerCase().includes(q) ||
      post.caption.toLowerCase().includes(q) ||
      (post.techniqueTag && post.techniqueTag.toLowerCase().includes(q)) ||
      post.location.toLowerCase().includes(q) ||
      post.athleteBelt.toLowerCase().includes(q)
    );
  });
}

export interface AthleteStoryGroup {
  athleteId: string;
  athleteName: string;
  athleteHandle: string;
  athleteAvatar: string;
  athleteBelt: BeltColor;
  athleteStripes: BeltStripes;
  unit: AcademyUnit;
  slides: StoryItem[];
  hasUnviewed: boolean;
  firstUnviewedIndex: number;
}

export function groupStoriesByAthlete(
  stories: StoryItem[],
  currentAthleteId?: string
): AthleteStoryGroup[] {
  const map = new Map<string, StoryItem[]>();

  // Preserve chronological order of slides within each athlete's story sequence
  const chronological = [...stories].reverse();
  for (const story of chronological) {
    const key = story.athleteId || story.athleteHandle;
    const list = map.get(key) || [];
    list.push(story);
    map.set(key, list);
  }

  const groups: AthleteStoryGroup[] = [];
  for (const [, slides] of map.entries()) {
    const latest = slides[slides.length - 1];
    const firstUnviewedIdx = slides.findIndex((s) => !s.viewed);
    groups.push({
      athleteId: latest.athleteId,
      athleteName: latest.athleteName,
      athleteHandle: latest.athleteHandle,
      athleteAvatar: latest.athleteAvatar,
      athleteBelt: latest.athleteBelt,
      athleteStripes: latest.athleteStripes,
      unit: latest.unit,
      slides,
      hasUnviewed: firstUnviewedIdx !== -1,
      firstUnviewedIndex: firstUnviewedIdx !== -1 ? firstUnviewedIdx : 0,
    });
  }

  // Sort like Instagram: current user first, then athletes with unviewed stories, then viewed
  return groups.sort((a, b) => {
    if (currentAthleteId) {
      if (a.athleteId === currentAthleteId && b.athleteId !== currentAthleteId) return -1;
      if (b.athleteId === currentAthleteId && a.athleteId !== currentAthleteId) return 1;
    }
    if (a.hasUnviewed && !b.hasUnviewed) return -1;
    if (!a.hasUnviewed && b.hasUnviewed) return 1;
    return 0;
  });
}

export function markStoryViewed(
  stories: StoryItem[],
  storyId: string,
  viewerHandle?: string
): StoryItem[] {
  return stories.map((story) => {
    if (story.id !== storyId) return story;
    const prevViewers = story.viewedByHandles || [];
    const nextViewers =
      viewerHandle && viewerHandle !== story.athleteHandle
        ? Array.from(new Set([viewerHandle, ...prevViewers]))
        : prevViewers;
    return {
      ...story,
      viewed: true,
      viewedByHandles: nextViewers,
    };
  });
}

export function toggleStoryLike(
  stories: StoryItem[],
  storyId: string,
  likerHandle?: string
): StoryItem[] {
  return stories.map((story) => {
    if (story.id !== storyId) return story;
    const nextLiked = !story.isLiked;
    const prevLikes = story.likesCount || 0;
    const prevHandles = story.likedByHandles || [];
    const nextHandles = likerHandle
      ? nextLiked
        ? Array.from(new Set([likerHandle, ...prevHandles]))
        : prevHandles.filter((h) => h !== likerHandle)
      : prevHandles;

    return {
      ...story,
      isLiked: nextLiked,
      likesCount: Math.max(0, prevLikes + (nextLiked ? 1 : -1)),
      likedByHandles: nextHandles,
    };
  });
}

export function voteStoryPoll(
  stories: StoryItem[],
  storyId: string,
  choice: 'A' | 'B'
): StoryItem[] {
  return stories.map((story) => {
    if (story.id !== storyId) return story;
    if (story.userVote === choice) return story;
    const prevVote = story.userVote;
    let votesA = story.pollVotesA || 0;
    let votesB = story.pollVotesB || 0;

    if (prevVote === 'A') votesA = Math.max(0, votesA - 1);
    if (prevVote === 'B') votesB = Math.max(0, votesB - 1);

    if (choice === 'A') votesA += 1;
    if (choice === 'B') votesB += 1;

    return {
      ...story,
      pollVotesA: votesA,
      pollVotesB: votesB,
      userVote: choice,
    };
  });
}



// Calendar helpers operate on the academy's local wall clock.
export function getAcademyClock(unit: AcademyUnit, instant = new Date()): Date {
  const timeZone = unit === 'Robur Portugal' ? 'Europe/Lisbon' : 'America/Bahia';
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit',
    minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(instant).map(p => [p.type, p.value]));
  return new Date(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
}
