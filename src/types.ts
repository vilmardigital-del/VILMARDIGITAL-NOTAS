export type Category = 'Entrada' | 'Ato penitência' | 'Perdão' | 'Glória' | 'Salmos' | 'Aleluia' | 'Santo' | 'Cordeiro' | 'Comum' | 'Ofertório' | 'Comunhão' | 'Final' | 'Tempo do Advento' | 'Grupo de Oração' | 'Espírito Santo' | 'Louvor' | 'Mariana' | 'Entrega' | 'Adoração' | 'Amor de Deus' | 'Salvação' | 'Fé' | 'Senhorio de Jesus' | 'Cura interior' | 'Perseverança' | 'Promessa do Pai';

export const CATEGORIES: Category[] = [
  'Entrada',
  'Ato penitência',
  'Glória',
  'Salmos',
  'Aleluia',
  'Santo',
  'Cordeiro',
  'Comum',
  'Ofertório',
  'Comunhão',
  'Final',
  'Tempo do Advento',
  'Grupo de Oração',
  'Espírito Santo',
  'Louvor',
  'Perdão',
  'Mariana',
  'Entrega',
  'Adoração',
  'Amor de Deus',
  'Salvação',
  'Fé',
  'Senhorio de Jesus',
  'Cura interior',
  'Perseverança',
  'Promessa do Pai'
];

export interface ScrollSyncKeyframe {
  t: number;
  r: number;
}

export interface ScrollSyncPhraseMark {
  lineIndex: number;
  time: number;
  direction?: 'down' | 'up';
}

export interface ScrollSyncData {
  duration: number;
  refMaxScroll?: number;
  fontSize?: number;
  updatedAt?: number;
  keyframes: ScrollSyncKeyframe[];
  phraseMarks?: ScrollSyncPhraseMark[];
}

export type HighlightColorKey = 'black' | 'blue';

export type SongHighlightsMap = Record<string, HighlightColorKey>;

export interface Song {
  id: string;
  title: string;
  artist?: string;
  content: string;
  category: Category;
  ownerId: string;
  youtubeUrl?: string;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: 'left' | 'center' | 'right';
  createdAt: any;
  updatedAt: any;
  timings?: Array<{ id: number; startTime: number; endTime: number }>;
  timingsByOwner?: Record<string, Array<{ id: number; startTime: number; endTime: number }>>;
  scrollSync?: ScrollSyncData | null;
  scrollSyncByOwner?: Record<string, ScrollSyncData | null>;
  lineHighlights?: SongHighlightsMap | null;
  lineHighlightsByOwner?: Record<string, SongHighlightsMap | null>;
}

export interface Playlist {
  id: string;
  title: string;
  date?: string;
  songIds: string[];
  transpositions?: Record<string, number>;
  ownerId: string;
  createdAt: any;
  updatedAt: any;
}

export interface AccessUser {
  id: string;
  name: string;
  password: string;
  role: 'master' | 'admin' | 'viewer';
  currentSessionId?: string;
  isOnline?: boolean;
  lastActive?: number;
  createdBy?: string; // ID of the admin who created them (or "master")
  creatorName?: string; // Name of the creator admin
  createdAt: any;
}

export interface MuralEvent {
  id: string;
  name: string;
  date: string;
  createdAt?: any;
}

export interface MassaPhoto {
  id: string;
  url: string;
  date: string;
  description?: string;
  fullCaption?: string;
  instagramUrl?: string;
  isVideo?: boolean;
  storagePath?: string;
  createdAt: any;
  isBase64?: boolean;
  isBanner?: boolean;
}

export interface InstagramPost {
  id: string;
  shortcode: string;
  permalink: string;
  imageUrl: string;
  caption: string;
  shortCaption: string;
  isVideo: boolean;
  timestamp: number;
  date: string;
}

export interface InstagramFeedProfile {
  username: string;
  fullName: string;
  postsCount: number;
  followersCount: number;
  profilePicUrl: string;
  profileUrl: string;
}

export type VideoLessonCategory =
  | 'Violão'
  | 'Música'
  | 'Batidas e Ritmos'
  | 'Teoria Musical'
  | 'Dedilhado'
  | 'Cifras na Prática'
  | 'Outros';

export const VIDEO_LESSON_CATEGORIES: VideoLessonCategory[] = [
  'Violão',
  'Música',
  'Batidas e Ritmos',
  'Teoria Musical',
  'Dedilhado',
  'Cifras na Prática',
  'Outros',
];

export type VideoLessonLevel = 'Iniciante' | 'Intermediário' | 'Avançado' | 'Todos os Níveis';

export const VIDEO_LESSON_LEVELS: VideoLessonLevel[] = [
  'Todos os Níveis',
  'Iniciante',
  'Intermediário',
  'Avançado',
];

export interface VideoLesson {
  id: string;
  title: string;
  youtubeUrl: string;
  youtubeId: string;
  category: VideoLessonCategory;
  level?: VideoLessonLevel;
  description?: string;
  ownerId: string;
  createdAt: any;
  updatedAt?: any;
}

export type TutorialTopic = 'geral' | 'playlist' | 'sincronizar' | 'sugestoes';

export type TutorialMediaType = 'photo' | 'video';

export interface TutorialMedia {
  id: string;
  title: string;
  topic: TutorialTopic;
  mediaType: TutorialMediaType;
  url: string;
  youtubeId?: string | null;
  description?: string | null;
  ownerId?: string | null;
  createdAt?: any;
}

