export type BeltColor =
  | 'Cinza e Branca'
  | 'Cinza e Preta'
  | 'Amarela e Branca'
  | 'Amarela e Preta'
  | 'Laranja e Branca'
  | 'Laranja e Preta'
  | 'Verde e Branca'
  | 'Verde e Preta'
  | 'Cinza'
  | 'Amarela'
  | 'Laranja'
  | 'Verde'
  | 'Branca'
  | 'Azul'
  | 'Roxa'
  | 'Marrom'
  | 'Preta';

export type BeltStripes = 0 | 1 | 2 | 3 | 4;

export type AgeCategory =
  | 'Infantil/Juvenil (4 a 15 anos)'
  | 'Juvenil (16 a 17 anos)'
  | 'Adulto / Master (18+ anos)';

export type AcademyUnit = 'Robur Portugal' | 'Sede Vila Laura - Salvador';

export type NavTab = 'feed' | 'academia' | 'tatame' | 'blog' | 'create' | 'chat' | 'profile';

export type PostFilterStyle = 'normal' | 'emerald' | 'bw' | 'contrast' | 'warm';

export type RoburModalityName =
  | 'Jiu-Jitsu Infantil'
  | 'Jiu-Jitsu Juvenil'
  | 'Jiu-Jitsu Adulto'
  | 'Jiu-Jitsu Adulto — Gi (Com Kimono)'
  | 'Jiu-Jitsu Adulto — No-Gi (Sem Kimono)'
  | 'Jiu-Jitsu Adulto — Combate Livre'
  | 'Competição'
  | 'Aulas Privadas';

export interface RoburTrainingCenter {
  id: string;
  unit: AcademyUnit;
  shortName: string;
  regionTag: string;
  cityCountry: string;
  headCoachName: string;
  headCoachBelt: string;
  description: string;
  modalities: string[];
  highlightSchedule: string;
}

export interface AthleteProfile {
  id: string;
  name: string;
  handle: string;
  email?: string;
  role:
    | 'Administrador'
    | 'Mestre'
    | 'Professor'
    | 'Instrutor'
    | 'Atleta Juvenil'
    | 'Atleta';
  ageCategory?: AgeCategory;
  /** Private date of birth, ISO YYYY-MM-DD; never copied into public athlete documents. */
  birthDate?: string;
  turmaCategory?: TurmaGroupCategory;
  /** Actual training group, independent of age or belt. Stored in private profile. */
  trainingClass?: TrainingClassChoice;
  preferredSessionId?: string;
  avatar: string; // Empty string '' if the user has not uploaded a real photo yet
  belt: BeltColor;
  stripes: BeltStripes;
  unit: AcademyUnit;
  bio: string;
  statusNoTatame: string;
  stats: {
    followersCount: number;
    followingCount: number;
  };
  isOnline?: boolean;
  isGmailVerified?: boolean;
  gmailVerificationCode?: string;
  isAdmin?: boolean;
  /** Derived from verified Firebase identity, never from a chosen username. */
  isPrimaryAdmin?: boolean;
  /** Verified master panel access; never derived from belt or name. */
  masterUnit?: AcademyUnit;
}

export interface RegisteredAthleteAccount {
  athlete: AthleteProfile;
  email: string;
  createdAt: string;
}

export interface StoryItem {
  id: string;
  authorUid?:string;
  createdAt?:string;
  athleteId: string;
  athleteName: string;
  athleteHandle: string;
  athleteAvatar: string;
  athleteBelt: BeltColor;
  athleteStripes: BeltStripes;
  unit: AcademyUnit;
  mediaUrl: string;
  mediaType?: 'photo' | 'video';
  filterStyle?: PostFilterStyle;
  caption: string;
  timestamp: string;
  viewed: boolean;
  viewedByHandles?: string[];
  likesCount?: number;
  isLiked?: boolean;
  likedByHandles?: string[];
  matStatusTag?: string;
  pollQuestion?: string;
  pollOptionA?: string;
  pollOptionB?: string;
  pollVotesA?: number;
  pollVotesB?: number;
  userVote?: 'A' | 'B';
}

export interface PostComment {
  id: string;
  athleteId: string;
  athleteName: string;
  athleteHandle: string;
  athleteBelt: BeltColor;
  athleteStripes: BeltStripes;
  text: string;
  timestamp: string;
}

export interface PostReactions {
  oss: number;
  fire: number;
  strength: number;
  trophy: number;
}

export interface FeedPost {
  id: string;
  authorUid?: string;
  createdAt?: string;
  athleteId: string;
  athleteName: string;
  athleteHandle: string;
  athleteRole: AthleteProfile['role'];
  athleteAvatar: string;
  athleteBelt: BeltColor;
  athleteStripes: BeltStripes;
  location: AcademyUnit;
  mediaUrl: string;
  mediaType: 'photo' | 'video';
  filterStyle?: PostFilterStyle;
  videoDuration?: string;
  techniqueTag?: string;
  caption: string;
  likesCount: number;
  isLiked: boolean;
  likedByHandles?: string[];
  isSaved: boolean;
  timestamp: string;
  comments: PostComment[];
  reactions?: PostReactions;
}

export interface ActivityNotification {
  id: string;
  actorHandle: string;
  actorName: string;
  actorAvatar: string;
  actorBelt: BeltColor;
  text: string;
  timestamp: string;
  read: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
}

export interface ChatConversation {
  id: string;
  participant: AthleteProfile;
  unreadCount: number;
  lastActivity: string;
  messages: ChatMessage[];
}

export interface ConfirmedTrainingAttendee {
  athleteId: string;
  athleteName: string;
  athleteHandle: string;
  athleteBelt: BeltColor;
  athleteStripes: BeltStripes;
  athleteAvatar: string;
  confirmedAt: string;
  dateIso?: string;
}

export type TrainingModality =
  | 'Gi (Kimono)'
  | 'No-Gi (Submission)'
  | 'Combate Livre'
  | 'Competição'
  | 'Fundamentos'
  | 'Open Mat'
  | 'Jiu-Jitsu Infantil'
  | 'Jiu-Jitsu Juvenil'
  | 'Jiu-Jitsu Adulto'
  | 'Aulas Privadas';

export type TrainingClassChoice = 'Infantil' | 'Juvenil' | 'Adulta';

export type TurmaGroupCategory = 'Turma Juvenil' | 'Turma Adulta';

export interface CalendarDateTrainingOverride {
  dateIso: string;
  hasTraining: boolean;
  updatedBy: string;
  updatedAt: string;
  note?: string;
}

export interface TrainingClassSession {
  id: string;
  title: string;
  tagline?: string;
  timeRange: string;
  dayOfWeek: string;
  instructorName: string;
  instructorBelt: string;
  unit: AcademyUnit;
  modality: TrainingModality;
  turmaCategory?: TurmaGroupCategory;
  officialScheduleNote?: string;
  isCheckedIn: boolean;
  focusTopic: string;
  confirmedAttendees?: ConfirmedTrainingAttendee[];
  lastUpdatedByHandle?: string;
}


