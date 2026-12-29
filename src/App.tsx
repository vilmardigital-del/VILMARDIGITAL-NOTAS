import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  onAuthStateChanged,
  signInAnonymously
} from 'firebase/auth';
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  setDoc,
  serverTimestamp,
  orderBy,
  where,
  getDocs
} from 'firebase/firestore';
import { 
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from 'firebase/storage';
import { 
  HandHeart,
  Heart,
  Sun,
  Crown,
  Mic2,
  Gift,
  DoorOpen,
  Flag,
  Flame,
  Music, 
  Church,
  Plus, 
  Search, 
  ChevronLeft, 
  ChevronDown,
  ChevronUp,
  Maximize2, 
  Minimize2, 
  Edit2, 
  Trash2, 
  LogOut, 
  LogIn,
  MoreVertical,
  Sparkles,
  ExternalLink,
  ListMusic,
  ListPlus,
  Calendar,
  Layers,
  ChevronRight,
  Check,
  X,
  Youtube,
  Mail,
  Minus,
  FileText,
  Lock,
  Type,
  ArrowUpDown,
  ArrowLeftRight,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Play,
  Pause,
  Save,
  ArrowUp,
  ArrowDown,
  BellRing,
  Clock,
  CheckCircle2,
  RotateCcw,
  Wand2,
  Users,
  MapPin,
  Laptop,
  Smartphone,
  Activity,
  Globe,
  Info,
  Eye,
  EyeOff,
  Headphones,
  Camera,
  Image,
  Download,
  Instagram,
  Clipboard,
  GripHorizontal,
  Move,
  Scissors,
  PlayCircle,
  Video,
  BookOpen,
  Loader2,
  Highlighter,
  Eraser,
  Settings
} from 'lucide-react';
import { motion, AnimatePresence, Reorder, useDragControls } from 'motion/react';
import { db, auth, storage } from './lib/firebase';
import { CATEGORIES, Category, Song, Playlist, AccessUser, MuralEvent, MassaPhoto, InstagramPost, InstagramFeedProfile, VideoLesson, VideoLessonCategory, VIDEO_LESSON_CATEGORIES, VideoLessonLevel, VIDEO_LESSON_LEVELS, TutorialMedia, ScrollSyncData, ScrollSyncKeyframe, ScrollSyncPhraseMark, HighlightColorKey, SongHighlightsMap } from './types';
import { AutoMissaModal } from './components/AutoMissaModal';
import { PlaylistSongReorderRow, ReorderablePlaylistEntry } from './components/PlaylistSongReorderRow';
import { moveArrayItem } from './lib/autoMissaUtils';
import {
  appendScrollKeyframe,
  extractScrollMovementCues,
  finalizeScrollKeyframes,
  formatScrollSyncTime,
  interpolateScrollRatio,
  readLocalScrollSync,
  sanitizeScrollSyncOwnerKey,
  ScrollMovementCue,
  writeLocalScrollSync
} from './lib/scrollSyncUtils';
import {
  findAllChorusLineIndices,
  findSectionLineIndices,
  HIGHLIGHT_COLOR_MAP,
  HIGHLIGHT_COLORS,
  readLocalSongHighlights,
  sanitizeHighlightsMap,
  writeLocalSongHighlights
} from './lib/highlightUtils';
import { getSantoDoDia, getReflexaoEspiritual } from './santos_db';
import heic2any from 'heic2any';
import ourLadyImg from './assets/images/our_lady_icon_1784928887101.jpg';
import { OfflineIndicator } from './components/PWAInstallButton';
import { HiddenTutorialPage } from './components/HiddenTutorialPage';
import { ATO_PENITENCIA_SONGS } from './lib/atoPenitenciaSongs';
import { LOUVOR_SONGS } from './lib/louvorSongs';
import { EXTRA_SONGS } from './lib/extraSongs';
import { COMUNHAO_SONGS } from './lib/comunhaoSongs';
import { GRUPO_ORACAO_SONGS } from './lib/grupoOracaoSongs';
import { FLAVIO_VITOR_SONGS } from './lib/flavioVitorSongs';
import { FRATERNIDADE_SONGS } from './lib/fraternidadeSongs';
import { SHALOM_SONGS } from './lib/shalomSongs';
import { ADORACAO_E_VIDA_SONGS } from './lib/adoracaoEVidaSongs';
import { JUNINHO_VIDA_RELUZ_SONGS } from './lib/juninhoVidaReluzSongs';
import { FREI_GILSON_SONGS } from './lib/freiGilsonSongs';
import { ADVENTO_SONGS } from './lib/adventoSongs';
import { extractYoutubeId, findYoutubeVideoForSong } from './lib/youtubeAutoMatcher';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  MASS_MOMENTS,
  MassMomentKey,
  generateLiturgicalSuggestions
} from './lib/liturgicalSuggestions';

const readOfflineCache = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeOfflineCache = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
};

const awaitOfflineSafe = async (promise: Promise<any>) => {
  if (!navigator.onLine) {
    return;
  }
  await Promise.race([
    promise,
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);
};

const CATEGORIES_MISSA: Category[] = [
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
  'Tempo do Advento'
];

const CATEGORIES_GRUPO: Category[] = [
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

const CHORD_REGEX_STR = "(?:[A-G]|Do|Dó|Re|Ré|Mi|Fa|Fá|Sol|La|Lá|Si)[b#♯♭]?(?:m|M|maj|min|dim|aug|sus|add|alt|ø|°|\\+|\\-|7|9|11|13|5|6|2|4|Δ)*(?:\\([^)]+\\))?(?:\\/(?:[A-G]|Do|Dó|Re|Ré|Mi|Fa|Fá|Sol|La|Lá|Si)[b#♯♭]?(?:m|M|7|9|11|13|5|6|2|4)?)?";
const CHORD_REGEX = new RegExp(`(?<![a-zA-ZáàãâéêíóôõúÁÀÃÂÉÊÍÓÔÕÚ])(${CHORD_REGEX_STR})(?![a-zA-ZáàãâéêíóôõúÁÀÃÂÉÊÍÓÔÕÚ])`, 'gi');
const CHORD_REGEX_EXACT = new RegExp(`^${CHORD_REGEX_STR}$`, 'i');

// Palavras comuns que podem ser confundidas com acordes (ex: "e", "Do")
// Se a linha tiver outras palavras, evitamos classificar estas palavras curtas individuais como acordes
const EXCLUDED_WORDS = ['e', 'E', 'A', 'a', 'O', 'o', 'Do', 'do', 'Da', 'da', 'Si', 'si', 'De', 'de', 'no', 'No', 'em', 'Em', 'me', 'Me', 'te', 'Te', 'se', 'Se'];

const getYoutubeId = (url: string): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const regExp = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})(?:[?&#/].*)?$/i;
  const match = trimmed.match(regExp);
  return match ? match[1] : null;
};

// Formata uma cifra/nota individual no padrão musical universal (Ex: C#m, F#m7, G/B, Bb)
export const formatChordNotation = (chordStr: string): string => {
  if (!chordStr) return chordStr;

  const normalizeSingleChord = (c: string): string => {
    if (c.includes('/')) {
      const parts = c.split('/');
      return normalizeSingleChord(parts[0]) + '/' + normalizeSingleChord(parts[1]);
    }

    const match = c.match(/^([a-gA-G]|dó|do|ré|re|mi|fá|fa|sol|lá|la|si)[b#♯♭]?(.*)$/i);
    if (!match) return c;

    let root = match[1];
    if (root.length === 1) {
      root = root.toUpperCase();
    } else {
      root = root.charAt(0).toUpperCase() + root.slice(1).toLowerCase();
    }

    const accidentalMatch = c.slice(match[1].length).match(/^[b#♯♭]/i);
    let accidental = accidentalMatch ? accidentalMatch[0] : '';
    if (accidental.toUpperCase() === 'B') accidental = 'b';

    let suffix = c.slice(match[1].length + accidental.length);

    if (suffix) {
      if (/^maj/i.test(suffix)) {
        suffix = 'maj' + suffix.slice(3);
      } else if (/^min/i.test(suffix)) {
        suffix = 'm' + suffix.slice(3);
      } else if (/^dim/i.test(suffix)) {
        suffix = 'dim' + suffix.slice(3);
      } else if (/^sus/i.test(suffix)) {
        suffix = 'sus' + suffix.slice(3);
      } else if (/^add/i.test(suffix)) {
        suffix = 'add' + suffix.slice(3);
      } else if (/^m/i.test(suffix)) {
        suffix = 'm' + suffix.slice(1);
      }
    }

    return root + accidental + suffix;
  };

  return normalizeSingleChord(chordStr);
};

// Auto-ajusta e limpa a formatação da cifra e texto ao colar ou clicar no botão
export const formatSongContent = (raw: string): string => {
  if (!raw) return '';
  
  let text = raw;

  // 1. Converter quebras e tags de bloco HTML para novas linhas, removendo tags HTML
  if (/<[a-z][\s\S]*>/i.test(text)) {
    text = text
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|h[1-6]|pre|blockquote)>/gi, '\n')
      .replace(/<(p|div|li|tr|h[1-6]|pre|blockquote)[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '');
  }

  // 2. Decodificar entidades HTML comuns
  text = text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#160;/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/gi, "'");

  // 3. Normalizar espaços não-convencionais e tabs (4 espaços para manter alinhamento de acordes)
  text = text
    .replace(/[\u00A0\u200B\u200C\u200D\uFEFF]/g, ' ')
    .replace(/\t/g, '    ');

  // 4. Normalizar quebras de linha
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // 5. Normalizar linhas e cifras no padrão musical universal
  const lines = text.split('\n').map(line => {
    const trimmedLine = line.replace(/\s+$/, '');
    if (isChordLine(trimmedLine)) {
      const parts = trimmedLine.split(/(\s+)/);
      return parts.map(part => {
        const trimmedPart = part.trim();
        if (CHORD_REGEX_EXACT.test(trimmedPart)) {
          return formatChordNotation(trimmedPart);
        }
        return part;
      }).join('');
    }
    return trimmedLine;
  });

  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
};

/**
 * Ajusta o texto de uma cifra dividindo as frases por linhas (ex: pontuações como vírgulas, pontos)
 * mantendo as cifras/notas exatamente nas suas posições relativas originais acima das palavras.
 */
export const adjustPhrasesWithChords = (rawContent: string): string => {
  if (!rawContent) return '';

  let text = rawContent;
  if (/<[a-z][\s\S]*>/i.test(text)) {
    text = text
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|h[1-6]|pre|blockquote)>/gi, '\n')
      .replace(/<[^>]+>/g, '');
  }

  const rawLines = text.split('\n');
  const resultLines: string[] = [];

  let i = 0;
  while (i < rawLines.length) {
    const currentLine = rawLines[i];
    const nextLine = i + 1 < rawLines.length ? rawLines[i + 1] : null;

    if (isChordLine(currentLine) && nextLine !== null && !isChordLine(nextLine) && nextLine.trim().length > 0) {
      const chordLine = currentLine;
      const lyricLine = nextLine;

      const chordMatches: { chord: string; index: number }[] = [];
      const parts = chordLine.split(/(\s+)/);
      let currPos = 0;
      for (const p of parts) {
        const trimmedP = p.trim();
        if (trimmedP.length > 0 && CHORD_REGEX_EXACT.test(trimmedP)) {
          const foundIdx = chordLine.indexOf(trimmedP, currPos);
          if (foundIdx !== -1) {
            chordMatches.push({ chord: trimmedP, index: foundIdx });
            currPos = foundIdx + trimmedP.length;
          } else {
            currPos += p.length;
          }
        } else {
          currPos += p.length;
        }
      }

      const phraseMatches = lyricLine.match(/[^,.:;!?—\n]+[,.:;!?—]?/g) || [lyricLine];

      let lyricSearchPos = 0;
      let processedAny = false;

      for (const pText of phraseMatches) {
        const trimmedPhrase = pText.trim();
        if (!trimmedPhrase) continue;

        const pStart = lyricLine.indexOf(pText, lyricSearchPos);
        const pEnd = pStart !== -1 ? pStart + pText.length : lyricSearchPos + pText.length;
        lyricSearchPos = pEnd;

        const chordsInPhrase = chordMatches.filter(c => c.index >= pStart && c.index < pEnd);

        if (chordsInPhrase.length > 0) {
          let newChordLine = '';
          for (const cMatch of chordsInPhrase) {
            const relIndex = Math.max(0, cMatch.index - pStart);
            if (newChordLine.length < relIndex) {
              newChordLine += ' '.repeat(relIndex - newChordLine.length);
            } else if (newChordLine.length > relIndex) {
              newChordLine += ' ';
            }
            newChordLine += cMatch.chord;
          }
          resultLines.push(newChordLine);
        }

        resultLines.push(trimmedPhrase);
        processedAny = true;
      }

      if (!processedAny) {
        resultLines.push(chordLine);
        resultLines.push(lyricLine);
      }

      i += 2;
    } else if (!isChordLine(currentLine) && currentLine.trim().length > 0) {
      const phraseMatches = currentLine.match(/[^,.:;!?—\n]+[,.:;!?—]?/g) || [currentLine];
      for (const pText of phraseMatches) {
        const trimmed = pText.trim();
        if (trimmed) {
          resultLines.push(trimmed);
        }
      }
      i++;
    } else {
      resultLines.push(currentLine);
      i++;
    }
  }

  return resultLines.join('\n').replace(/\n{3,}/g, '\n\n');
};

/**
 * Extrai e mantém apenas a introdução, tom/capo e a estrutura principal de acordes da música,
 * omitindo as letras longas de estrofes/versos.
 */
export const extractOnlyIntroAndChords = (rawContent: string): string => {
  if (!rawContent) return '';
  const lines = rawContent.split('\n');
  const resultLines: string[] = [];

  let inIntro = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const lower = trimmed.toLowerCase();

    // Preservar linhas de tom, capotraste, afinação
    if (
      lower.startsWith('tom') ||
      lower.startsWith('capo') ||
      lower.startsWith('key') ||
      lower.startsWith('afinação') ||
      lower.startsWith('afinacao')
    ) {
      resultLines.push(line);
      continue;
    }

    // Identificar Seção de Introdução / Solo / Tablaturas
    if (
      lower.includes('intro') ||
      lower.includes('introdução') ||
      lower.includes('introducao') ||
      lower.includes('solo') ||
      lower.includes('tab')
    ) {
      inIntro = true;
      resultLines.push(line);
      continue;
    }

    // Tablaturas (ex: e|---, B|---)
    if (/^[eBGDAEa-g]\|/.test(trimmed)) {
      resultLines.push(line);
      continue;
    }

    // Se estiver na seção de introdução, manter até o próximo bloco de letra
    if (inIntro) {
      if (trimmed.startsWith('[') && !lower.includes('intro')) {
        inIntro = false;
      } else {
        resultLines.push(line);
        continue;
      }
    }

    // Se for uma linha com acordes
    if (isChordLine(line)) {
      resultLines.push(line);
      continue;
    }

    // Se for cabeçalho de seção (ex: [Refrão], [Primeira Parte], [Ponte])
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      resultLines.push(line);
      continue;
    }
  }

  const cleaned = resultLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return cleaned || rawContent;
};

// Components
const Logo = ({ className = "w-10 h-10" }: { className?: string }) => (
  <div className={`relative flex items-center justify-center overflow-hidden ${className}`}>
    <img
      src="/assets/aistudio/IMG_3533_e60df95e.jpeg"
      alt="Paróquia Nossa Senhora da Luz - Foz do Iguaçu/PR"
      className="w-full h-full object-cover"
    />
  </div>
);

const PasswordView = ({ onUnlock, onOpenGuide, accessUsers, massaPhotos, instagramPosts = [] }: { onUnlock: (role: 'admin' | 'viewer', identifier: string, id?: string, isMaster?: boolean) => void, onOpenGuide: () => void, accessUsers: AccessUser[], massaPhotos: MassaPhoto[], instagramPosts?: InstagramPost[] }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const [showRequestAccessModal, setShowRequestAccessModal] = useState(false);
  const [requestName, setRequestName] = useState('');
  const [requestGroup, setRequestGroup] = useState('');
  const [requestContact, setRequestContact] = useState('');
  const [requestEmailSentNotice, setRequestEmailSentNotice] = useState(false);
  const adminUsername = 'Vilmardigital';
  const adminPassword = '4526';
  const userPasswordDefault = '7946';
  const ownerEmail = 'vilmardigital@gmail.com';

  const buildRequestMailtoUrl = () => {
    const subject = encodeURIComponent('Solicitação de Acesso - catoliCifras');
    const body = encodeURIComponent(
      `Olá! Estou acessando o catoliCifras pela primeira vez e gostaria de solicitar meu acesso.\n\n` +
      `Nome: ${requestName.trim() || '(não informado)'}\n` +
      `Paróquia / Grupo: ${requestGroup.trim() || '(não informado)'}\n` +
      `E-mail / Contato: ${requestContact.trim() || '(não informado)'}`
    );
    return `mailto:${ownerEmail}?subject=${subject}&body=${body}`;
  };

  const handleOpenRequestEmail = () => {
    window.location.href = buildRequestMailtoUrl();
    setRequestEmailSentNotice(true);
  };

  const [currentSlide, setCurrentSlide] = useState(0);

  // Use live @paroquia_nsluz Instagram posts in the login banner carousel
  const displayBanners = useMemo(() => {
    if (instagramPosts && instagramPosts.length > 0) {
      return instagramPosts.map(post => ({
        id: post.id,
        url: post.imageUrl,
        description: post.shortCaption || 'Paróquia Nossa Senhora da Luz',
        date: post.date ? `INSTAGRAM • ${post.date.split('-').reverse().join('/')}` : '@PAROQUIA_NSLUZ'
      }));
    }
    return [
      {
        id: 'default1',
        url: '',
        description: 'Paróquia Nossa Senhora da Luz • @paroquia_nsluz',
        date: 'INSTAGRAM DA PARÓQUIA'
      },
      {
        id: 'default2',
        url: '',
        description: 'Encontre cifras, grave áudios e crie playlists litúrgicas.',
        date: 'CATOLICIFRAS'
      }
    ];
  }, [instagramPosts]);

  // Handle active slide out of bounds
  useEffect(() => {
    if (currentSlide >= displayBanners.length) {
      setCurrentSlide(0);
    }
  }, [displayBanners.length, currentSlide]);

  // Auto transition slides
  useEffect(() => {
    if (displayBanners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % displayBanners.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [displayBanners.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const normalizedUsername = username.replace(/[^a-zA-ZÀ-ÿ]/g, '').trim();
    const normalizedPassword = password.replace(/\D/g, '').trim();

    if (!normalizedUsername || !normalizedPassword) {
      setError(true);
      setTimeout(() => setError(false), 2000);
      return;
    }

    // Check dynamic users first
    const foundUser = accessUsers.find(u => 
      u.name.toLowerCase() === normalizedUsername.toLowerCase() && 
      u.password === normalizedPassword
    );
    if (foundUser) {
      const actualRole = foundUser.role === 'master' ? 'admin' : foundUser.role;
      const isMasterUser = foundUser.role === 'master';
      onUnlock(actualRole, foundUser.name, foundUser.id, isMasterUser);
      return;
    }

    // Fallback to fixed credentials
    if (normalizedUsername.toLowerCase() === adminUsername.toLowerCase() && normalizedPassword === adminPassword) {
      onUnlock('admin', adminUsername, undefined, true);
    } else if (normalizedUsername.toLowerCase() === 'usuario' && normalizedPassword === userPasswordDefault) {
      onUnlock('viewer', 'Usuário Padrão', undefined, false);
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-start gap-y-2.5 sm:gap-y-3.5 bg-emerald-50/20 px-4 text-center select-none overflow-y-auto relative pt-3 sm:pt-4 md:pt-5 pb-3">
      {/* Background decoration */}
      <div className="absolute -top-20 -right-20 w-85 h-85 bg-emerald-200/30 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 w-85 h-85 bg-emerald-200/30 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-orange-100/10 blur-[150px] rounded-full pointer-events-none" />
      
      {/* Mini Logo & Title grouped tightly at the very top */}
      <div className="flex flex-col items-center shrink-0 gap-y-0.5 mt-0.5 sm:mt-1">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ 
            type: "spring",
            stiffness: 260,
            damping: 20,
            duration: 0.6 
          }}
          className="relative"
        >
          {/* Animated Glow Effect */}
          <motion.div 
            animate={{ 
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.6, 0.3]
            }}
            transition={{ 
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="absolute inset-x-0 inset-y-0 bg-emerald-500 rounded-full blur-xl opacity-40 animate-pulse"
          />
          
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 bg-emerald-950 rounded-2xl flex items-center justify-center overflow-hidden shadow-lg shadow-emerald-500/20 border-2 border-emerald-400/60">
            <Logo className="w-full h-full" />
          </div>
        </motion.div>

        <motion.div 
          initial={{ y: 5, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.05 }}
          className="flex items-center justify-center gap-2 sm:gap-2.5"
        >
          <img 
            src={ourLadyImg} 
            alt="Nossa Senhora" 
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-full object-cover border-2 border-amber-300/80 shadow-xs shrink-0" 
            referrerPolicy="no-referrer"
          />
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-wider font-outfit text-center text-3d-title select-none">
            catoliCifras
          </h1>
          <img 
            src={ourLadyImg} 
            alt="Nossa Senhora" 
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-full object-cover border-2 border-amber-300/80 shadow-xs shrink-0" 
            referrerPolicy="no-referrer"
          />
        </motion.div>
      </div>

      {/* EVENT BANNERS CAROUSEL SLIDE (SIGNIFICANTLY LARGER & HIGHLIGHTED) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="w-full max-w-[380px] sm:max-w-[520px] md:max-w-[640px] lg:max-w-[700px] aspect-video max-h-[220px] sm:max-h-[300px] md:max-h-[360px] lg:max-h-[390px] rounded-2xl md:rounded-3xl overflow-hidden relative border-4 border-emerald-500 bg-black shadow-[0_20px_50px_rgba(16,185,129,0.3)] shrink hover:scale-[1.01] transition-all duration-300 ring-4 ring-emerald-500/15"
      >
        {displayBanners.map((banner, index) => (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ 
              opacity: currentSlide === index ? 1 : 0,
              scale: currentSlide === index ? 1 : 1.03
            }}
            transition={{ duration: 0.5 }}
            className={`absolute inset-0 flex flex-col justify-end ${currentSlide === index ? 'pointer-events-auto' : 'pointer-events-none'}`}
          >
            {banner.url ? (
              <div className="absolute inset-0 bg-neutral-950 overflow-hidden flex items-center justify-center">
                {/* Imagem de fundo desfocada para preencher as bordas sem cortes brutos */}
                <img 
                  src={banner.url} 
                  alt="" 
                  className="absolute inset-0 w-full h-full object-cover blur-lg opacity-45 scale-110 select-none pointer-events-none"
                  referrerPolicy="no-referrer"
                />
                {/* Imagem principal centralizada sem cortes */}
                <img 
                  src={banner.url} 
                  alt={banner.description || "Banner"} 
                  className="relative w-full h-full object-contain z-10 select-none pointer-events-none"
                  referrerPolicy="no-referrer"
                />
              </div>
            ) : (
              // Solid modern elegant gradient banner fallback
              <div className="absolute inset-0 bg-gradient-to-tr from-emerald-600 via-teal-600 to-orange-550 flex flex-col justify-center items-center p-4">
                <Music className="w-10 h-10 text-emerald-250 animate-pulse opacity-80 mb-2" />
              </div>
            )}
            
            {/* Elegant dark gradient overlay only covering the bottom third for text, leaving content 100% visible and uncropped */}
            {(banner.description || banner.date) && (
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex flex-col justify-end p-3 text-left z-20">
                {banner.date && (
                  <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-emerald-300 drop-shadow-md mb-0.5">
                    {banner.date}
                  </span>
                )}
                {banner.description && (
                  <p className="text-white text-[10px] sm:text-xs md:text-sm font-black leading-snug uppercase drop-shadow-md line-clamp-1">
                    {banner.description}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        ))}

        {/* Carousel indicators dots */}
        {displayBanners.length > 1 && (
          <div className="absolute bottom-3 right-3 flex gap-1 z-10 bg-black/30 backdrop-blur-xs px-2 py-1 rounded-full">
            {displayBanners.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentSlide(idx)}
                className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${currentSlide === idx ? 'bg-emerald-400 scale-125 w-3' : 'bg-white/50 hover:bg-white/80'}`}
              />
            ))}
          </div>
        )}
      </motion.div>
 
      {/* Login Card for clean, polished form visualization */}
      <motion.div
        initial={{ y: 15, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="w-full max-w-[380px] sm:max-w-[520px] md:max-w-[640px] lg:max-w-[700px] bg-white/95 backdrop-blur-md rounded-2xl p-4 sm:p-5 md:p-6 border border-emerald-100/60 shadow-xl shadow-emerald-950/5 shrink-0"
      >
        <form onSubmit={handleSubmit} className="space-y-2 text-left">
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase tracking-widest font-black text-emerald-900 ml-1">Usuário (somente letras)</label>
            <div className="relative">
              <LogIn className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600" />
              <input 
                type="text"
                placeholder="Digite seu login (somente letras)"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-ZÀ-ÿ]/g, ''))}
                pattern="[A-Za-zÀ-ÿ]+"
                title="O login aceita apenas letras"
                autoComplete="username"
                className={`w-full bg-stone-50/50 border-2 ${error ? 'border-red-500' : 'border-zinc-250 focus:border-emerald-500'} text-zinc-900 pl-10 pr-4 py-2 rounded-xl outline-none transition-all placeholder:text-zinc-650 font-bold text-xs shadow-sm focus:ring-4 focus:ring-emerald-100/50`}
                autoFocus
              />
            </div>
          </div>
 
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase tracking-widest font-black text-emerald-950 ml-1 font-sans">Senha (somente números)</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600" />
              <input 
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="Digite sua senha (somente números)"
                value={password}
                onChange={(e) => setPassword(e.target.value.replace(/\D/g, ''))}
                title="A senha aceita apenas números"
                autoComplete="current-password"
                className={`w-full bg-stone-50/50 border-2 ${error ? 'border-red-500' : 'border-zinc-250 focus:border-emerald-500'} text-zinc-950 pl-10 pr-4 py-2 rounded-xl outline-none transition-all placeholder:text-zinc-650 font-bold tracking-widest text-xs shadow-sm focus:ring-4 focus:ring-emerald-100/50`}
              />
            </div>
          </div>
 
          <div className="h-1.5 relative">
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 2 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute inset-x-0 -top-1.5 text-red-650 text-[11px] font-black text-center"
              >
                Credenciais incorretas. Tente novamente!
              </motion.div>
            )}
          </div>
 
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            className="w-full bg-orange-600 hover:bg-orange-500 text-white font-extrabold py-2.5 rounded-xl transition-all shadow-md shadow-orange-600/20 font-display uppercase tracking-wider text-xs cursor-pointer flex items-center justify-center gap-2"
          >
            Acessar Sistema
          </motion.button>

          <div className="pt-2 border-t border-emerald-100/80 space-y-2">
            <button
              type="button"
              onClick={() => {
                setRequestEmailSentNotice(false);
                setShowRequestAccessModal(true);
              }}
              className="w-full py-2 px-3 rounded-xl bg-orange-50 hover:bg-orange-100/80 border border-orange-200 text-orange-800 font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5 text-orange-600 shrink-0" />
              <span>Primeiro acesso? Solicitar acesso por e-mail</span>
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              className="w-full py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 text-emerald-900 font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Como usar o aplicativo · Guia em Fotos e Vídeos</span>
            </button>

            <a
              href="https://drive.google.com/file/d/19966XOOqeA2lm9RsXrfVyFgc6rCeq-O1/view?usp=drivesdk"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold text-xs uppercase tracking-wider transition-colors shadow-sm shadow-emerald-700/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Baixar Aplicativo</span>
            </a>
          </div>
        </form>
      </motion.div>
 
      <div className="flex flex-col items-center gap-2 text-zinc-500 text-[10px] font-bold select-none mt-auto mb-1 shrink-0">
        <div>© 2026 catoliCifras • Versão 2.4</div>
      </div>

      {/* Modal: Solicitar Acesso via E-mail */}
      {showRequestAccessModal && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4 text-left"
          onClick={() => setShowRequestAccessModal(false)}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-orange-100 overflow-hidden"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-orange-600 to-orange-500 text-white flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-base tracking-tight leading-tight">
                    Solicitar Acesso
                  </h3>
                  <p className="text-xs text-orange-100 font-medium truncate mt-0.5">
                    Envie sua solicitação ao administrador
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRequestAccessModal(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-gray-600 leading-relaxed">
                Preencha seus dados abaixo e clique em solicitar para enviar sua solicitação de acesso por e-mail ao administrador.
              </p>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase tracking-widest text-gray-500">
                  Seu Nome
                </label>
                <input
                  type="text"
                  value={requestName}
                  onChange={(e) => setRequestName(e.target.value)}
                  placeholder="Ex: Maria Silva"
                  className="w-full bg-orange-50/40 border border-orange-200 rounded-xl px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase tracking-widest text-gray-500">
                  Paróquia / Grupo de Oração (opcional)
                </label>
                <input
                  type="text"
                  value={requestGroup}
                  onChange={(e) => setRequestGroup(e.target.value)}
                  placeholder="Ex: Ministério de Música São José"
                  className="w-full bg-orange-50/40 border border-orange-200 rounded-xl px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase tracking-widest text-gray-500">
                  Seu E-mail ou WhatsApp para retorno
                </label>
                <input
                  type="text"
                  value={requestContact}
                  onChange={(e) => setRequestContact(e.target.value)}
                  placeholder="Ex: seuemail@gmail.com ou (11) 99999-9999"
                  className="w-full bg-orange-50/40 border border-orange-200 rounded-xl px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              {requestEmailSentNotice && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Seu aplicativo de e-mail foi aberto para enviar a solicitação ao administrador.</span>
                </div>
              )}

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleOpenRequestEmail}
                  className="w-full py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs uppercase tracking-wider shadow-md shadow-orange-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>Solicitar Acesso por E-mail</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

const getCategoryIcon = (category: Category, className: string = "w-6 h-6") => {
  switch (category) {
    case 'Entrada': return <Church className={className} />;
    case 'Ato penitência':
    case 'Perdão': return <HandHeart className={className} />;
    case 'Glória': return <Sun className={className} />;
    case 'Santo': return <Crown className={className} />;
    case 'Aleluia': return <Mic2 className={className} />;
    case 'Salmos': return <Music className={className} />;
    case 'Cordeiro': return <Heart className={className} />;
    case 'Ofertório': return <Gift className={className} />;
    case 'Comunhão': return <Layers className={className} />;
    case 'Final': return <Flag className={className} />;
    case 'Tempo do Advento': return <Flame className={className} />;
    case 'Comum': return <Music className={className} />;
    case 'Grupo de Oração': return <Users className={className} />;
    case 'Espírito Santo': return <Sparkles className={className} />;
    case 'Louvor': return <Mic2 className={className} />;
    case 'Mariana': return <Heart className={className} />;
    case 'Entrega': return <HandHeart className={className} />;
    case 'Adoração': return <Crown className={className} />;
    case 'Amor de Deus': return <Heart className={className} />;
    case 'Salvação': return <Sun className={className} />;
    case 'Fé': return <Sparkles className={className} />;
    case 'Senhorio de Jesus': return <Crown className={className} />;
    case 'Cura interior': return <HandHeart className={className} />;
    case 'Perseverança': return <Flag className={className} />;
    case 'Promessa do Pai': return <Gift className={className} />;
    default: return <Music className={className} />;
  }
};

const getCategoryGradient = (category: Category) => {
  return 'from-orange-300 to-orange-500';
};

const getYoutubeEmbedUrl = (url: string, autoplay: boolean = true) => {
  const videoId = getYoutubeId(url);
  return videoId
    ? `https://www.youtube.com/embed/${videoId}${autoplay ? '?autoplay=1' : ''}`
    : null;
};

const transposeChord = (chord: string, semitones: number) => {
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  
  const latinToStandard: { [key: string]: string } = {
    'Dó': 'C', 'Do': 'C',
    'Ré': 'D', 'Re': 'D',
    'Mi': 'E',
    'Fá': 'F', 'Fa': 'F',
    'Sol': 'G',
    'Lá': 'A', 'La': 'A',
    'Si': 'B'
  };

  const trans = (c: string) => {
    // Normalize Latin to Standard notation first
    let normalizedChord = c;
    for (const [latin, standard] of Object.entries(latinToStandard)) {
      if (normalizedChord.startsWith(latin)) {
        normalizedChord = normalizedChord.replace(latin, standard);
        break;
      }
    }
    
    // Separate the note from the rest of the chord (m7, etc.)
    const match = normalizedChord.match(/^([A-G][b#]?)(.*)/);
    if (!match) return c;
    
    let note = match[1];
    const suffix = match[2];
    
    let index = notes.indexOf(note);
    // If not found in notes (standard), try to normalize/handle flats if necessary, 
    // but with normalization above it should be standard.
    
    if (index === -1) return c;
    
    const newIndex = (index + semitones + 12) % 12;
    return notes[newIndex] + suffix;
  };

  // Handle slash chords (e.g., C/G)
  if (chord.includes('/')) {
    const parts = chord.split('/');
    return trans(parts[0]) + '/' + trans(parts[1]);
  }
  
  return trans(chord);
};

const highlightChords = (html: string) => {
  if (!html) return '';
  
  // Clean existing spans to avoid duplicates
  const cleanedHtml = html.replace(/<span className="text-orange-600 font-bold">([^<]+)<\/span>/g, '$1')
                          .replace(/<span class="text-orange-600 font-bold">([^<]+)<\/span>/g, '$1')
                          .replace(/<span className="text-chord-orange font-bold font-mono">([^<]+)<\/span>/g, '$1')
                          .replace(/<span class="text-chord-orange font-bold font-mono">([^<]+)<\/span>/g, '$1')
                          .replace(/<span className="text-chord-orange font-bold">([^<]+)<\/span>/g, '$1')
                          .replace(/<span class="text-chord-orange font-bold">([^<]+)<\/span>/g, '$1');
                          
  return cleanedHtml.replace(CHORD_REGEX, (match) => {
    const formatted = formatChordNotation(match);
    return `<span class="text-chord-orange font-bold font-mono">${formatted}</span>`;
  });
};

const isChordLine = (line: string) => {
  const trimmed = line.trim();
  if (!trimmed) return false;
  // Remove tags HTML para análise de texto puro
  const plainText = trimmed.replace(/<[^>]*>/g, '').trim();
  
  // Remove cabeçalhos de seções que não são letras ou cifras (ex: [Intro], [Solo], (Arranjo))
  const cleaned = plainText.replace(/\[[^\]]+\]/g, '').replace(/\([^)]+\)/g, '').trim();
  if (!cleaned) return false;

  const words = cleaned.split(/\s+/).filter(w => w.length > 0);
  const wordsCount = words.length;
  if (wordsCount === 0) return false;

  // Verifica se todas as palavras limpas na linha são candidatas a cifra válidas
  const allWordsAreChords = words.every(w => {
    const cleanWord = w.replace(/[,.:;!?()]/g, '').trim();
    return CHORD_REGEX_EXACT.test(cleanWord);
  });
  
  const chordsCount = words.filter(w => {
    const cleanWord = w.replace(/[,.:;!?()]/g, '').trim();
    if (!cleanWord) return false;
    
    const isExactlyChord = CHORD_REGEX_EXACT.test(cleanWord);
    if (!isExactlyChord) return false;

    // Se for uma palavra excluída comum (como 'A', 'E', 'Do'...)
    // só contamos como cifra sob duas condições:
    // 1. Há apenas essa palavra na linha.
    // 2. Ou TODAS as palavras da linha são cifras válidas.
    if (EXCLUDED_WORDS.includes(cleanWord)) {
      return allWordsAreChords || wordsCount === 1;
    }
    
    return true;
  }).length;
  
  return chordsCount / wordsCount >= 0.4;
};

const prepareDisplayLines = (content: string, isHtml: boolean): string[] => {
  if (!content) return [];
  const cleanContent = content.replace(/\r\n?/g, '\n');
  if (!isHtml) {
    return cleanContent.split('\n');
  }
  const normalized = cleanContent
    .replace(/<\s*br\s*\/?\s*>/gi, '\n')
    .replace(/<\/\s*(?:p|div|li|h[1-6]|pre)\s*>/gi, '\n')
    .replace(/<\s*(?:p|div|li|h[1-6]|pre)[^>]*>/gi, '');
  return normalized.split('\n');
};

const FullScreenSong = ({ song, onClose, onPrev, onNext, initialTranspose = 0, onTransposeChange, isPlaylistMode = false, hideChords = false, onToggleHideChords, scrollSyncOwnerKey = 'master', canSaveToCloud = false, onSaveScrollSync, onSaveLineHighlights }: { 
  song: Song, 
  onClose: () => void,
  onPrev?: () => void,
  onNext?: () => void,
  initialTranspose?: number,
  onTransposeChange?: (val: number) => void,
  isPlaylistMode?: boolean,
  hideChords?: boolean,
  onToggleHideChords?: () => void,
  scrollSyncOwnerKey?: string,
  canSaveToCloud?: boolean,
  onSaveScrollSync?: (songId: string, data: ScrollSyncData | null) => Promise<void>,
  onSaveLineHighlights?: (songId: string, highlights: SongHighlightsMap | null) => Promise<void>
}) => {
  const isOnline = useOnlineStatus();
  const [showPlayer, setShowPlayer] = useState(false);
  const [transpose, setTranspose] = useState(initialTranspose);
  const UNIFIED_DEFAULT_FONT_SIZE = 19;
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const savedUnifiedFont = localStorage.getItem('cifras_font_size_unified');
      if (savedUnifiedFont) {
        const parsed = parseInt(savedUnifiedFont, 10);
        if (!isNaN(parsed) && parsed >= 14 && parsed <= 36) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return UNIFIED_DEFAULT_FONT_SIZE;
  });

  // Salvar preferência unificada de tamanho de fonte no localStorage ao alterar
  useEffect(() => {
    try {
      localStorage.setItem('cifras_font_size_unified', String(fontSize));
    } catch (e) {
      console.error(e);
    }
  }, [fontSize]);

  const [showControls, setShowControls] = useState(true);
  const [isAppFullScreen, setIsAppFullScreen] = useState(false);

  const [isBarHoveredOrTouched, setIsBarHoveredOrTouched] = useState(false);
  const touchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleBarTouchStart = () => {
    setIsBarHoveredOrTouched(true);
    if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
  };

  const handleBarTouchEnd = () => {
    if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
    touchTimeoutRef.current = setTimeout(() => {
      setIsBarHoveredOrTouched(false);
    }, 3000);
  };

  const toggleFullscreen = async () => {
    try {
      if (!isAppFullScreen) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch (err) {
      console.info("Native fullscreen request blocked or not supported:", err);
    }
    setIsAppFullScreen(!isAppFullScreen);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyNativeFull = !!document.fullscreenElement;
      if (!isCurrentlyNativeFull && isAppFullScreen) {
        setIsAppFullScreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isAppFullScreen]);

  useEffect(() => {
    setTranspose(initialTranspose);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0 });
    }
  }, [initialTranspose, song.id]);

  useEffect(() => {
    let wakeLock: any = null;
    
    const requestWakeLock = async () => {
      if ('wakeLock' in navigator) {
        try {
          wakeLock = await (navigator as any).wakeLock.request('screen');
        } catch (err: any) {
          if (err?.name === 'NotAllowedError' || err?.message?.includes('permissions policy') || err?.message?.includes('disallowed')) {
            console.info('Wake Lock desabilitado por política de permissões neste ambiente.');
          } else {
            console.warn('Wake Lock falhou:', err);
          }
        }
      }
    };

    requestWakeLock();
    document.body.style.overflow = 'hidden';

    return () => {
      if (wakeLock) {
        wakeLock.release().catch((err: any) => console.error('Wake Lock release failed:', err));
      }
      document.body.style.overflow = 'auto';
    };
  }, []);

  const [displayContent, setDisplayContent] = useState<string>(song?.content || '');

  useEffect(() => {
    setDisplayContent(song?.content || '');
  }, [song?.content]);

  const handleAdjustPhrases = () => {
    const adjusted = adjustPhrasesWithChords(displayContent);
    setDisplayContent(adjusted);
  };

  const handleTranspose = (delta: number) => {
    const newVal = transpose + delta;
    setTranspose(newVal);
    onTransposeChange?.(newVal);
  };

  const transposeHtml = (html: string, semitones: number) => {
    const cleanedHtml = html.replace(/<span className="text-orange-600 font-bold">([^<]+)<\/span>/g, '$1')
                            .replace(/<span class="text-orange-600 font-bold">([^<]+)<\/span>/g, '$1')
                            .replace(/<span className="text-chord-orange font-bold font-mono">([^<]+)<\/span>/g, '$1')
                            .replace(/<span class="text-chord-orange font-bold font-mono">([^<]+)<\/span>/g, '$1')
                            .replace(/<span className="text-chord-orange font-bold">([^<]+)<\/span>/g, '$1')
                            .replace(/<span class="text-chord-orange font-bold">([^<]+)<\/span>/g, '$1');

    return cleanedHtml.replace(CHORD_REGEX, (match) => {
      let chord = semitones !== 0 ? transposeChord(match, semitones) : match;
      chord = formatChordNotation(chord);
      return `<span class="text-chord-orange font-bold font-mono">${chord}</span>`;
    });
  };

  const isHtml = /<[a-z][\s\S]*>/i.test(displayContent || '');
  const processedContent = displayContent || "";

  const dragControls = useDragControls();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const youtubeVideoId = useMemo(() => getYoutubeId(song?.youtubeUrl || ''), [song?.youtubeUrl]);
  const autoMatchedSongIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!song?.id || !song?.title || youtubeVideoId || !isOnline || !db) return;
    if (autoMatchedSongIdsRef.current.has(song.id)) return;
    autoMatchedSongIdsRef.current.add(song.id);
    let cancelled = false;
    (async () => {
      try {
        const match = await findYoutubeVideoForSong({
          title: song.title,
          artist: song.artist,
          category: song.category
        });
        if (!cancelled && match?.url) {
          await updateDoc(doc(db, 'songs', song.id), {
            youtubeUrl: match.url,
            updatedAt: serverTimestamp()
          });
        }
      } catch (err) {
        console.warn('Erro ao buscar vídeo do YouTube para cifra aberta:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [song?.id, song?.title, song?.artist, song?.category, youtubeVideoId, isOnline]);

  const displayLines = useMemo(
    () => prepareDisplayLines(processedContent, isHtml),
    [processedContent, isHtml]
  );

  const isLyricsOnlyMode = Boolean(hideChords);
  const lyricsOnlyHiddenIndices = useMemo(() => {
    if (!isLyricsOnlyMode) return new Set<number>();
    const hidden = new Set<number>();
    let lastWasBlankOrHiddenStart = true;
    displayLines.forEach((rawLine, idx) => {
      const plain = rawLine.replace(/<[^>]*>/g, '').trim();
      if (plain.length === 0) {
        if (lastWasBlankOrHiddenStart) {
          hidden.add(idx);
        } else {
          lastWasBlankOrHiddenStart = true;
        }
        return;
      }
      const chords = isChordLine(rawLine);
      const tone = /^Tom:\s*[A-G]/i.test(plain);
      const instrumental = /^\[(?:Intro|Solo|Instrumental|Interl[uú]dio|Dedilhado|Tab)[^\]]*\]$/i.test(plain);
      if (chords || tone || instrumental) {
        hidden.add(idx);
        return;
      }
      lastWasBlankOrHiddenStart = false;
    });
    return hidden;
  }, [isLyricsOnlyMode, displayLines]);

  const edgeTapStartRef = useRef<{ x: number; y: number } | null>(null);

  // =========================================================================
  // Sistema de Rolagem Sincronizada por Toque (Gravação da Leitura + Player)
  // =========================================================================
  const [localSavedScrollSync, setLocalSavedScrollSync] = useState<ScrollSyncData | null>(() =>
    readLocalScrollSync(song.id)
  );

  useEffect(() => {
    setLocalSavedScrollSync(readLocalScrollSync(song.id));
  }, [song.id]);

  const activeScrollSync = useMemo<ScrollSyncData | null>(() => {
    const cloudSync =
      (scrollSyncOwnerKey && song.scrollSyncByOwner?.[scrollSyncOwnerKey]) ||
      song.scrollSync ||
      null;
    const hasCloud = Boolean(cloudSync && Array.isArray(cloudSync.keyframes) && cloudSync.keyframes.length > 0);
    const hasLocal = Boolean(
      localSavedScrollSync &&
      Array.isArray(localSavedScrollSync.keyframes) &&
      localSavedScrollSync.keyframes.length > 0
    );

    if (hasCloud && hasLocal) {
      return (cloudSync!.updatedAt || 0) >= (localSavedScrollSync!.updatedAt || 0)
        ? cloudSync!
        : localSavedScrollSync!;
    }
    if (hasCloud) return cloudSync!;
    if (hasLocal) return localSavedScrollSync!;
    return null;
  }, [song.scrollSync, song.scrollSyncByOwner, scrollSyncOwnerKey, localSavedScrollSync]);

  const [isRecordingScroll, setIsRecordingScroll] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [recordingMovesCount, setRecordingMovesCount] = useState(0);
  const [recordingCues, setRecordingCues] = useState<ScrollMovementCue[]>([]);
  const [recordingPhraseMarks, setRecordingPhraseMarks] = useState<ScrollSyncPhraseMark[]>([]);
  const [recordingNoOverflowHint, setRecordingNoOverflowHint] = useState(false);
  const [isSavingScrollSync, setIsSavingScrollSync] = useState(false);

  const [isPlayingScroll, setIsPlayingScroll] = useState(false);
  const [playbackCueAlert, setPlaybackCueAlert] = useState<{
    cueId: number;
    lineIndex: number | null;
    phase: 'warning' | 'moving';
    direction: 'down' | 'up';
    secondsLeft: number;
  } | null>(null);
  const [confirmClearSync, setConfirmClearSync] = useState(false);
  const [scrollSyncToast, setScrollSyncToast] = useState<string | null>(null);
  const [scrollMetrics, setScrollMetrics] = useState<{ maxScroll: number; clientHeight: number }>({
    maxScroll: 0,
    clientHeight: 0
  });

  // =========================================================================
  // Destaque Colorido de Refrão / Trechos da Cifra
  // =========================================================================
  const resolvedInitialHighlights = useCallback((): SongHighlightsMap => {
    const cloudMap =
      (scrollSyncOwnerKey && song.lineHighlightsByOwner?.[scrollSyncOwnerKey]) ||
      song.lineHighlights ||
      null;
    const localMap = readLocalSongHighlights(song.id);
    if (cloudMap && Object.keys(cloudMap).length > 0) {
      return sanitizeHighlightsMap(cloudMap);
    }
    if (localMap && Object.keys(localMap).length > 0) {
      return localMap;
    }
    return {};
  }, [scrollSyncOwnerKey, song.id, song.lineHighlights, song.lineHighlightsByOwner]);

  const [isHighlightMode, setIsHighlightMode] = useState(false);
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [selectedHighlightColor, setSelectedHighlightColor] = useState<HighlightColorKey>('blue');
  const [isHighlightEraser, setIsHighlightEraser] = useState(false);
  const [lineHighlights, setLineHighlights] = useState<SongHighlightsMap>(() => resolvedInitialHighlights());
  const [isSavingHighlights, setIsSavingHighlights] = useState(false);
  const highlightSaveDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isHighlightModeRef = useRef(false);
  useEffect(() => {
    isHighlightModeRef.current = isHighlightMode;
  }, [isHighlightMode]);

  useEffect(() => {
    setIsHighlightMode(false);
    setShowToolsMenu(false);
    setIsHighlightEraser(false);
    setLineHighlights(resolvedInitialHighlights());
    return () => {
      if (highlightSaveDebounceRef.current) {
        clearTimeout(highlightSaveDebounceRef.current);
        highlightSaveDebounceRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id]);

  useEffect(() => {
    if (isHighlightModeRef.current || highlightSaveDebounceRef.current) return;
    setLineHighlights(resolvedInitialHighlights());
  }, [resolvedInitialHighlights]);

  const commitHighlightsSave = useCallback(
    async (nextMap: SongHighlightsMap, showToastAfter = false) => {
      const cleaned = sanitizeHighlightsMap(nextMap);
      const isEmpty = Object.keys(cleaned).length === 0;
      const payload = isEmpty ? null : cleaned;

      writeLocalSongHighlights(song.id, payload);

      if (onSaveLineHighlights && canSaveToCloud) {
        setIsSavingHighlights(true);
        try {
          await onSaveLineHighlights(song.id, payload);
        } catch (err) {
          console.error('Erro ao salvar destaques na nuvem:', err);
        } finally {
          setIsSavingHighlights(false);
        }
      }

      if (showToastAfter) {
        setScrollSyncToast(
          isEmpty
            ? 'Destaques de cor removidos.'
            : canSaveToCloud
            ? 'Destaques salvos na nuvem!'
            : 'Destaques salvos neste aparelho!'
        );
      }
    },
    [canSaveToCloud, onSaveLineHighlights, song.id]
  );

  const scheduleHighlightsSave = useCallback(
    (nextMap: SongHighlightsMap) => {
      const cleaned = sanitizeHighlightsMap(nextMap);
      writeLocalSongHighlights(song.id, Object.keys(cleaned).length > 0 ? cleaned : null);
      if (highlightSaveDebounceRef.current) clearTimeout(highlightSaveDebounceRef.current);
      highlightSaveDebounceRef.current = setTimeout(() => {
        commitHighlightsSave(cleaned, false);
        highlightSaveDebounceRef.current = null;
      }, 1200);
    },
    [commitHighlightsSave, song.id]
  );

  const chorusLineIndices = useMemo(() => findAllChorusLineIndices(displayLines), [displayLines]);

  const hasAnyHighlights = useMemo(() => Object.keys(lineHighlights).length > 0, [lineHighlights]);

  const handleToggleHighlightMode = useCallback(() => {
    setIsHighlightMode((prev) => {
      const next = !prev;
      if (next) {
        if (isRecordingScrollRef.current) {
          cancelScrollRecording();
        }
        if (isPlayingScrollRef.current) {
          pauseScrollPlayback();
        }
        setShowControls(false);
      } else {
        setIsHighlightEraser(false);
      }
      return next;
    });
  }, []);

  const handleApplyHighlightTap = useCallback(
    (lineIdx: number, isChords: boolean, prevIsChord: boolean, nextIsLyric: boolean, isSectionHeader: boolean) => {
      let targetIndices: number[] = [lineIdx];
      if (isSectionHeader) {
        targetIndices = findSectionLineIndices(displayLines, lineIdx);
      } else if (isChords && nextIsLyric) {
        targetIndices = [lineIdx, lineIdx + 1];
      } else if (prevIsChord && !isLyricsOnlyMode) {
        targetIndices = [lineIdx - 1, lineIdx];
      }

      setLineHighlights((prev) => {
        const next: SongHighlightsMap = { ...prev };
        if (isHighlightEraser) {
          targetIndices.forEach((idx) => {
            delete next[String(idx)];
          });
        } else {
          const allAlreadySameColor = targetIndices.every(
            (idx) => prev[String(idx)] === selectedHighlightColor
          );
          targetIndices.forEach((idx) => {
            if (allAlreadySameColor) {
              delete next[String(idx)];
            } else {
              next[String(idx)] = selectedHighlightColor;
            }
          });
        }
        scheduleHighlightsSave(next);
        return next;
      });
    },
    [displayLines, isHighlightEraser, isLyricsOnlyMode, scheduleHighlightsSave, selectedHighlightColor]
  );

  const handleHighlightAllChorus = useCallback(() => {
    if (chorusLineIndices.length === 0) return;
    setIsHighlightEraser(false);
    setLineHighlights((prev) => {
      const allSameColor = chorusLineIndices.every(
        (idx) => prev[String(idx)] === selectedHighlightColor
      );
      const next: SongHighlightsMap = { ...prev };
      chorusLineIndices.forEach((idx) => {
        if (allSameColor) {
          delete next[String(idx)];
        } else {
          next[String(idx)] = selectedHighlightColor;
        }
      });
      if (highlightSaveDebounceRef.current) {
        clearTimeout(highlightSaveDebounceRef.current);
        highlightSaveDebounceRef.current = null;
      }
      commitHighlightsSave(next, false);
      showSyncToast(
        allSameColor
          ? 'Destaque do refrão removido.'
          : `Refrão destacado em ${HIGHLIGHT_COLOR_MAP[selectedHighlightColor].label}!`
      );
      return next;
    });
  }, [chorusLineIndices, commitHighlightsSave, selectedHighlightColor]);

  const handleClearAllHighlights = useCallback(() => {
    if (highlightSaveDebounceRef.current) {
      clearTimeout(highlightSaveDebounceRef.current);
      highlightSaveDebounceRef.current = null;
    }
    setLineHighlights({});
    commitHighlightsSave({}, true);
  }, [commitHighlightsSave]);

  const handleFinishHighlightMode = useCallback(() => {
    if (highlightSaveDebounceRef.current) {
      clearTimeout(highlightSaveDebounceRef.current);
      highlightSaveDebounceRef.current = null;
    }
    commitHighlightsSave(lineHighlights, Object.keys(lineHighlights).length > 0);
    setIsHighlightMode(false);
    setIsHighlightEraser(false);
  }, [commitHighlightsSave, lineHighlights]);

  const savedMovementCues = useMemo<ScrollMovementCue[]>(() => {
    if (!activeScrollSync?.keyframes) return [];
    return extractScrollMovementCues(activeScrollSync.keyframes);
  }, [activeScrollSync]);

  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showSyncToast = useCallback((msg: string) => {
    setScrollSyncToast(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setScrollSyncToast(null);
    }, 3600);
  }, []);

  const isRecordingScrollRef = useRef(false);
  const recPausedRef = useRef(false);
  const recStartPerfRef = useRef(0);
  const recAccumulatedSecRef = useRef(0);
  const recKeyframesRef = useRef<ScrollSyncKeyframe[]>([]);
  const recPhraseMarksRef = useRef<ScrollSyncPhraseMark[]>([]);
  const recTimerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recSettleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRecordedCueCountRef = useRef(0);
  const lineRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const lineTapStartRef = useRef<{ x: number; y: number } | null>(null);

  const isPlayingScrollRef = useRef(false);
  const playRafRef = useRef<number | null>(null);
  const playStartPerfRef = useRef(0);
  const playOffsetSecRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const lastCueAlertKeyRef = useRef<string>('');

  const updateScrollMetrics = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const clientHeight = el.clientHeight;
    setScrollMetrics((prev) =>
      prev.maxScroll === maxScroll && prev.clientHeight === clientHeight
        ? prev
        : { maxScroll, clientHeight }
    );
  }, []);

  useEffect(() => {
    updateScrollMetrics();
    const el = scrollContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => updateScrollMetrics());
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateScrollMetrics, fontSize, displayContent, hideChords, song.id]);

  const getContainerScrollInfo = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return { top: 0, maxScroll: 0, ratio: 0 };
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const top = Math.max(0, Math.min(maxScroll, el.scrollTop));
    const ratio = maxScroll > 0 ? top / maxScroll : 0;
    return { top, maxScroll, ratio };
  }, []);

  const applyScrollRatio = useCallback((ratio: number) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    if (maxScroll <= 0) return;
    isProgrammaticScrollRef.current = true;
    el.scrollTop = Math.max(0, Math.min(1, ratio)) * maxScroll;
    requestAnimationFrame(() => {
      isProgrammaticScrollRef.current = false;
    });
  }, []);

  const stopScrollPlayback = useCallback((resetOffset = false) => {
    isPlayingScrollRef.current = false;
    setIsPlayingScroll(false);
    lastCueAlertKeyRef.current = '';
    setPlaybackCueAlert(null);
    if (playRafRef.current !== null) {
      cancelAnimationFrame(playRafRef.current);
      playRafRef.current = null;
    }
    if (resetOffset) {
      playOffsetSecRef.current = 0;
      setConfirmClearSync(false);
    }
  }, []);

  const stopRecordingTimers = useCallback(() => {
    if (recTimerIntervalRef.current) {
      clearInterval(recTimerIntervalRef.current);
      recTimerIntervalRef.current = null;
    }
    if (recSettleTimeoutRef.current) {
      clearTimeout(recSettleTimeoutRef.current);
      recSettleTimeoutRef.current = null;
    }
  }, []);

  const cancelScrollRecording = useCallback(() => {
    stopRecordingTimers();
    isRecordingScrollRef.current = false;
    recPausedRef.current = false;
    recKeyframesRef.current = [];
    recPhraseMarksRef.current = [];
    lastRecordedCueCountRef.current = 0;
    setIsRecordingScroll(false);
    setIsRecordingPaused(false);
    setRecordingElapsedSec(0);
    setRecordingMovesCount(0);
    setRecordingCues([]);
    setRecordingPhraseMarks([]);
    setRecordingNoOverflowHint(false);
  }, [stopRecordingTimers]);

  // Reset recording & playback cleanly when changing songs or unmounting
  useEffect(() => {
    cancelScrollRecording();
    stopScrollPlayback(true);
    return () => {
      cancelScrollRecording();
      stopScrollPlayback(true);
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, [song.id, cancelScrollRecording, stopScrollPlayback]);

  const getCurrentRecordingSec = useCallback(() => {
    if (recPausedRef.current) return recAccumulatedSecRef.current;
    return recAccumulatedSecRef.current + (performance.now() - recStartPerfRef.current) / 1000;
  }, []);

  const beginActualScrollRecording = useCallback(() => {
    stopScrollPlayback(true);
    stopRecordingTimers();

    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0 });
    }

    updateScrollMetrics();
    const { maxScroll } = getContainerScrollInfo();
    setRecordingNoOverflowHint(maxScroll <= 4);

    recKeyframesRef.current = [{ t: 0, r: 0 }];
    recPhraseMarksRef.current = [];
    lastRecordedCueCountRef.current = 0;
    recAccumulatedSecRef.current = 0;
    recStartPerfRef.current = performance.now();
    recPausedRef.current = false;
    isRecordingScrollRef.current = true;

    setIsRecordingPaused(false);
    setRecordingElapsedSec(0);
    setRecordingMovesCount(0);
    setRecordingCues([]);
    setRecordingPhraseMarks([]);
    setIsRecordingScroll(true);

    recTimerIntervalRef.current = setInterval(() => {
      if (!isRecordingScrollRef.current || recPausedRef.current) return;
      const elapsed = recAccumulatedSecRef.current + (performance.now() - recStartPerfRef.current) / 1000;
      setRecordingElapsedSec(elapsed);
      const { maxScroll: currMax } = getContainerScrollInfo();
      setRecordingNoOverflowHint(currMax <= 4);
    }, 250);
  }, [stopScrollPlayback, stopRecordingTimers, updateScrollMetrics, getContainerScrollInfo]);

  const startScrollRecording = useCallback(() => {
    setShowControls(false);
    beginActualScrollRecording();
  }, [beginActualScrollRecording]);

  const togglePauseScrollRecording = useCallback(() => {
    if (!isRecordingScrollRef.current) return;
    if (!recPausedRef.current) {
      const elapsed = recAccumulatedSecRef.current + (performance.now() - recStartPerfRef.current) / 1000;
      const { ratio } = getContainerScrollInfo();
      appendScrollKeyframe(recKeyframesRef.current, elapsed, ratio, true);
      setRecordingCues(extractScrollMovementCues(recKeyframesRef.current));
      recAccumulatedSecRef.current = elapsed;
      recPausedRef.current = true;
      setIsRecordingPaused(true);
      setRecordingElapsedSec(elapsed);
    } else {
      recStartPerfRef.current = performance.now();
      recPausedRef.current = false;
      setIsRecordingPaused(false);
    }
  }, [getContainerScrollInfo]);

  const scrollToTopDuringRecording = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUndoLastPhraseMark = useCallback(() => {
    if (!isRecordingScrollRef.current || recPhraseMarksRef.current.length === 0) return;
    recPhraseMarksRef.current = recPhraseMarksRef.current.slice(0, -1);
    setRecordingPhraseMarks([...recPhraseMarksRef.current]);
    showSyncToast('Última marcação de frase desfeita.');
  }, [showSyncToast]);

  const handleRecordPhraseTap = useCallback(
    (targetLineIndex: number) => {
      if (!isRecordingScrollRef.current || recPausedRef.current) return;
      const container = scrollContainerRef.current;
      if (!container) return;

      const tSec = Math.round(getCurrentRecordingSec() * 100) / 100;
      const lastMark = recPhraseMarksRef.current[recPhraseMarksRef.current.length - 1];
      if (lastMark && lastMark.lineIndex === targetLineIndex && tSec - lastMark.time < 0.25) {
        return;
      }

      const { maxScroll, ratio } = getContainerScrollInfo();
      appendScrollKeyframe(recKeyframesRef.current, tSec, ratio, true);

      const anchorIndex =
        !isLyricsOnlyMode &&
        targetLineIndex > 0 &&
        displayLines[targetLineIndex - 1] &&
        isChordLine(displayLines[targetLineIndex - 1])
          ? targetLineIndex - 1
          : targetLineIndex;

      const anchorEl = lineRefs.current.get(anchorIndex) || lineRefs.current.get(targetLineIndex);
      let desiredTop = container.scrollTop;
      if (anchorEl && maxScroll > 0) {
        const containerRect = container.getBoundingClientRect();
        const anchorRect = anchorEl.getBoundingClientRect();
        desiredTop = Math.max(
          0,
          Math.min(maxScroll, container.scrollTop + (anchorRect.top - containerRect.top) - 20)
        );
      }

      const direction: 'down' | 'up' = desiredTop < container.scrollTop - 16 ? 'up' : 'down';
      const nextMark: ScrollSyncPhraseMark = {
        lineIndex: targetLineIndex,
        time: tSec,
        direction
      };
      recPhraseMarksRef.current = [...recPhraseMarksRef.current, nextMark];
      setRecordingPhraseMarks(recPhraseMarksRef.current);

      if (Math.abs(desiredTop - container.scrollTop) >= 16) {
        container.scrollTo({ top: desiredTop, behavior: 'smooth' });
        showSyncToast(`Frase #${recPhraseMarksRef.current.length} marcada — rolando cifra!`);
      } else {
        showSyncToast(`Frase #${recPhraseMarksRef.current.length} marcada em ${formatScrollSyncTime(tSec)}!`);
      }
    },
    [displayLines, getContainerScrollInfo, getCurrentRecordingSec, isLyricsOnlyMode, showSyncToast]
  );

  const saveScrollRecording = useCallback(async () => {
    if (!isRecordingScrollRef.current || isSavingScrollSync) return;
    setIsSavingScrollSync(true);

    try {
      const totalSec = Math.max(0.5, getCurrentRecordingSec());
      const { maxScroll, ratio } = getContainerScrollInfo();
      const keyframes = finalizeScrollKeyframes(recKeyframesRef.current, totalSec, ratio);
      const phraseMarks = [...recPhraseMarksRef.current];

      const payload: ScrollSyncData = {
        duration: Math.round(totalSec * 100) / 100,
        refMaxScroll: Math.round(maxScroll),
        fontSize,
        updatedAt: Date.now(),
        keyframes,
        ...(phraseMarks.length > 0 ? { phraseMarks } : {})
      };

      writeLocalScrollSync(song.id, payload);
      setLocalSavedScrollSync(payload);

      if (onSaveScrollSync) {
        await onSaveScrollSync(song.id, payload);
      }

      cancelScrollRecording();
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0 });
      }
      playOffsetSecRef.current = 0;
      showSyncToast(
        canSaveToCloud
          ? 'Leitura gravada e sincronizada na nuvem!'
          : 'Leitura gravada e sincronizada neste aparelho!'
      );
    } catch (err) {
      console.error('Erro ao salvar rolagem sincronizada:', err);
      showSyncToast('Não foi possível salvar na nuvem agora, mas ficou salvo neste aparelho.');
      cancelScrollRecording();
    } finally {
      setIsSavingScrollSync(false);
    }
  }, [
    isSavingScrollSync,
    getCurrentRecordingSec,
    getContainerScrollInfo,
    fontSize,
    song.id,
    onSaveScrollSync,
    cancelScrollRecording,
    canSaveToCloud,
    showSyncToast
  ]);

  const pauseScrollPlayback = useCallback(() => {
    if (!isPlayingScrollRef.current) return;
    const elapsed =
      playOffsetSecRef.current + (performance.now() - playStartPerfRef.current) / 1000;
    playOffsetSecRef.current = elapsed;
    isPlayingScrollRef.current = false;
    setIsPlayingScroll(false);
    lastCueAlertKeyRef.current = '';
    setPlaybackCueAlert(null);
    if (playRafRef.current !== null) {
      cancelAnimationFrame(playRafRef.current);
      playRafRef.current = null;
    }
  }, []);

  const findNearestLineIndexForRatio = useCallback((targetRatio: number): number | null => {
    const container = scrollContainerRef.current;
    if (!container) return null;
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    if (maxScroll <= 0) return null;
    const targetScrollTop = targetRatio * maxScroll + 28;
    const containerRect = container.getBoundingClientRect();
    let bestIdx: number | null = null;
    let bestDist = Infinity;
    lineRefs.current.forEach((el, idx) => {
      const lineTop = container.scrollTop + (el.getBoundingClientRect().top - containerRect.top);
      const dist = Math.abs(lineTop - targetScrollTop);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, []);

  const runPlaybackLoop = useCallback(
    (syncData: ScrollSyncData, cues: ScrollMovementCue[]) => {
      if (playRafRef.current !== null) {
        cancelAnimationFrame(playRafRef.current);
      }

      const phraseMarks = syncData.phraseMarks ?? [];

      const tick = (now: number) => {
        if (!isPlayingScrollRef.current) return;
        let elapsed =
          playOffsetSecRef.current + (now - playStartPerfRef.current) / 1000;

        // Repetição contínua (loop) quando a leitura gravada chega ao final
        if (syncData.duration > 0 && elapsed >= syncData.duration) {
          elapsed = elapsed % syncData.duration;
          playOffsetSecRef.current = elapsed;
          playStartPerfRef.current = now;
          lastCueAlertKeyRef.current = '';
        }

        const ratio = interpolateScrollRatio(syncData.keyframes, elapsed);
        applyScrollRatio(ratio);

        // Destacar frase marcada pela cor (2.5s antes como aviso e durante a rolagem)
        let matchedAlert: {
          cueId: number;
          lineIndex: number | null;
          phase: 'warning' | 'moving';
          direction: 'down' | 'up';
          secondsLeft: number;
        } | null = null;

        if (phraseMarks.length > 0) {
          for (let i = 0; i < phraseMarks.length; i++) {
            const mark = phraseMarks[i];
            if (elapsed >= mark.time && elapsed <= mark.time + 1.8) {
              matchedAlert = {
                cueId: i + 1,
                lineIndex: mark.lineIndex,
                phase: 'moving',
                direction: mark.direction ?? 'down',
                secondsLeft: 0
              };
              break;
            }
            if (elapsed >= mark.time - 2.5 && elapsed < mark.time) {
              matchedAlert = {
                cueId: i + 1,
                lineIndex: mark.lineIndex,
                phase: 'warning',
                direction: mark.direction ?? 'down',
                secondsLeft: Math.max(1, Math.ceil(mark.time - elapsed))
              };
              break;
            }
          }
        }

        if (!matchedAlert) {
          for (let i = 0; i < cues.length; i++) {
            const cue = cues[i];
            if (elapsed >= cue.startTime && elapsed <= cue.endTime) {
              matchedAlert = {
                cueId: cue.id,
                lineIndex: findNearestLineIndexForRatio(cue.fromRatio),
                phase: 'moving',
                direction: cue.direction,
                secondsLeft: 0
              };
              break;
            }
            if (elapsed >= cue.startTime - 2.5 && elapsed < cue.startTime) {
              matchedAlert = {
                cueId: cue.id,
                lineIndex: findNearestLineIndexForRatio(cue.fromRatio),
                phase: 'warning',
                direction: cue.direction,
                secondsLeft: Math.max(1, Math.ceil(cue.startTime - elapsed))
              };
              break;
            }
          }
        }

        const alertKey = matchedAlert
          ? `${matchedAlert.cueId}:${matchedAlert.lineIndex ?? 'n'}:${matchedAlert.phase}:${matchedAlert.secondsLeft}`
          : '';
        if (alertKey !== lastCueAlertKeyRef.current) {
          lastCueAlertKeyRef.current = alertKey;
          setPlaybackCueAlert(matchedAlert);
        }

        playRafRef.current = requestAnimationFrame(tick);
      };

      playRafRef.current = requestAnimationFrame(tick);
    },
    [applyScrollRatio, findNearestLineIndexForRatio]
  );

  const startOrResumePlayback = useCallback(
    (fromBeginning = false) => {
      if (!activeScrollSync || activeScrollSync.keyframes.length === 0) return;
      if (isRecordingScrollRef.current) return;

      setConfirmClearSync(false);
      setShowControls(false);
      updateScrollMetrics();

      let startOffset = fromBeginning ? 0 : playOffsetSecRef.current;
      if (startOffset >= activeScrollSync.duration - 0.15) {
        startOffset = 0;
      }

      playOffsetSecRef.current = startOffset;
      applyScrollRatio(interpolateScrollRatio(activeScrollSync.keyframes, startOffset));

      playStartPerfRef.current = performance.now();
      isPlayingScrollRef.current = true;
      setIsPlayingScroll(true);
      runPlaybackLoop(activeScrollSync, savedMovementCues);
    },
    [activeScrollSync, applyScrollRatio, runPlaybackLoop, savedMovementCues, updateScrollMetrics]
  );

  const handleTogglePlayback = useCallback(() => {
    if (isPlayingScrollRef.current) {
      pauseScrollPlayback();
    } else {
      startOrResumePlayback(false);
    }
  }, [pauseScrollPlayback, startOrResumePlayback]);

  const handleClearSavedScrollSync = useCallback(async () => {
    stopScrollPlayback(true);
    writeLocalScrollSync(song.id, null);
    setLocalSavedScrollSync(null);
    if (onSaveScrollSync && canSaveToCloud) {
      try {
        await onSaveScrollSync(song.id, null);
      } catch (err) {
        console.error('Erro ao remover rolagem sincronizada:', err);
      }
    }
    setConfirmClearSync(false);
    showSyncToast('Sincronização de rolagem removida.');
  }, [stopScrollPlayback, song.id, onSaveScrollSync, canSaveToCloud, showSyncToast]);

  const syncRecordingCuesLive = useCallback(() => {
    const cues = extractScrollMovementCues(recKeyframesRef.current);
    setRecordingCues(cues);
    if (cues.length > lastRecordedCueCountRef.current) {
      const latest = cues[cues.length - 1];
      lastRecordedCueCountRef.current = cues.length;
      showSyncToast(
        latest.direction === 'up'
          ? `Marcação #${latest.id} registrada (Subir ↑)`
          : `Marcação #${latest.id} registrada (Rolar ↓)`
      );
    }
  }, [showSyncToast]);

  const handleScrollContainerScroll = useCallback(() => {
    if (isRecordingScrollRef.current && !recPausedRef.current) {
      const { ratio } = getContainerScrollInfo();
      const tSec = getCurrentRecordingSec();
      const added = appendScrollKeyframe(recKeyframesRef.current, tSec, ratio);
      if (added) {
        setRecordingMovesCount((prev) => prev + 1);
      }

      if (recSettleTimeoutRef.current) {
        clearTimeout(recSettleTimeoutRef.current);
      }
      recSettleTimeoutRef.current = setTimeout(() => {
        if (!isRecordingScrollRef.current || recPausedRef.current) return;
        const settled = getContainerScrollInfo();
        const settledT = getCurrentRecordingSec();
        appendScrollKeyframe(recKeyframesRef.current, settledT, settled.ratio, true);
        syncRecordingCuesLive();
      }, 140);
      return;
    }

    if (isPlayingScrollRef.current && !isProgrammaticScrollRef.current) {
      pauseScrollPlayback();
      showSyncToast('Rolagem pausada ao tocar na tela. Aperte Play para continuar.');
    }
  }, [getContainerScrollInfo, getCurrentRecordingSec, pauseScrollPlayback, showSyncToast, syncRecordingCuesLive]);

  const handleManualInteractionDuringPlayback = useCallback(() => {
    if (isPlayingScrollRef.current) {
      pauseScrollPlayback();
      showSyncToast('Rolagem pausada ao tocar na tela. Aperte Play para continuar.');
    }
  }, [pauseScrollPlayback, showSyncToast]);

  const handleEdgeNavPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    edgeTapStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleEdgeNavClick = (e: React.MouseEvent<HTMLDivElement>, action?: () => void) => {
    e.stopPropagation();
    if (!action || isRecordingScrollRef.current) return;

    const start = edgeTapStartRef.current;
    edgeTapStartRef.current = null;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) {
      return;
    }

    const selectedText = window.getSelection()?.toString().trim();
    if (selectedText) return;

    action();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: '100%' }}
      animate={{ opacity: 0.99, y: 0 }}
      exit={{ opacity: 0, y: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed inset-0 z-50 flex flex-col bg-white text-gray-900 selection:bg-orange-500/30"
    >

      {/* Floating Exit for Full Screen mode */}
      {isAppFullScreen && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
          <button
            onClick={toggleFullscreen}
            className="w-10 h-10 flex items-center justify-center bg-white/95 backdrop-blur-md border border-orange-200 text-orange-600 hover:bg-orange-50 rounded-full shadow-lg transition-all cursor-pointer"
            title="Sair do Modo Tela Cheia"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Header Fixo */}
      {!isAppFullScreen && (
        <div className="bg-white border-b border-orange-100 px-2.5 sm:px-4 py-1 flex items-center justify-between gap-2 shadow-2xs z-20">
          {/* Informações da Música */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            <button 
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center text-gray-500 hover:text-orange-600 hover:bg-orange-50 border border-gray-200/60 hover:border-orange-200 rounded-lg shrink-0 transition-all cursor-pointer"
              title="Voltar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0 flex items-center gap-1.5">
              <h1 className="text-xs sm:text-sm font-black leading-tight truncate text-gray-950 tracking-tight">{song.title}</h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[8.5px] font-black uppercase tracking-wider bg-orange-50 text-orange-700 border border-orange-100 shrink-0">
                {getCategoryIcon(song.category, "w-2.5 h-2.5 text-orange-600")}
                {song.category}
              </span>
            </div>
          </div>

          {/* Opções e Controles do Cabeçalho: Rolagem, Excluir, Sincronizar, Só Letra, Tom e Tela Cheia */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Botão Play Rolagem + Excluir na aba superior (quando existe leitura sincronizada salva) */}
            {activeScrollSync && !isRecordingScroll && (
              <>
                <button
                  type="button"
                  onClick={handleTogglePlayback}
                  className={`h-7 px-2 sm:px-2.5 flex items-center gap-1 rounded-lg shadow-2xs transition-all cursor-pointer font-bold text-[11px] sm:text-xs active:scale-95 whitespace-nowrap shrink-0 border ${
                    isPlayingScroll
                      ? 'bg-amber-500 hover:bg-amber-400 text-white border-amber-500'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600'
                  }`}
                  title={isPlayingScroll ? 'Pausar rolagem sincronizada' : 'Reproduzir rolagem gravada'}
                >
                  {isPlayingScroll ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlayingScroll ? 'Pausar' : 'Play'}</span>
                </button>

                {confirmClearSync ? (
                  <div className="h-7 flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 shrink-0">
                    <span className="text-[10px] font-bold text-rose-700 hidden sm:inline">Excluir?</span>
                    <button
                      type="button"
                      onClick={handleClearSavedScrollSync}
                      className="px-1.5 py-0.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-[10px] font-black cursor-pointer"
                      title="Confirmar exclusão da rolagem"
                    >
                      Sim
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearSync(false)}
                      className="px-1.5 py-0.5 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded text-[10px] font-bold cursor-pointer"
                      title="Cancelar exclusão"
                    >
                      Não
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearSync(true)}
                    className="h-7 w-7 sm:w-auto sm:px-2 flex items-center justify-center gap-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg shadow-2xs transition-all cursor-pointer font-bold text-[11px] sm:text-xs active:scale-95 shrink-0"
                    title="Excluir sincronização de rolagem"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">Excluir</span>
                  </button>
                )}
              </>
            )}

            {/* Botão Salvar rápido enquanto grava rolagem */}
            {isRecordingScroll && (
              <button
                type="button"
                onClick={saveScrollRecording}
                disabled={isSavingScrollSync}
                className="h-7 px-2 sm:px-2.5 flex items-center gap-1 rounded-lg shadow-2xs transition-all cursor-pointer font-bold text-[11px] sm:text-xs active:scale-95 whitespace-nowrap shrink-0 border bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600"
                title="Salvar gravação da rolagem"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingScrollSync ? 'Salvando...' : 'Salvar'}</span>
              </button>
            )}

            {/* Botão Ocultar Cifra / Somente Letra (no modo Playlist) */}
            {isPlaylistMode && onToggleHideChords && (
              <button
                type="button"
                onClick={onToggleHideChords}
                className={`h-7 px-2 sm:px-2.5 flex items-center gap-1 rounded-lg shadow-2xs transition-all cursor-pointer font-bold text-[11px] sm:text-xs active:scale-95 whitespace-nowrap shrink-0 border ${
                  hideChords
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-white hover:bg-orange-50 text-orange-700 border-orange-200'
                }`}
                title={hideChords ? 'Mostrar Cifras' : 'Ocultar Cifra (Somente Letra para Cantar)'}
              >
                {hideChords ? <Music className="w-3.5 h-3.5" /> : <Mic2 className="w-3.5 h-3.5" />}
                <span className="hidden xs:inline sm:inline">{hideChords ? 'Ver Cifra' : 'Só Letra'}</span>
              </button>
            )}

            {/* Botão Engrenagem (expande Sincronizar, Cor e Tom) */}
            <button
              type="button"
              onClick={() => setShowToolsMenu((prev) => !prev)}
              aria-expanded={showToolsMenu}
              aria-label="Abrir opções da cifra"
              title="Opções da cifra (Sincronizar, Cor e Tom)"
              className={`relative h-7 w-7 sm:w-auto sm:px-2 flex items-center justify-center gap-1 rounded-lg shadow-2xs transition-all cursor-pointer font-bold text-[11px] sm:text-xs active:scale-95 shrink-0 border ${
                showToolsMenu
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200'
              }`}
            >
              <Settings className={`w-3.5 h-3.5 transition-transform duration-200 ${showToolsMenu ? 'rotate-45' : ''}`} />
              {!showToolsMenu && transpose !== 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-orange-500 ring-1 ring-white" />
              )}
            </button>

            {/* Botão de Tela Cheia */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="h-7 px-2 sm:px-2.5 flex items-center gap-1 bg-orange-600 hover:bg-orange-500 text-white rounded-lg shadow-2xs transition-all cursor-pointer font-bold text-xs active:scale-95 shrink-0"
              title="Tela Cheia"
            >
              {isAppFullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">Tela Cheia</span>
            </button>
          </div>
        </div>
      )}

      {/* Menu Expansível da Engrenagem: Sincronizar, Cor e Tom */}
      <AnimatePresence>
        {showToolsMenu && !isAppFullScreen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="bg-orange-50/95 border-b border-orange-200 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-end gap-2 z-20 shadow-xs"
          >
            {/* Botão Sincronizar */}
            <button
              type="button"
              onClick={() => {
                setShowToolsMenu(false);
                if (isRecordingScroll) {
                  saveScrollRecording();
                } else {
                  startScrollRecording();
                }
              }}
              disabled={isSavingScrollSync}
              className={`h-8 px-3 flex items-center gap-1.5 rounded-lg shadow-2xs transition-all cursor-pointer font-bold text-xs active:scale-95 whitespace-nowrap shrink-0 border ${
                isRecordingScroll
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600'
                  : 'bg-white hover:bg-orange-100 text-orange-700 border-orange-200'
              }`}
              title={isRecordingScroll ? 'Salvar gravação da rolagem' : 'Sincronizar rolagem cantando e tocando na tela'}
            >
              {isRecordingScroll ? (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingScrollSync ? 'Salvando...' : 'Salvar'}</span>
                </>
              ) : (
                <>
                  <Activity className="w-3.5 h-3.5" />
                  <span>Sincronizar</span>
                </>
              )}
            </button>

            {/* Botão Cor da Letra (Preto Negrito / Azul Negrito) */}
            {!isRecordingScroll && (
              <button
                type="button"
                onClick={() => {
                  setShowToolsMenu(false);
                  handleToggleHighlightMode();
                }}
                className={`h-8 px-3 flex items-center gap-1.5 rounded-lg shadow-2xs transition-all cursor-pointer font-bold text-xs active:scale-95 whitespace-nowrap shrink-0 border ${
                  isHighlightMode
                    ? 'bg-blue-700 hover:bg-blue-600 text-white border-blue-700'
                    : 'bg-white hover:bg-blue-50 text-gray-700 border-orange-200'
                }`}
                title="Pintar a letra em Preto Negrito ou Azul Negrito"
              >
                <Type className="w-3.5 h-3.5" />
                <span>Cor</span>
                {!isHighlightMode && (
                  <span
                    className={`w-2.5 h-2.5 rounded-full border shrink-0 ${HIGHLIGHT_COLOR_MAP[selectedHighlightColor].swatchClass}`}
                  />
                )}
              </button>
            )}

            {/* Controle de Tom */}
            {!isLyricsOnlyMode && (
              <div className="flex items-center bg-white border border-orange-200 rounded-lg p-0.5 shadow-2xs shrink-0 h-8">
                <button 
                  type="button"
                  onClick={() => handleTranspose(-1)}
                  className="w-7 h-6.5 flex items-center justify-center hover:bg-orange-50 hover:text-orange-600 rounded-md text-gray-700 transition-all cursor-pointer active:scale-95"
                  title="Diminuir Tom (-1 semitom)"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                
                <div className="px-2 text-center select-none flex items-center gap-1 min-w-[3.2rem] justify-center">
                  <span className="text-[9.5px] text-orange-600 font-black uppercase tracking-wider leading-none">Tom:</span>
                  <span className="text-xs font-black text-gray-900 leading-none">
                    {transpose > 0 ? `+${transpose}` : transpose === 0 ? 'Orig.' : transpose}
                  </span>
                </div>

                <button 
                  type="button"
                  onClick={() => handleTranspose(1)}
                  className="w-7 h-6.5 flex items-center justify-center hover:bg-orange-50 hover:text-orange-600 rounded-md text-gray-700 transition-all cursor-pointer active:scale-95"
                  title="Aumentar Tom (+1 semitom)"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>

                {transpose !== 0 && (
                  <button
                    type="button"
                    onClick={() => handleTranspose(-transpose)}
                    className="w-6.5 h-6.5 ml-0.5 flex items-center justify-center bg-orange-100 hover:bg-orange-200 text-orange-700 rounded-md transition-all cursor-pointer"
                    title="Voltar ao Tom Original"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Barra de Cor da Letra (Preto Negrito / Azul Negrito) */}
      <AnimatePresence>
        {isHighlightMode && !isAppFullScreen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="bg-slate-50/95 border-b border-slate-200 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 z-20 shadow-xs"
          >
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <div className="flex items-center gap-1.5 text-slate-900">
                <Type className="w-4 h-4 text-blue-700 shrink-0" />
                <span className="text-xs font-black uppercase tracking-wide whitespace-nowrap">
                  Cor da Letra
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {HIGHLIGHT_COLORS.map((colorOpt) => {
                  const isActive = !isHighlightEraser && selectedHighlightColor === colorOpt.key;
                  return (
                    <button
                      key={colorOpt.key}
                      type="button"
                      onClick={() => {
                        setIsHighlightEraser(false);
                        setSelectedHighlightColor(colorOpt.key);
                      }}
                      title={`Pintar letra em ${colorOpt.label}`}
                      aria-label={`Selecionar ${colorOpt.label}`}
                      className={`h-7 px-2.5 flex items-center gap-1.5 rounded-lg border-2 bg-white text-xs transition-all cursor-pointer active:scale-95 ${
                        colorOpt.sampleTextClass
                      } ${
                        isActive
                          ? colorOpt.key === 'blue'
                            ? 'border-blue-700 ring-2 ring-blue-200 shadow-xs'
                            : 'border-black ring-2 ring-gray-300 shadow-xs'
                          : 'border-gray-200 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <span className="text-sm leading-none font-black">A</span>
                      <span>{colorOpt.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setIsHighlightEraser((prev) => !prev)}
                className={`h-7 px-2.5 flex items-center gap-1 rounded-lg border text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                  isHighlightEraser
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white hover:bg-gray-100 text-gray-700 border-gray-300'
                }`}
                title="Voltar a letra para o estilo normal ao tocar"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Normal</span>
              </button>

              <span className="hidden lg:inline text-[11px] font-medium text-slate-600">
                {isHighlightEraser
                  ? 'Toque na frase ou título da seção para voltar ao estilo normal.'
                  : 'Toque no refrão ou em qualquer frase para mudar a cor da letra.'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              {chorusLineIndices.length > 0 && (
                <button
                  type="button"
                  onClick={handleHighlightAllChorus}
                  className="h-7 px-2.5 flex items-center gap-1 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95"
                  title="Aplicar esta cor de letra em todo o refrão"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Refrão</span>
                </button>
              )}

              {hasAnyHighlights && (
                <button
                  type="button"
                  onClick={handleClearAllHighlights}
                  className="h-7 px-2.5 flex items-center gap-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95"
                  title="Remover todos os destaques de cor desta cifra"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleFinishHighlightMode}
                disabled={isSavingHighlights}
                className="h-7 px-3 flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-black shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-60"
                title="Concluir e salvar destaques"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSavingHighlights ? 'Salvando...' : 'Concluir'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Barra de Gravação da Rolagem (Modo Sincronizar por Toque) */}
      <AnimatePresence>
        {isRecordingScroll && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-gradient-to-r from-rose-50 via-orange-50 to-amber-50 border-b border-orange-200 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 z-20 shadow-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  isRecordingPaused ? 'bg-amber-500' : 'bg-rose-600 animate-pulse'
                }`}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-rose-800 uppercase tracking-wide">
                    {isRecordingPaused ? 'Gravação Pausada' : 'Gravando Leitura'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-orange-200 text-[11px] font-black text-gray-800 tabular-nums">
                    <Clock className="w-3 h-3 text-orange-600" />
                    {formatScrollSyncTime(recordingElapsedSec)}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-gray-600 truncate">
                {recordingNoOverflowHint
                    ? 'Aumente a fonte (A+) se a cifra couber inteira na tela sem rolar.'
                    : recordingPhraseMarks.length === 0 && recordingCues.length === 0 && recordingMovesCount === 0
                    ? 'Cante e toque na frase que deseja marcar para subir a rolagem (ou role com o dedo).'
                    : `${recordingPhraseMarks.length || recordingCues.length} ${(recordingPhraseMarks.length || recordingCues.length) === 1 ? 'frase marcada' : 'frases marcadas'} em destaque — continue cantando!`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              {recordingPhraseMarks.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndoLastPhraseMark}
                  className="h-7 px-2.5 flex items-center gap-1 bg-white hover:bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95"
                  title="Desfazer última frase marcada"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Desfazer</span>
                </button>
              )}

              <button
                type="button"
                onClick={scrollToTopDuringRecording}
                className="h-7 px-2.5 flex items-center gap-1 bg-white hover:bg-orange-100 text-orange-700 border border-orange-200 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95"
                title="Voltar suavemente para o topo (2ª leitura)"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>Topo (2ª Leitura)</span>
              </button>

              <button
                type="button"
                onClick={togglePauseScrollRecording}
                className="h-7 px-2.5 flex items-center gap-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95"
                title={isRecordingPaused ? 'Retomar gravação' : 'Pausar gravação'}
              >
                {isRecordingPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{isRecordingPaused ? 'Retomar' : 'Pausar'}</span>
              </button>

              <button
                type="button"
                onClick={cancelScrollRecording}
                className="h-7 px-2.5 flex items-center gap-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95"
                title="Cancelar gravação"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>

              <button
                type="button"
                onClick={saveScrollRecording}
                disabled={isSavingScrollSync}
                className="h-7 px-3 flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-black shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-60"
                title="Salvar leitura e sincronização"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingScrollSync ? 'Salvando...' : 'Salvar'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Aviso visual discreto de movimentação durante a reprodução */}
      <AnimatePresence>
        {isPlayingScroll && playbackCueAlert && (
          <motion.div
            key={`${playbackCueAlert.cueId}-${playbackCueAlert.phase}`}
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            className={`fixed top-10 right-3 z-40 pointer-events-none px-2.5 py-1 rounded-full shadow-lg border flex items-center gap-1.5 text-[11px] font-black whitespace-nowrap ${
              playbackCueAlert.phase === 'warning'
                ? 'bg-amber-500 text-white border-amber-200 animate-pulse'
                : 'bg-emerald-600 text-white border-emerald-200'
            }`}
          >
            <BellRing className="w-3 h-3 shrink-0" />
            {playbackCueAlert.direction === 'up' ? (
              <ArrowUp className="w-3 h-3 shrink-0" />
            ) : (
              <ArrowDown className="w-3 h-3 shrink-0" />
            )}
            <span>
              {playbackCueAlert.phase === 'warning'
                ? playbackCueAlert.direction === 'up'
                  ? `Vai subir (${playbackCueAlert.secondsLeft}s)`
                  : `Vai rolar (${playbackCueAlert.secondsLeft}s)`
                : playbackCueAlert.direction === 'up'
                ? 'Subindo'
                : 'Rolando'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Aviso rápido de confirmação (Toast) */}
      <AnimatePresence>
        {scrollSyncToast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed top-26 left-1/2 -translate-x-1/2 z-50 bg-gray-900/95 text-white px-3.5 py-2 rounded-xl shadow-xl border border-orange-400/40 flex items-center gap-2 text-xs font-bold max-w-[90vw] pointer-events-none"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{scrollSyncToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Área de Conteúdo + Zonas Laterais de Troca de Cifra */}
      <div className="relative flex-1 flex flex-col min-h-0">
        {onPrev && !isRecordingScroll && (
          <div
            role="button"
            tabIndex={0}
            aria-label="Cifra anterior"
            title="Toque na lateral esquerda para cifra anterior"
            onPointerDown={handleEdgeNavPointerDown}
            onClick={(e) => handleEdgeNavClick(e, onPrev)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPrev();
              }
            }}
            className="absolute inset-y-0 left-0 w-12 sm:w-16 z-10 touch-pan-y cursor-pointer select-none flex items-center justify-start pl-1 hover:bg-orange-500/5 active:bg-orange-500/15 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-orange-500/25 pointer-events-none" />
          </div>
        )}

        {onNext && !isRecordingScroll && (
          <div
            role="button"
            tabIndex={0}
            aria-label="Próxima cifra"
            title="Toque na lateral direita para próxima cifra"
            onPointerDown={handleEdgeNavPointerDown}
            onClick={(e) => handleEdgeNavClick(e, onNext)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onNext();
              }
            }}
            className="absolute inset-y-0 right-0 w-12 sm:w-16 z-10 touch-pan-y cursor-pointer select-none flex items-center justify-end pr-1 hover:bg-orange-500/5 active:bg-orange-500/15 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-orange-500/25 pointer-events-none" />
          </div>
        )}

        <div 
          ref={scrollContainerRef}
          id="song-content-area"
          onScroll={handleScrollContainerScroll}
          onTouchStart={handleManualInteractionDuringPlayback}
          onWheel={handleManualInteractionDuringPlayback}
          className="flex-1 overflow-auto bg-gray-50/30 transition-all duration-500 relative"
        >
          <div className="mx-auto max-w-5xl px-6 sm:px-10 py-6 md:py-8 columns-1 transition-all duration-300 pb-44 relative">
          <div className={isLyricsOnlyMode ? 'pb-2' : 'overflow-x-auto pb-2'}>
            <div
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: isLyricsOnlyMode ? 1.48 : 1.15,
                letterSpacing: '0px',
                textAlign: 'left',
                tabSize: 4,
                MozTabSize: 4,
                fontFamily: isLyricsOnlyMode
                  ? 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                  : 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                fontVariantLigatures: isLyricsOnlyMode ? 'normal' : 'none'
              }}
              className={`transition-all text-gray-950 ${
                isLyricsOnlyMode
                  ? 'w-full max-w-2xl mx-auto whitespace-normal break-words font-sans font-semibold'
                  : `w-max min-w-full whitespace-pre font-mono font-bold ${
                      isHtml ? 'rich-text-song [&_.text-chord-orange]:!text-chord-orange [&_.text-chord-orange]:!font-bold' : ''
                    }`
              }`}
            >
              {(() => {
                const activeMarks = isRecordingScroll
                  ? recordingPhraseMarks
                  : (activeScrollSync?.phraseMarks ?? []);
                const markInfoByLine = new Map<number, { order: number; time: number }>();
                activeMarks.forEach((mark, idx) => {
                  markInfoByLine.set(mark.lineIndex, { order: idx + 1, time: mark.time });
                });

                const canTapPhrase = isRecordingScroll && !isRecordingPaused;
                const canTapLine = canTapPhrase || isHighlightMode;

                const getLineHighlightClass = (lineIdx: number, isChordRow: boolean) => {
                  const isAlertLine = isPlayingScroll && playbackCueAlert?.lineIndex === lineIdx;
                  if (isAlertLine && playbackCueAlert?.phase === 'warning') {
                    return 'bg-amber-300/90 border-l-4 border-amber-600 rounded-md px-2 shadow-sm animate-pulse';
                  }
                  if (isAlertLine && playbackCueAlert?.phase === 'moving') {
                    return 'bg-emerald-200/90 border-l-4 border-emerald-600 rounded-md px-2 shadow-sm';
                  }
                  if (isRecordingScroll && markInfoByLine.has(lineIdx)) {
                    return 'bg-amber-100/85 border-l-4 border-orange-500 rounded-md px-2';
                  }
                  const customColorKey = lineHighlights[String(lineIdx)];
                  if (!isChordRow && customColorKey && HIGHLIGHT_COLOR_MAP[customColorKey]) {
                    return HIGHLIGHT_COLOR_MAP[customColorKey].lineClass;
                  }
                  if (markInfoByLine.has(lineIdx)) {
                    return 'bg-amber-100/85 border-l-4 border-orange-500 rounded-md px-2';
                  }
                  return '';
                };

                const attachLineRef = (lineIdx: number) => (el: HTMLDivElement | null) => {
                  if (el) lineRefs.current.set(lineIdx, el);
                  else lineRefs.current.delete(lineIdx);
                };

                const handleLinePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
                  if (!canTapLine) return;
                  lineTapStartRef.current = { x: e.clientX, y: e.clientY };
                };

                const handleLineTap = (
                  e: React.MouseEvent<HTMLDivElement>,
                  resolvedIdx: number,
                  rawIdx: number,
                  isChords: boolean,
                  prevIsChord: boolean,
                  nextIsLyric: boolean,
                  isSectionHeader: boolean
                ) => {
                  if (!canTapLine) return;
                  const start = lineTapStartRef.current;
                  lineTapStartRef.current = null;
                  if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) {
                    return;
                  }
                  if (isHighlightMode) {
                    handleApplyHighlightTap(rawIdx, isChords, prevIsChord, nextIsLyric, isSectionHeader);
                  } else if (canTapPhrase) {
                    handleRecordPhraseTap(resolvedIdx);
                  }
                };

                return displayLines.map((line, i) => {
                  if (isLyricsOnlyMode && lyricsOnlyHiddenIndices.has(i)) {
                    return null;
                  }

                  const plainLine = line.replace(/<[^>]*>/g, '').trim();
                  const isBlank = plainLine.length === 0;
                  const prevPlain = i > 0 ? displayLines[i - 1].replace(/<[^>]*>/g, '').trim() : '';
                  const nextPlain = i + 1 < displayLines.length ? displayLines[i + 1].replace(/<[^>]*>/g, '').trim() : '';
                  const prevWasBlank = i > 0 && prevPlain.length === 0;

                  const isChords = !isBlank && isChordLine(line);
                  const prevIsChord = i > 0 && prevPlain.length > 0 && isChordLine(displayLines[i - 1]);
                  const nextIsLyric = i + 1 < displayLines.length && nextPlain.length > 0 && !isChordLine(displayLines[i + 1]);
                  const isSectionHeader = !isBlank && !isChords && (/^\[[^\]]+\]$/.test(plainLine) || /^Tom:\s*[A-G]/i.test(plainLine));

                  let lineStyleClass = '';
                  if (isLyricsOnlyMode) {
                    if (isBlank) {
                      lineStyleClass = 'h-4 min-h-0';
                    } else if (isSectionHeader) {
                      lineStyleClass = `${i === 0 ? 'mt-0' : 'mt-4'} mb-1.5 text-orange-700 font-extrabold uppercase tracking-wider text-[0.78em] leading-[1.3]`;
                    } else {
                      lineStyleClass = 'text-gray-950 font-semibold mb-1.5 leading-[1.48]';
                    }
                  } else if (isBlank) {
                    lineStyleClass = prevWasBlank ? 'h-1.5 min-h-0' : 'h-3 min-h-0';
                  } else if (isChords) {
                    const topGap = prevWasBlank || i === 0 ? 'mt-0.5' : 'mt-2.5';
                    const bottomGap = nextIsLyric ? 'mb-0 pb-0 leading-[1.06]' : 'mb-1 leading-[1.15]';
                    lineStyleClass = `text-chord-orange !text-chord-orange font-bold ${topGap} ${bottomGap}`;
                  } else if (isSectionHeader) {
                    lineStyleClass = `${i === 0 ? 'mt-0' : 'mt-3'} mb-1 text-orange-700 font-extrabold leading-[1.18]`;
                  } else {
                    const topGap = prevIsChord ? 'mt-0 pt-0' : 'mt-0.5';
                    lineStyleClass = `text-gray-950 font-bold ${topGap} mb-1 leading-[1.16]`;
                  }

                  if (isBlank) {
                    return (
                      <div
                        key={i}
                        className={lineStyleClass}
                        aria-hidden="true"
                      />
                    );
                  }

                  const tapTargetIndex = isChords && nextIsLyric ? i + 1 : i;
                  const markInfo = markInfoByLine.get(i);
                  const highlightClass = getLineHighlightClass(i, isChords);
                  const interactiveClass = isHighlightMode
                    ? 'cursor-pointer hover:ring-1 hover:ring-blue-400/70 rounded-md transition-colors'
                    : canTapPhrase
                    ? 'cursor-pointer hover:bg-orange-100/70 active:bg-orange-200/75 rounded-md transition-colors'
                    : 'transition-colors duration-300';
                  const tapTitle = isHighlightMode
                    ? isHighlightEraser
                      ? 'Toque para voltar a letra ao normal'
                      : isSectionHeader
                      ? 'Toque para pintar toda esta seção'
                      : 'Toque para pintar a letra com a cor escolhida'
                    : canTapPhrase
                    ? 'Toque nesta frase para marcar e subir a rolagem'
                    : undefined;

                  if (isHtml) {
                    const htmlToRender = isLyricsOnlyMode
                      ? line
                          .replace(/<span[^>]*class(?:Name)?=["'][^"']*(?:text-chord-orange|text-orange-600)[^"']*["'][^>]*>[\s\S]*?<\/span>/gi, '')
                          .replace(/\s{2,}/g, ' ')
                          .trim()
                      : transposeHtml(line || '&nbsp;', transpose);
                    return (
                      <div
                        key={i}
                        ref={attachLineRef(i)}
                        onPointerDown={handleLinePointerDown}
                        onClick={(e) => handleLineTap(e, tapTargetIndex, i, isChords, prevIsChord, nextIsLyric, isSectionHeader)}
                        title={tapTitle}
                        className={`relative flex items-center justify-between gap-3 ${
                          isLyricsOnlyMode ? 'whitespace-normal' : 'whitespace-pre'
                        } ${lineStyleClass} ${interactiveClass} ${highlightClass}`}
                      >
                        <span
                          className={isLyricsOnlyMode ? 'whitespace-normal break-words flex-1 min-w-0' : 'whitespace-pre shrink-0'}
                          dangerouslySetInnerHTML={{ __html: htmlToRender || '&nbsp;' }}
                        />
                        {markInfo && (
                          <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-orange-600 text-white text-[10px] font-black leading-none select-none shadow-xs">
                            #{markInfo.order}
                          </span>
                        )}
                      </div>
                    );
                  }

                  if (isLyricsOnlyMode) {
                    const cleanSingingLine = line.trim().replace(/\s{2,}/g, ' ');
                    return (
                      <div
                        key={i}
                        ref={attachLineRef(i)}
                        onPointerDown={handleLinePointerDown}
                        onClick={(e) => handleLineTap(e, tapTargetIndex, i, isChords, prevIsChord, nextIsLyric, isSectionHeader)}
                        title={tapTitle}
                        className={`relative flex items-center justify-between gap-3 whitespace-normal ${lineStyleClass} ${interactiveClass} ${highlightClass}`}
                      >
                        <div className="whitespace-normal break-words flex-1 min-w-0">
                          {cleanSingingLine}
                        </div>
                        {markInfo && (
                          <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-orange-600 text-white text-[10px] font-black leading-none select-none shadow-xs">
                            #{markInfo.order}
                          </span>
                        )}
                      </div>
                    );
                  }

                  const parts = line.split(/(\s+)/);

                  return (
                    <div
                      key={i}
                      ref={attachLineRef(i)}
                      onPointerDown={handleLinePointerDown}
                      onClick={(e) => handleLineTap(e, tapTargetIndex, i, isChords, prevIsChord, nextIsLyric, isSectionHeader)}
                      title={tapTitle}
                      className={`relative flex items-center justify-between gap-3 whitespace-pre ${lineStyleClass} ${interactiveClass} ${highlightClass}`}
                    >
                      <div className="whitespace-pre shrink-0">
                        {parts.map((part, j) => {
                          const trimmedPart = part.trim();
                          const isChord = isChords && CHORD_REGEX_EXACT.test(trimmedPart);
                          if (isChord && trimmedPart.length > 0) {
                            let chordToDisplay = transpose !== 0 ? transposeChord(trimmedPart, transpose) : trimmedPart;
                            chordToDisplay = formatChordNotation(chordToDisplay);
                            return (
                              <span
                                key={j}
                                className="font-mono font-bold text-chord-orange !text-chord-orange"
                              >
                                {part.replace(trimmedPart, chordToDisplay)}
                              </span>
                            );
                          }
                          return <span key={j}>{part}</span>;
                        })}
                      </div>
                      {markInfo && (
                        <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-orange-600 text-white text-[10px] font-black leading-none select-none shadow-xs">
                          #{markInfo.order}
                        </span>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* Floating Controls Bar (Font Size & Hide) on the Bottom Right */}
      {showControls ? (
          <div 
            onMouseEnter={() => setIsBarHoveredOrTouched(true)}
            onMouseLeave={() => setIsBarHoveredOrTouched(false)}
            onTouchStart={handleBarTouchStart}
            onTouchMove={handleBarTouchStart}
            onTouchEnd={handleBarTouchEnd}
            className="fixed bottom-6 right-6 flex items-center gap-2.5 p-2 rounded-2xl z-30 animate-in fade-in zoom-in-95 duration-200 max-w-[calc(100vw-32px)] transition-all duration-300 bg-white/95 backdrop-blur-md border border-orange-200 shadow-2xl opacity-100"
          >
            {/* Controle de Tamanho da Fonte */}
            <div className="flex items-center bg-orange-50/90 border border-orange-200/80 rounded-xl p-0.5 shadow-2xs shrink-0">
              <button
                type="button"
                onClick={() => setFontSize((prev) => Math.max(14, prev - 1))}
                className="w-7 h-7 flex items-center justify-center hover:bg-white hover:text-orange-600 rounded-lg text-gray-700 font-black text-xs transition-all cursor-pointer"
                title="Diminuir fonte"
              >
                A-
              </button>
              <span className="px-1.5 text-[10px] font-black text-orange-800 tabular-nums select-none">
                {fontSize}
              </span>
              <button
                type="button"
                onClick={() => setFontSize((prev) => Math.min(36, prev + 1))}
                className="w-7 h-7 flex items-center justify-center hover:bg-white hover:text-orange-600 rounded-lg text-gray-700 font-black text-xs transition-all cursor-pointer"
                title="Aumentar fonte"
              >
                A+
              </button>
            </div>

            {/* 1. Copiar Letra */}
            <button 
              onClick={() => {
                const lyricsOnly = song.content.replace(CHORD_REGEX, '');
                navigator.clipboard.writeText(lyricsOnly);
                alert('Letra da música copiada com sucesso!');
              }}
              className="w-8 h-8 flex items-center justify-center rounded-lg transition-all cursor-pointer border text-gray-600 hover:text-orange-600 hover:bg-orange-50 border-gray-200/60 bg-white shadow-2xs"
              title="Copiar Letra (Sem Cifras)"
            >
              <Clipboard className="w-4 h-4" />
            </button>

            {/* 2. Play do YouTube */}
            {song.youtubeUrl && (
              <button 
                onClick={() => setShowPlayer(!showPlayer)}
                className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all cursor-pointer border ${
                  showPlayer 
                    ? 'bg-orange-600 text-white border-orange-600 shadow-xs' 
                    : 'text-gray-600 hover:text-orange-600 hover:bg-orange-50 border-gray-200/60 bg-white shadow-2xs'
                }`}
                title={showPlayer ? "Ocultar Vídeo do YouTube" : "Ver Vídeo do YouTube"}
              >
                <Youtube className="w-4 h-4" />
              </button>
            )}

            {/* 3. Play / Sincronizar Rolagem */}
            {activeScrollSync && !isRecordingScroll && (
              <button
                type="button"
                onClick={handleTogglePlayback}
                className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all cursor-pointer border ${
                  isPlayingScroll
                    ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                    : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200 shadow-2xs'
                }`}
                title={isPlayingScroll ? 'Pausar rolagem sincronizada' : 'Reproduzir rolagem sincronizada'}
              >
                {isPlayingScroll ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
            )}

            {/* Ocultar Cifra / Somente Letra (modo Playlist) */}
            {isPlaylistMode && onToggleHideChords && (
              <button
                type="button"
                onClick={onToggleHideChords}
                className={`h-8 px-2.5 flex items-center justify-center gap-1 rounded-lg transition-all cursor-pointer border font-bold text-xs whitespace-nowrap ${
                  hideChords
                    ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                    : 'text-orange-700 bg-orange-50 hover:bg-orange-100 border-orange-200 shadow-2xs'
                }`}
                title={hideChords ? 'Mostrar Cifras' : 'Ocultar Cifra (Somente Letra para Cantar)'}
              >
                {hideChords ? <Music className="w-3.5 h-3.5" /> : <Mic2 className="w-3.5 h-3.5" />}
                <span>{hideChords ? 'Ver Cifra' : 'Só Letra'}</span>
              </button>
            )}

            {/* 4. Tela Cheia */}
            <button 
              onClick={toggleFullscreen}
              className="w-8 h-8 flex items-center justify-center rounded-lg transition-all cursor-pointer border text-gray-600 hover:text-orange-600 hover:bg-orange-50 border-gray-200/60 bg-white shadow-2xs"
              title="Modo Tela Cheia"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            <div className="w-[1px] h-6 mx-0.5 bg-orange-200"></div>

            {/* Hide Button */}
            <button
              type="button"
              onClick={() => setShowControls(false)}
              className="w-8 h-8 flex items-center justify-center rounded-lg transition-all cursor-pointer text-gray-500 hover:text-orange-600 hover:bg-orange-50"
              title="Ocultar botões"
            >
              <EyeOff className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="fixed bottom-6 right-6 z-30 animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setShowControls(true)}
              className="w-12 h-12 flex items-center justify-center bg-white/95 backdrop-blur-md border border-orange-200 text-orange-600 hover:bg-orange-600 hover:text-white rounded-full shadow-2xl transition-all cursor-pointer hover:scale-105 active:scale-95"
              title="Exibir ferramentas de visualização (Tamanho / Músicas)"
            >
              <Eye className="w-6 h-6" />
            </button>
          </div>
        )
      }

      {/* Floating Draggable Player do YouTube */}
      <AnimatePresence>
        {showPlayer && song.youtubeUrl && (
          <motion.div 
            drag
            dragControls={dragControls}
            dragListener={false}
            dragMomentum={false}
            dragElastic={0.05}
            whileDrag={{ scale: 1.02 }}
            initial={{ opacity: 0, scale: 0.8, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 30 }}
            className="fixed bottom-20 right-4 sm:bottom-24 sm:right-6 w-[280px] sm:w-[360px] md:w-[420px] z-50 group shadow-2xl select-none"
          >
            <div className="bg-zinc-950 rounded-2xl overflow-hidden shadow-2xl border-2 border-orange-500/90 flex flex-col">
              {/* Barra de Arraste (Cabeçalho do Player) */}
              <div
                onPointerDown={(e) => dragControls.start(e)}
                className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-950 border-b border-zinc-800/80 px-3 py-2 flex items-center justify-between cursor-move select-none touch-none active:bg-zinc-800/90 transition-colors"
              >
                <div className="flex items-center gap-2 text-orange-400 font-bold text-xs min-w-0 pr-2">
                  <GripHorizontal className="w-4 h-4 text-orange-500 shrink-0" />
                  <span className="truncate text-[11px] font-black uppercase tracking-wider text-zinc-200">
                    {song.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[9px] font-extrabold text-orange-400/90 bg-orange-950/60 border border-orange-800/50 px-1.5 py-0.5 rounded flex items-center gap-1">
                    <Move className="w-2.5 h-2.5" />
                    <span>Mover</span>
                  </span>
                  <button 
                    type="button"
                    onClick={() => setShowPlayer(false)}
                    className="bg-zinc-800/80 text-zinc-300 hover:text-white p-1 rounded-full hover:bg-rose-600 transition-colors cursor-pointer"
                    title="Fechar Player"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Player Iframe do YouTube (com fallback off-line) */}
              <div className="aspect-video relative w-full bg-black select-auto">
                {!isOnline ? (
                  <div className="w-full h-full flex flex-col items-center justify-center text-zinc-200 text-xs p-5 text-center bg-zinc-900 gap-2">
                    <Youtube className="w-7 h-7 text-orange-400 opacity-80" />
                    <p className="font-bold text-white">Vídeo indisponível no modo off-line</p>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      A cifra continua funcionando normalmente sem internet.
                    </p>
                  </div>
                ) : youtubeVideoId ? (
                  <iframe
                    src={getYoutubeEmbedUrl(song.youtubeUrl) || ''}
                    title="YouTube video player"
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white text-xs p-4 text-center bg-zinc-900">
                    Link do YouTube inválido
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
};

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const dataURItoBlob = (dataURI: string): Blob => {
  const byteString = atob(dataURI.split(',')[1]);
  const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeString });
};

const compressImage = (file: File, maxDimension: number = 640, quality: number = 0.45): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string); // fallback to original dataUrl
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Compress as JPEG
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = (err) => {
        reject(err);
      };
      img.src = event.target?.result as string;
    };
    reader.onerror = (err) => {
      reject(err);
    };
    reader.readAsDataURL(file);
  });
};

export default function App() {
  const isOnline = useOnlineStatus();
  const [userRole, setUserRole] = useState<'admin' | 'viewer' | null>(() => {
    const saved = sessionStorage.getItem('userRole') || localStorage.getItem('offline_userRole');
    return (saved === 'admin' || saved === 'viewer') ? saved : null;
  });
  const [isMasterAdmin, setIsMasterAdmin] = useState<boolean>(() => {
    return (sessionStorage.getItem('isMasterAdmin') || localStorage.getItem('offline_isMasterAdmin')) === 'true';
  });
  const [userIdentifier, setUserIdentifier] = useState<string | null>(() => {
    return sessionStorage.getItem('userIdentifier') || localStorage.getItem('offline_userIdentifier');
  });
  const [userProfilePic, setUserProfilePic] = useState<string | null>(() => {
    const id = sessionStorage.getItem('userIdentifier') || localStorage.getItem('offline_userIdentifier');
    return id ? localStorage.getItem(`profilePic_${id}`) : null;
  });

  // Sync profile pic when user changes
  useEffect(() => {
    if (userIdentifier) {
      setUserProfilePic(localStorage.getItem(`profilePic_${userIdentifier}`));
    } else {
      setUserProfilePic(null);
    }
  }, [userIdentifier]);

  const [userId, setUserId] = useState<string | null>(() => {
    return sessionStorage.getItem('userId') || localStorage.getItem('offline_userId');
  });
  const [sessionId, setSessionId] = useState<string | null>(() => {
    return sessionStorage.getItem('sessionId') || localStorage.getItem('offline_sessionId');
  });

  const [deviceId] = useState<string>(() => {
    let saved = localStorage.getItem('deviceUuid');
    if (!saved) {
      saved = 'aparelho_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
      localStorage.setItem('deviceUuid', saved);
    }
    return saved;
  });

  const [tutorialMedia, setTutorialMedia] = useState<TutorialMedia[]>(() =>
    readOfflineCache<TutorialMedia[]>('offline_cache_tutorial_media', [])
  );

  const [showHiddenGuide, setShowHiddenGuide] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return window.location.hash === '#como-usar' || params.get('guia') === 'como-usar';
  });

  useEffect(() => {
    const syncGuideFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      if (window.location.hash === '#como-usar' || params.get('guia') === 'como-usar') {
        setShowHiddenGuide(true);
      }
    };
    window.addEventListener('hashchange', syncGuideFromUrl);
    return () => window.removeEventListener('hashchange', syncGuideFromUrl);
  }, []);

  const openHiddenGuide = useCallback(() => {
    setShowHiddenGuide(true);
    try {
      window.history.replaceState(null, '', '#como-usar');
    } catch {
      // ignore history errors
    }
  }, []);

  const closeHiddenGuide = useCallback(() => {
    setShowHiddenGuide(false);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('guia');
      url.hash = '';
      window.history.replaceState(null, '', url.pathname + url.search);
    } catch {
      // ignore history errors
    }
  }, []);

  // Prevenção de recarregamento acidental (F5, atalhos de reload e pull-to-refresh)
  const [reloadNotice, setReloadNotice] = useState<boolean>(false);
  const reloadNoticeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // 1. Bloquear teclas de recarregamento (F5, Ctrl+R, Cmd+R, Shift+F5, Ctrl+Shift+R)
    const handleKeyDown = (e: KeyboardEvent) => {
      const isF5 = e.key === 'F5' || e.code === 'F5' || e.keyCode === 116;
      const isReloadShortcut = (e.ctrlKey || e.metaKey) && (e.key === 'r' || e.key === 'R' || e.code === 'KeyR' || e.keyCode === 82);

      if (isF5 || isReloadShortcut) {
        e.preventDefault();
        e.stopPropagation();

        setReloadNotice(true);
        if (reloadNoticeTimeoutRef.current) {
          clearTimeout(reloadNoticeTimeoutRef.current);
        }
        reloadNoticeTimeoutRef.current = setTimeout(() => {
          setReloadNotice(false);
        }, 3500);
      }
    };

    // 2. Bloquear gesto de puxar para baixo no topo (pull-to-refresh móvel)
    let touchStartY = 0;
    let isTouchAtTop = false;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
        const currentScrollY = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
        isTouchAtTop = currentScrollY <= 1;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const currentY = e.touches[0].clientY;
        const isPullingDown = currentY > touchStartY;
        const currentScrollY = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;

        if (isPullingDown && (currentScrollY <= 0 || isTouchAtTop)) {
          let target = e.target as HTMLElement | null;
          let hasScrolledAncestor = false;
          while (target && target !== document.body && target !== document.documentElement) {
            if (target.scrollTop > 0) {
              hasScrolledAncestor = true;
              break;
            }
            target = target.parentElement;
          }

          if (!hasScrolledAncestor && e.cancelable) {
            e.preventDefault();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      if (reloadNoticeTimeoutRef.current) {
        clearTimeout(reloadNoticeTimeoutRef.current);
      }
    };
  }, []);

  const handleLogout = async () => {
    if (userId && navigator.onLine) {
      updateDoc(doc(db, 'access_users', userId), {
        isOnline: false,
        currentSessionId: null
      }).catch((err) => {
        console.error("Error setting offline state on logout:", err);
      });
    }
    setUserRole(null);
    setUserIdentifier(null);
    setUserId(null);
    setSessionId(null);
    setIsMasterAdmin(false);
    sessionStorage.removeItem('userRole');
    sessionStorage.removeItem('userIdentifier');
    sessionStorage.removeItem('userId');
    sessionStorage.removeItem('sessionId');
    sessionStorage.removeItem('isMasterAdmin');
    localStorage.removeItem('offline_userRole');
    localStorage.removeItem('offline_userIdentifier');
    localStorage.removeItem('offline_userId');
    localStorage.removeItem('offline_sessionId');
    localStorage.removeItem('offline_isMasterAdmin');
  };

  // Active status/presence real-time heartbeat
  useEffect(() => {
    if (!userId || !sessionId) return;

    let intervalId: any;

    const updatePresence = async (online: boolean) => {
      if (!navigator.onLine) return;
      try {
        await updateDoc(doc(db, 'access_users', userId), {
          isOnline: online,
          lastActive: online ? Date.now() : null
        });
      } catch (err) {
        // Silently ignore permissions issues
      }
    };

    updatePresence(true);

    intervalId = setInterval(() => {
      updatePresence(true);
    }, 15000);

    return () => {
      clearInterval(intervalId);
      updatePresence(false);
    };
  }, [userId, sessionId]);

  // Session monitor
  useEffect(() => {
    if (userId && sessionId) {
      const unsub = onSnapshot(doc(db, 'access_users', userId), (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as AccessUser;
          if (data.currentSessionId && data.currentSessionId !== sessionId) {
            handleLogout();
            alert("Aviso: Sua conta foi conectada em outro dispositivo. Você foi desconectado para garantir a segurança.");
          }
        }
      });
      return () => unsub();
    }
  }, [userId, sessionId]);

  // Visitor list and detailed geolocation tracking
  const [visits, setVisits] = useState<any[]>([]);

  useEffect(() => {
    // Escuta em tempo real todas as visitas salvas no Firestore
    const unsubVisits = onSnapshot(collection(db, 'visits'), (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setVisits(docs);
    }, (err) => {
      console.error("Error fetching visits list:", err);
    });

    return () => unsubVisits();
  }, []);

  useEffect(() => {
    if (!deviceId) return;

    let isCompMounted = true;
    let heartbeatInterval: any;

    const registerVisit = async () => {
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      let detectedDeviceType = isMobile ? 'Smartphone / Tablet' : 'Computador / Notebook';
      
      const ua = navigator.userAgent;
      if (ua.indexOf("Chrome") > -1 && ua.indexOf("Edg") === -1) {
        detectedDeviceType += " (Chrome)";
      } else if (ua.indexOf("Firefox") > -1) {
        detectedDeviceType += " (Firefox)";
      } else if (ua.indexOf("Safari") > -1 && ua.indexOf("Chrome") === -1) {
        detectedDeviceType += " (Safari)";
      } else if (ua.indexOf("Edg") > -1) {
        detectedDeviceType += " (Edge)";
      }

      if (!isCompMounted) return;

      const visitRef = doc(db, 'visits', deviceId);
      const updateVisitState = async (online: boolean) => {
        if (!navigator.onLine) return;
        try {
          await setDoc(visitRef, {
            userIdentifier: userIdentifier || 'Visitante',
            location: detectedDeviceType,
            isOnline: online,
            lastActive: Date.now(),
            createdAt: serverTimestamp()
          }, { merge: true });
        } catch (err) {
          // Ignore transient errors
        }
      };

      await updateVisitState(true);

      heartbeatInterval = setInterval(() => {
        updateVisitState(true);
      }, 15000);
    };

    registerVisit();

    return () => {
      isCompMounted = false;
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      try {
        const visitRef = doc(db, 'visits', deviceId);
        setDoc(visitRef, { isOnline: false, lastActive: Date.now() }, { merge: true });
      } catch (e) {}
    };
  }, [deviceId, userIdentifier]);

  // Derive real-time active (online) visitors
  const onlineCount = useMemo(() => {
    const now = Date.now();
    const active = visits.filter(v => v.isOnline === true && v.lastActive && (now - v.lastActive) < 45000);
    return Math.max(1, active.length);
  }, [visits]);

  const [loading, setLoading] = useState(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    const cachedSongs = readOfflineCache<Song[]>('offline_cache_songs', []);
    const cachedUsers = readOfflineCache<AccessUser[]>('offline_cache_users', []);
    return cachedSongs.length === 0 && cachedUsers.length === 0;
  });
  const [saving, setSaving] = useState(false);
  const [songs, setSongs] = useState<Song[]>(() =>
    [...readOfflineCache<Song[]>('offline_cache_songs', [])].sort((a, b) =>
      (a.title || '').trim().localeCompare((b.title || '').trim(), 'pt-BR', { sensitivity: 'base' })
    )
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(() => readOfflineCache<Playlist[]>('offline_cache_playlists', []));
  const [accessUsers, setAccessUsers] = useState<AccessUser[]>(() => readOfflineCache<AccessUser[]>('offline_cache_users', []));
  const [events, setEvents] = useState<MuralEvent[]>(() => readOfflineCache<MuralEvent[]>('offline_cache_events', []));

  // Filter songs added in the last 48 hours
  const newSongsLast48h = useMemo(() => {
    const now = Date.now();
    const fortyEightHoursMs = 48 * 60 * 60 * 1000;
    return songs.filter(song => {
      if (!song.createdAt) {
        if (song.updatedAt) {
          let updateTime = 0;
          if (typeof song.updatedAt.toDate === 'function') {
            updateTime = song.updatedAt.toDate().getTime();
          } else if (song.updatedAt.seconds) {
            updateTime = song.updatedAt.seconds * 1000;
          } else {
            updateTime = new Date(song.updatedAt).getTime();
          }
          return (now - updateTime) <= fortyEightHoursMs;
        }
        return false;
      }
      let songTime = 0;
      if (typeof song.createdAt.toDate === 'function') {
        songTime = song.createdAt.toDate().getTime();
      } else if (song.createdAt.seconds) {
        songTime = song.createdAt.seconds * 1000;
      } else {
        songTime = new Date(song.createdAt).getTime();
      }
      return (now - songTime) <= fortyEightHoursMs;
    });
  }, [songs]);

  // Category and Event States
  const [currentCategoryTab, setCurrentCategoryTab] = useState<'missa' | 'grupo' | null>(null);
  const [newEventName, setNewEventName] = useState('');
  const [newEventDate, setNewEventDate] = useState('');
  const [eventSaving, setEventSaving] = useState(false);
  const [muralSongsExpanded, setMuralSongsExpanded] = useState(false);
  const [muralEventsExpanded, setMuralEventsExpanded] = useState(false);

  // Photo States (com cache off-line seguro)
  const [massaPhotos, setMassaPhotos] = useState<MassaPhoto[]>(() =>
    readOfflineCache<MassaPhoto[]>('offline_cache_massa_photos', [])
  );
  const [activePhotoSlide, setActivePhotoSlide] = useState(0);
  const [lightboxPhotos, setLightboxPhotos] = useState<MassaPhoto[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (lightboxIndex === null || lightboxPhotos.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        setLightboxIndex(prev => (prev !== null ? (prev + 1) % lightboxPhotos.length : 0));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        setLightboxIndex(prev => (prev !== null ? (prev - 1 + lightboxPhotos.length) % lightboxPhotos.length : 0));
      } else if (e.key === 'Escape') {
        setLightboxIndex(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, lightboxPhotos]);
  const [newPhotoFiles, setNewPhotoFiles] = useState<File[]>([]);
  const [newPhotoPreviews, setNewPhotoPreviews] = useState<string[]>([]);
  const [selectedUploadDate, setSelectedUploadDate] = useState<string>(() => {
    const today = new Date();
    const offset = -3; // UTC-3 para Brasília
    const localDate = new Date(today.getTime() + offset * 3600 * 1000);
    return localDate.toISOString().split("T")[0];
  });
  const [newPhotoDesc, setNewPhotoDesc] = useState('');
  const [newPhotoSaving, setNewPhotoSaving] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isConvertingPhotos, setIsConvertingPhotos] = useState(false);

  // Banner states
  const [newBannerFiles, setNewBannerFiles] = useState<File[]>([]);
  const [newBannerPreviews, setNewBannerPreviews] = useState<string[]>([]);
  const [newBannerDesc, setNewBannerDesc] = useState('');
  const [newBannerDate, setNewBannerDate] = useState('');
  const [newBannerSaving, setNewBannerSaving] = useState(false);
  const [bannerProgress, setBannerProgress] = useState<{ current: number; total: number } | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [isConvertingBanners, setIsConvertingBanners] = useState(false);
  const [photoSubMode, setPhotoSubMode] = useState<'mural' | 'banners'>('banners');

  // Filter regular album photos vs login event banners
  const albumPhotosOnly = useMemo(() => {
    return massaPhotos.filter(photo => photo.isBanner !== true);
  }, [massaPhotos]);

  const eventBannersOnly = useMemo(() => {
    return massaPhotos.filter(photo => photo.isBanner === true);
  }, [massaPhotos]);

  // Live Instagram feed for @paroquia_nsluz (replaces Eventos tab banners in the carousel)
  const [instagramPosts, setInstagramPosts] = useState<InstagramPost[]>(() =>
    readOfflineCache<InstagramPost[]>('offline_cache_instagram_nsluz_posts', [])
  );
  const [instagramProfile, setInstagramProfile] = useState<InstagramFeedProfile | null>(() =>
    readOfflineCache<InstagramFeedProfile | null>('offline_cache_instagram_nsluz_profile', null)
  );
  const [instagramLoading, setInstagramLoading] = useState<boolean>(false);
  const [instagramError, setInstagramError] = useState<string | null>(null);

  const fetchInstagramFeed = useCallback(async (forceRefresh = false) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return;
    }
    setInstagramLoading(true);
    setInstagramError(null);
    try {
      const qs = forceRefresh ? '&refresh=1' : '';
      const res = await fetch(`/api/instagram-feed?username=paroquia_nsluz${qs}`);
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Não foi possível carregar o Instagram agora.');
      }
      const nextPosts: InstagramPost[] = Array.isArray(data.posts) ? data.posts : [];
      const nextProfile: InstagramFeedProfile | null = data.profile || null;
      setInstagramPosts(nextPosts);
      setInstagramProfile(nextProfile);
      writeOfflineCache('offline_cache_instagram_nsluz_posts', nextPosts);
      if (nextProfile) {
        writeOfflineCache('offline_cache_instagram_nsluz_profile', nextProfile);
      }
    } catch (err: any) {
      console.warn('Falha ao carregar feed do Instagram @paroquia_nsluz:', err);
      setInstagramError(err?.message || 'Não foi possível carregar o Instagram.');
    } finally {
      setInstagramLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInstagramFeed(false);
  }, [fetchInstagramFeed]);

  // Display @paroquia_nsluz Instagram images in the rotating Home carousel
  const slidePhotos = useMemo<MassaPhoto[]>(() => {
    return instagramPosts.map(post => ({
      id: post.id,
      url: post.imageUrl,
      date: post.date,
      description: post.shortCaption || (post.isVideo ? 'Vídeo • @paroquia_nsluz' : '@paroquia_nsluz'),
      fullCaption: post.caption,
      instagramUrl: post.permalink,
      isVideo: post.isVideo,
      createdAt: post.timestamp,
      isBanner: true
    }));
  }, [instagramPosts]);

  // Keep active photo list index in bounds
  useEffect(() => {
    if (activePhotoSlide >= slidePhotos.length && slidePhotos.length > 0) {
      setActivePhotoSlide(0);
    }
  }, [slidePhotos.length, activePhotoSlide]);

  const formatPhotoDate = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const dateObj = new Date(year, month, day);
    
    const daysOfWeek = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    const dayName = daysOfWeek[dateObj.getDay()];
    const formattedDay = String(day).padStart(2, '0');
    const formattedMonth = String(month + 1).padStart(2, '0');
    return `${dayName}, ${formattedDay}/${formattedMonth}/${year}`;
  };

  // Video Aulas States
  const [videoLessons, setVideoLessons] = useState<VideoLesson[]>(() => readOfflineCache<VideoLesson[]>('offline_cache_video_lessons', []));
  const [activeVideoLesson, setActiveVideoLesson] = useState<VideoLesson | null>(null);
  const [lessonSearchTerm, setLessonSearchTerm] = useState('');
  const [lessonCategoryFilter, setLessonCategoryFilter] = useState<'Todas' | VideoLessonCategory>('Todas');
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonYoutubeUrl, setLessonYoutubeUrl] = useState('');
  const [lessonCategory, setLessonCategory] = useState<VideoLessonCategory>('Violão');
  const [lessonLevel, setLessonLevel] = useState<VideoLessonLevel>('Todos os Níveis');
  const [lessonDescription, setLessonDescription] = useState('');
  const [lessonSaving, setLessonSaving] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [lessonSuccessMsg, setLessonSuccessMsg] = useState<string | null>(null);
  const [confirmingDeleteLessonId, setConfirmingDeleteLessonId] = useState<string | null>(null);
  const videoPlayerRef = useRef<HTMLDivElement>(null);

  // Salmos YouTube Search States (exclusivo da categoria Salmos)
  const [salmoYoutubeQuery, setSalmoYoutubeQuery] = useState('');
  const [salmoYoutubeResults, setSalmoYoutubeResults] = useState<Array<{
    id: string;
    title: string;
    channel: string;
    duration: string;
    views: string;
    thumbnail: string;
    url: string;
  }>>([]);
  const [salmoYoutubeLoading, setSalmoYoutubeLoading] = useState(false);
  const [salmoYoutubeError, setSalmoYoutubeError] = useState<string | null>(null);
  const [salmoYoutubeSearched, setSalmoYoutubeSearched] = useState(false);
  const [activeSalmoYoutubeVideo, setActiveSalmoYoutubeVideo] = useState<{
    id: string;
    title: string;
    channel: string;
    url: string;
  } | null>(null);

  // Navigation & View States
  const [activeTab, setActiveTab] = useState<'songs' | 'playlists' | 'liturgia' | 'users' | 'events_panel' | 'photos' | 'video_aulas'>('songs');
  const [viewMode, setViewMode] = useState<'categories' | 'songs' | 'edit-song' | 'playlist-list' | 'edit-playlist' | 'view-playlist' | 'manage-users' | 'liturgia' | 'events_panel' | 'photos' | 'video_aulas'>('categories');
  
  // Liturgia States
  const [liturgiaDate, setLiturgiaDate] = useState<string>(() => {
    const today = new Date();
    const offset = -3; // UTC-3 para Brasília
    const localDate = new Date(today.getTime() + offset * 3600 * 1000);
    return localDate.toISOString().split("T")[0];
  });
  const [liturgiaData, setLiturgiaData] = useState<any>(null);
  const [liturgiaLoading, setLiturgiaLoading] = useState<boolean>(false);
  const [liturgiaError, setLiturgiaError] = useState<string | null>(null);

  // Sugestões Musicais da Liturgia (Entrada, Ato Penitencial, Glória, Salmo, Ofertório, Comunhão, Final)
  const [liturgiaSongsOpen, setLiturgiaSongsOpen] = useState(false);
  const [selectedMassMoment, setSelectedMassMoment] = useState<'all' | MassMomentKey>('all');
  const [liturgiaYtLabel, setLiturgiaYtLabel] = useState<string | null>(null);
  const [liturgiaYtTargetCategory, setLiturgiaYtTargetCategory] = useState<Category>('Entrada');
  const [liturgiaYtResults, setLiturgiaYtResults] = useState<Array<{
    id: string;
    title: string;
    channel: string;
    duration: string;
    views: string;
    thumbnail: string;
    url: string;
  }>>([]);
  const [liturgiaYtLoading, setLiturgiaYtLoading] = useState(false);
  const [liturgiaYtError, setLiturgiaYtError] = useState<string | null>(null);
  const [activeLiturgiaYtVideo, setActiveLiturgiaYtVideo] = useState<{
    id: string;
    title: string;
    channel: string;
    url: string;
  } | null>(null);
  const [liturgiaCopied, setLiturgiaCopied] = useState(false);
  const liturgiaSongsRef = useRef<HTMLDivElement>(null);
  const liturgiaYtPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLiturgiaYtResults([]);
    setLiturgiaYtError(null);
    setLiturgiaYtLabel(null);
    setActiveLiturgiaYtVideo(null);
  }, [liturgiaDate]);

  const liturgiaSuggestionsResult = useMemo(() => {
    if (!liturgiaData) return null;
    return generateLiturgicalSuggestions(liturgiaData, songs);
  }, [liturgiaData, songs]);

  useEffect(() => {
    if (activeTab !== 'liturgia') return;
    
    let isCancelled = false;
    const fetchLiturgia = async () => {
      setLiturgiaLoading(true);
      setLiturgiaError(null);
      try {
        const [yearStr, monthStr, dayStr] = liturgiaDate.split("-");
        const yearVal = parseInt(yearStr, 10);
        const monthVal = parseInt(monthStr, 10);
        const dayVal = parseInt(dayStr, 10);

        const months = [
          "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
          "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
        ];
        const monthIndex = monthVal - 1;
        const readableDate = `${dayVal} de ${months[monthIndex]} de ${yearVal}`;

        let dataObj: any;
        let sources: Array<{ title: string; url: string }> = [
          { title: "API Liturgia Diária", url: "https://liturgia.up.railway.app/" }
        ];

        try {
          if (!navigator.onLine) {
            const cachedLiturgia = readOfflineCache<any>(`liturgia_cache_${liturgiaDate}`, null);
            if (cachedLiturgia) {
              if (!isCancelled) {
                setLiturgiaData(cachedLiturgia);
                setLiturgiaLoading(false);
              }
              return;
            }
            throw new Error('Modo off-line sem cache prévio para esta data.');
          }

          // Buscar da API pública liturgia-diaria-api diretamente no navegador (com timeout para modo off-line/rede lenta)
          const apiUrl = `https://liturgia.up.railway.app/?dia=${dayVal}&mes=${monthVal}`;
          const response = await fetch(apiUrl, { signal: AbortSignal.timeout(5000) });
          if (!response.ok) {
            throw new Error(`API responded with status: ${response.status}`);
          }
          const apiData = await response.json();

          // Deduzir o Tempo Litúrgico com base na comemoração ou data
          let tempoLiturgico = "Tempo Comum";
          const liturgiaText = (apiData.liturgia || "").toLowerCase();
          if (liturgiaText.includes("páscoa") || liturgiaText.includes("pascoal")) {
            tempoLiturgico = "Tempo Pascal";
          } else if (liturgiaText.includes("quaresma") || liturgiaText.includes("cinzas")) {
            tempoLiturgico = "Tempo da Quaresma";
          } else if (liturgiaText.includes("advento")) {
            tempoLiturgico = "Tempo do Advento";
          } else if (liturgiaText.includes("natal")) {
            tempoLiturgico = "Tempo do Natal";
          }

          // Cor litúrgica
          let corLiturgica = apiData.cor || "Verde";
          if (corLiturgica) {
            corLiturgica = corLiturgica.charAt(0).toUpperCase() + corLiturgica.slice(1).toLowerCase();
          }

          // Construir listagem de leituras
          const leituras: string[] = [];
          if (apiData.primeiraleitura?.referencia) {
            leituras.push(`Primeira Leitura: ${apiData.primeiraleitura.referencia}`);
          }
          if (apiData.segundaleitura?.referencia) {
            leituras.push(`Segunda Leitura: ${apiData.segundaleitura.referencia}`);
          }
          if (apiData.salmo?.referencia) {
            leituras.push(`Salmo Responsorial: ${apiData.salmo.referencia}`);
          }
          if (apiData.evangelho?.referencia) {
            leituras.push(`Evangelho: ${apiData.evangelho.referencia}`);
          }

          // Obter informações estáticas polidas do Santo do Dia com base no calendário de 366 dias
          const santoInfo = getSantoDoDia(monthVal, dayVal);

          // Gerar reflexão pastoral contextualizada de alta qualidade
          const celebracao = apiData.liturgia || santoInfo.santo || "Celebração do dia";
          const reflexao = getReflexaoEspiritual(tempoLiturgico, celebracao, liturgiaDate);

          dataObj = {
            tempoLiturgico,
            corLiturgica,
            celebracao,
            santoDoDia: santoInfo.biografia,
            santoDoDiaResumo: santoInfo.resumo,
            leituras,
            evangelhoTitulo: apiData.evangelho?.referencia || "Evangelho do Dia",
            evangelhoTexto: apiData.evangelho?.texto || "Proclamação indisponível.",
            reflexao,
            oracao: santoInfo.oracao,
            sources
          };
          writeOfflineCache(`liturgia_cache_${liturgiaDate}`, { ...dataObj, readableDate });
        } catch (innerError) {
          console.warn("Falha no fetch da API litúrgica, aplicando fallback:", innerError);
          const cachedLiturgia = readOfflineCache<any>(`liturgia_cache_${liturgiaDate}`, null);
          if (cachedLiturgia) {
            if (!isCancelled) {
              setLiturgiaData(cachedLiturgia);
              setLiturgiaLoading(false);
            }
            return;
          }
          // Fallback robusto offline
          const santoInfo = getSantoDoDia(monthVal, dayVal);
          let tempoLiturgico = "Tempo Comum";
          if (monthVal === 12 && dayVal >= 17 && dayVal <= 24) {
            tempoLiturgico = "Tempo do Advento";
          } else if (monthVal === 12 && dayVal >= 25) {
            tempoLiturgico = "Tempo do Natal";
          } else if (monthVal === 1 && dayVal <= 6) {
            tempoLiturgico = "Tempo do Natal";
          }
          const celebracao = santoInfo.santo || "Celebração Diária";
          const reflexao = getReflexaoEspiritual(tempoLiturgico, celebracao, liturgiaDate);

          dataObj = {
            tempoLiturgico,
            corLiturgica: (tempoLiturgico === "Tempo Comum" ? "Verde" : (tempoLiturgico === "Tempo do Advento" ? "Roxo" : "Branco")),
            celebracao,
            santoDoDia: santoInfo.biografia,
            santoDoDiaResumo: santoInfo.resumo,
            leituras: [
              "Primeira Leitura: Provérbios 3,1-6",
              "Salmo Responsorial: Sl 118",
              "Evangelho: Mateus 11,25-30"
            ],
            evangelhoTitulo: "Mateus 11,25-30",
            evangelhoTexto: "Naquele tempo, Jesus tomou a palavra e disse: 'Eu te louvo, Pai, Senhor do céu e da terra, porque escondeste estas coisas aos sábios e inteligentes, e as revelaste aos pequeninos. Sim, Pai, porque assim foi do vosso agrado. Tudo me foi entregue por meu Pai, e ninguém conhece o Filho senão o Pai, e ninguém conhece o Pai senão o Filho e aquele a quem o Filho o quiser revelar. Vinde a mim, todos vós que estais cansados e fatigados sob o peso dos vossos fardos, e eu vos darei descanso. Tomai sobre vós o meu jugo e aprendei de mim, porque sou manso e humilde de coração, e vós encontrareis descanso para as vossas almas. Pois o meu jugo é suave e o meu fardo é leve'.",
            reflexao,
            oracao: santoInfo.oracao,
            sources: [{ title: "Calendário Litúrgico Local (Off-line)", url: "https://aistudio.build" }]
          };
        }

        if (isCancelled) return;
        setLiturgiaData({
          ...dataObj,
          readableDate
        });
      } catch (err: any) {
        if (!isCancelled) {
          setLiturgiaError("Erro ao carregar as informações litúrgicas.");
        }
      } finally {
        if (!isCancelled) {
          setLiturgiaLoading(false);
        }
      }
    };
    
    fetchLiturgia();
    return () => {
      isCancelled = true;
    };
  }, [liturgiaDate, activeTab]);
  
  // Editor State Deleted
  const [newUserName, setNewUserName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'viewer'>('viewer');
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [userFormSuccess, setUserFormSuccess] = useState<string | null>(null);
  const [userDeleteTarget, setUserDeleteTarget] = useState<{ mode: 'single'; user: AccessUser } | { mode: 'all' } | null>(null);
  const [deleteAdminPasswordInput, setDeleteAdminPasswordInput] = useState('');
  const [deleteAdminPasswordError, setDeleteAdminPasswordError] = useState<string | null>(null);
  const [deletingUsersLoading, setDeletingUsersLoading] = useState(false);
  
  // Song selection/editing
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [viewingSong, setViewingSong] = useState<Song | null>(null);
  const [editingSong, setEditingSong] = useState<Partial<Song> | null>(null);
  const [searchingSongYoutube, setSearchingSongYoutube] = useState(false);
  const [songYoutubeSearchMsg, setSongYoutubeSearchMsg] = useState<string | null>(null);

  useEffect(() => {
    setSongYoutubeSearchMsg(null);
  }, [viewMode, editingSong?.id]);

  // Prevenção de saída/recarregamento acidental durante edição de cifras
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (viewMode === 'edit-song' && editingSong && (editingSong.title || editingSong.content)) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [viewMode, editingSong]);
  
  // Playlist selection/editing
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  
  // Sync selectedPlaylist with live data
  useEffect(() => {
    if (selectedPlaylist) {
      const updated = playlists.find(p => p.id === selectedPlaylist.id);
      if (updated) {
        setSelectedPlaylist(updated);
      }
    }
  }, [playlists]);
  const [editingPlaylist, setEditingPlaylist] = useState<Partial<Playlist> | null>(null);
  const [playlistPickerSong, setPlaylistPickerSong] = useState<Song | null>(null);
  const [playlistPickerSearch, setPlaylistPickerSearch] = useState('');
  const [playlistPickerSavingId, setPlaylistPickerSavingId] = useState<string | null>(null);
  const [newQuickPlaylistTitle, setNewQuickPlaylistTitle] = useState('');
  const [creatingQuickPlaylist, setCreatingQuickPlaylist] = useState(false);
  const [playlistPickerFeedback, setPlaylistPickerFeedback] = useState<string | null>(null);
  const [currentPlaylistSongIndex, setCurrentPlaylistSongIndex] = useState(0);
  const [autoMissaOpen, setAutoMissaOpen] = useState(false);
  const [isReorderingPlaylist, setIsReorderingPlaylist] = useState(false);
  const [reorderDraftEntries, setReorderDraftEntries] = useState<ReorderablePlaylistEntry[]>([]);
  const [savingPlaylistOrder, setSavingPlaylistOrder] = useState(false);
  const [editPlaylistEntries, setEditPlaylistEntries] = useState<ReorderablePlaylistEntry[]>([]);
  const [playlistLyricsOnly, setPlaylistLyricsOnly] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cifras_playlist_lyrics_only') === 'true';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('cifras_playlist_lyrics_only', String(playlistLyricsOnly));
    } catch {
      // ignore
    }
  }, [playlistLyricsOnly]);
  const playlistSearchRef = useRef<HTMLInputElement>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [categorySectionSearchTerm, setCategorySectionSearchTerm] = useState('');
  const [playlistSongSearchTerm, setPlaylistSongSearchTerm] = useState('');

  const handleProfilePicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userIdentifier) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setUserProfilePic(base64);
      localStorage.setItem(`profilePic_${userIdentifier}`, base64);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    // Safety timeout: stop loading after 5 seconds no matter what
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 5000);

    if (auth) {
      onAuthStateChanged(auth, (user) => {
        if (!user) {
          signInAnonymously(auth).catch((error) => {
            // Log as info/warn since standard Firestore operations do not mandate auth on this project
            console.info("Firebase Anonymous Auth restricted or disabled. Proceeding unauthenticated:", error.message || error);
          });
        }
      });
    }

    if (!db) {
      console.error("Database connection failed. Please check your configuration.");
      setLoading(false);
      return () => clearTimeout(timeout);
    }

    // Filtered songs for better performance
    const songsQuery = query(
      collection(db, 'songs'), 
      orderBy('createdAt', 'desc')
    );

    let atoPenitenciaSeedStarted = false;
    let louvorSeedStarted = false;
    let extraSongsSeedStarted = false;
    let comunhaoSeedStarted = false;
    let grupoOracaoSeedStarted = false;
    let flavioVitorSeedStarted = false;
    let fraternidadeSeedStarted = false;
    let shalomSeedStarted = false;
    let adoracaoEVidaSeedStarted = false;
    let juninhoVidaReluzSeedStarted = false;
    let freiGilsonSeedStarted = false;
    let adventoSeedStarted = false;
    let youtubeBackfillRunning = false;
    let latestLiveDocs: Song[] = [];
    const attemptedYoutubeBackfillIds = new Set<string>();
    const migratedNovoMissalIds = new Set<string>();
    const normalizeSongTitle = (t: string) =>
      t
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    const unsubSongs = onSnapshot(songsQuery, (snapshot) => {
      const docs = (snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Song[]).sort((a, b) =>
        (a.title || '').trim().localeCompare((b.title || '').trim(), 'pt-BR', { sensitivity: 'base' })
      );
      setSongs(docs);
      writeOfflineCache('offline_cache_songs', docs);
      setLoading(false);
      clearTimeout(timeout);

      if (!snapshot.metadata.fromCache && typeof navigator !== 'undefined' && navigator.onLine) {
        const toMoveNovoMissal = docs.filter((s) => {
          if (s.category !== 'Perdão' || migratedNovoMissalIds.has(s.id)) return false;
          const norm = normalizeSongTitle(s.title);
          return norm === 'confesso a deus novo missal' || (norm.includes('confesso a deus') && norm.includes('novo missal'));
        });
        if (toMoveNovoMissal.length > 0) {
          toMoveNovoMissal.forEach((s) => {
            migratedNovoMissalIds.add(s.id);
            updateDoc(doc(db, 'songs', s.id), {
              category: 'Ato penitência',
              updatedAt: serverTimestamp()
            }).catch((err) => {
              console.error('Erro ao mover Confesso a Deus (novo Missal) para Ato penitência:', err);
              migratedNovoMissalIds.delete(s.id);
            });
          });
        }
      }

      if (
        !atoPenitenciaSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('ato_penitencia_seeded_v1') !== 'done'
      ) {
        atoPenitenciaSeedStarted = true;
        (async () => {
          try {
            for (const seed of ATO_PENITENCIA_SONGS) {
              const targetNorm = normalizeSongTitle(seed.title);
              const existing = docs.find(
                (s) =>
                  s.id === seed.docId ||
                  (normalizeSongTitle(s.title) === targetNorm && s.category === 'Ato penitência')
              );

              if (!existing) {
                await setDoc(
                  doc(db, 'songs', seed.docId),
                  {
                    title: seed.title,
                    artist: seed.artist,
                    content: seed.content,
                    category: seed.category,
                    youtubeUrl: seed.youtubeUrl,
                    lineHeight: 1.5,
                    letterSpacing: 0,
                    textAlign: 'left',
                    ownerId: 'Vilmardigital',
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp()
                  },
                  { merge: true }
                );
              } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                await updateDoc(doc(db, 'songs', existing.id), {
                  youtubeUrl: seed.youtubeUrl,
                  updatedAt: serverTimestamp()
                });
              }
            }
            localStorage.setItem('ato_penitencia_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras de Ato penitência:', seedErr);
            atoPenitenciaSeedStarted = false;
          }
        })();
      }

      if (
        !louvorSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('louvor_seeded_v1') !== 'done'
      ) {
        louvorSeedStarted = true;
        (async () => {
          try {
            for (const seed of LOUVOR_SONGS) {
              const targetNorm = normalizeSongTitle(seed.title);
              const existing = docs.find(
                (s) =>
                  s.id === seed.docId ||
                  (normalizeSongTitle(s.title) === targetNorm && s.category === 'Louvor')
              );

              if (!existing) {
                await setDoc(
                  doc(db, 'songs', seed.docId),
                  {
                    title: seed.title,
                    artist: seed.artist,
                    content: seed.content,
                    category: seed.category,
                    youtubeUrl: seed.youtubeUrl,
                    lineHeight: 1.5,
                    letterSpacing: 0,
                    textAlign: 'left',
                    ownerId: 'Vilmardigital',
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp()
                  },
                  { merge: true }
                );
              } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                await updateDoc(doc(db, 'songs', existing.id), {
                  youtubeUrl: seed.youtubeUrl,
                  updatedAt: serverTimestamp()
                });
              }
            }
            localStorage.setItem('louvor_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras de Louvor:', seedErr);
            louvorSeedStarted = false;
          }
        })();
      }

      if (
        !extraSongsSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('extra_songs_seeded_v6') !== 'done'
      ) {
        extraSongsSeedStarted = true;
        (async () => {
          try {
            for (const seed of EXTRA_SONGS) {
              const targetNorm = normalizeSongTitle(seed.title);
              const existing = docs.find(
                (s) =>
                  s.id === seed.docId ||
                  (normalizeSongTitle(s.title) === targetNorm && s.category === seed.category)
              );

              if (!existing) {
                await setDoc(
                  doc(db, 'songs', seed.docId),
                  {
                    title: seed.title,
                    artist: seed.artist,
                    content: seed.content,
                    category: seed.category,
                    youtubeUrl: seed.youtubeUrl,
                    lineHeight: 1.5,
                    letterSpacing: 0,
                    textAlign: 'left',
                    ownerId: 'Vilmardigital',
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp()
                  },
                  { merge: true }
                );
              } else if (seed.docId === 'seed_salmo_97_cantai_ao_senhor_deus_salmo_orante') {
                await updateDoc(doc(db, 'songs', existing.id), {
                  artist: seed.artist,
                  content: seed.content,
                  youtubeUrl: seed.youtubeUrl,
                  updatedAt: serverTimestamp()
                });
              } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                await updateDoc(doc(db, 'songs', existing.id), {
                  youtubeUrl: seed.youtubeUrl,
                  updatedAt: serverTimestamp()
                });
              }
            }
            localStorage.setItem('extra_songs_seeded_v6', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras extras:', seedErr);
            extraSongsSeedStarted = false;
          }
        })();
      }

      if (
        !comunhaoSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('comunhao_seeded_v1') !== 'done'
      ) {
        comunhaoSeedStarted = true;
        (async () => {
          try {
            const chunkSize = 10;
            for (let i = 0; i < COMUNHAO_SONGS.length; i += chunkSize) {
              const chunk = COMUNHAO_SONGS.slice(i, i + chunkSize);
              await Promise.all(
                chunk.map(async (seed) => {
                  const targetNorm = normalizeSongTitle(seed.title);
                  const existing = docs.find(
                    (s) =>
                      s.id === seed.docId ||
                      (normalizeSongTitle(s.title) === targetNorm && s.category === 'Comunhão')
                  );

                  if (!existing) {
                    await setDoc(
                      doc(db, 'songs', seed.docId),
                      {
                        title: seed.title,
                        artist: seed.artist,
                        content: seed.content,
                        category: seed.category,
                        youtubeUrl: seed.youtubeUrl,
                        lineHeight: 1.5,
                        letterSpacing: 0,
                        textAlign: 'left',
                        ownerId: 'Vilmardigital',
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp()
                      },
                      { merge: true }
                    );
                  } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                    await updateDoc(doc(db, 'songs', existing.id), {
                      youtubeUrl: seed.youtubeUrl,
                      updatedAt: serverTimestamp()
                    });
                  }
                })
              );
            }
            localStorage.setItem('comunhao_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras de Comunhão:', seedErr);
            comunhaoSeedStarted = false;
          }
        })();
      }

      if (
        !grupoOracaoSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('grupo_oracao_seeded_v1') !== 'done'
      ) {
        grupoOracaoSeedStarted = true;
        (async () => {
          try {
            const chunkSize = 10;
            for (let i = 0; i < GRUPO_ORACAO_SONGS.length; i += chunkSize) {
              const chunk = GRUPO_ORACAO_SONGS.slice(i, i + chunkSize);
              await Promise.all(
                chunk.map(async (seed) => {
                  const targetNorm = normalizeSongTitle(seed.title);
                  const existing = docs.find(
                    (s) =>
                      s.id === seed.docId ||
                      (normalizeSongTitle(s.title) === targetNorm && s.category === seed.category)
                  );

                  if (!existing) {
                    await setDoc(
                      doc(db, 'songs', seed.docId),
                      {
                        title: seed.title,
                        artist: seed.artist,
                        content: seed.content,
                        category: seed.category,
                        youtubeUrl: seed.youtubeUrl,
                        lineHeight: 1.5,
                        letterSpacing: 0,
                        textAlign: 'left',
                        ownerId: 'Vilmardigital',
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp()
                      },
                      { merge: true }
                    );
                  } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                    await updateDoc(doc(db, 'songs', existing.id), {
                      youtubeUrl: seed.youtubeUrl,
                      updatedAt: serverTimestamp()
                    });
                  }
                })
              );
            }
            localStorage.setItem('grupo_oracao_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras do Grupo de Oração:', seedErr);
            grupoOracaoSeedStarted = false;
          }
        })();
      }

      if (
        !flavioVitorSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('flavio_vitor_seeded_v1') !== 'done'
      ) {
        flavioVitorSeedStarted = true;
        (async () => {
          try {
            const chunkSize = 10;
            for (let i = 0; i < FLAVIO_VITOR_SONGS.length; i += chunkSize) {
              const chunk = FLAVIO_VITOR_SONGS.slice(i, i + chunkSize);
              await Promise.all(
                chunk.map(async (seed) => {
                  const targetNorm = normalizeSongTitle(seed.title);
                  const existing = docs.find(
                    (s) =>
                      s.id === seed.docId ||
                      (normalizeSongTitle(s.title) === targetNorm && s.category === seed.category)
                  );

                  if (!existing) {
                    await setDoc(
                      doc(db, 'songs', seed.docId),
                      {
                        title: seed.title,
                        artist: seed.artist,
                        content: seed.content,
                        category: seed.category,
                        youtubeUrl: seed.youtubeUrl,
                        lineHeight: 1.5,
                        letterSpacing: 0,
                        textAlign: 'left',
                        ownerId: 'Vilmardigital',
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp()
                      },
                      { merge: true }
                    );
                  } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                    await updateDoc(doc(db, 'songs', existing.id), {
                      youtubeUrl: seed.youtubeUrl,
                      updatedAt: serverTimestamp()
                    });
                  }
                })
              );
            }
            localStorage.setItem('flavio_vitor_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras de Flávio Vitor Jr.:', seedErr);
            flavioVitorSeedStarted = false;
          }
        })();
      }

      if (
        !fraternidadeSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('fraternidade_seeded_v1') !== 'done'
      ) {
        fraternidadeSeedStarted = true;
        (async () => {
          try {
            const chunkSize = 10;
            for (let i = 0; i < FRATERNIDADE_SONGS.length; i += chunkSize) {
              const chunk = FRATERNIDADE_SONGS.slice(i, i + chunkSize);
              await Promise.all(
                chunk.map(async (seed) => {
                  const targetNorm = normalizeSongTitle(seed.title);
                  const existing = docs.find(
                    (s) =>
                      s.id === seed.docId ||
                      (normalizeSongTitle(s.title) === targetNorm && s.category === seed.category)
                  );

                  if (!existing) {
                    await setDoc(
                      doc(db, 'songs', seed.docId),
                      {
                        title: seed.title,
                        artist: seed.artist,
                        content: seed.content,
                        category: seed.category,
                        youtubeUrl: seed.youtubeUrl,
                        lineHeight: 1.5,
                        letterSpacing: 0,
                        textAlign: 'left',
                        ownerId: 'Vilmardigital',
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp()
                      },
                      { merge: true }
                    );
                  } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                    await updateDoc(doc(db, 'songs', existing.id), {
                      youtubeUrl: seed.youtubeUrl,
                      updatedAt: serverTimestamp()
                    });
                  }
                })
              );
            }
            localStorage.setItem('fraternidade_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras da Fraternidade São João Paulo II:', seedErr);
            fraternidadeSeedStarted = false;
          }
        })();
      }

      if (
        !shalomSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('shalom_seeded_v1') !== 'done'
      ) {
        shalomSeedStarted = true;
        (async () => {
          try {
            const chunkSize = 10;
            for (let i = 0; i < SHALOM_SONGS.length; i += chunkSize) {
              const chunk = SHALOM_SONGS.slice(i, i + chunkSize);
              await Promise.all(
                chunk.map(async (seed) => {
                  const targetNorm = normalizeSongTitle(seed.title);
                  const existing = docs.find(
                    (s) =>
                      s.id === seed.docId ||
                      (normalizeSongTitle(s.title) === targetNorm && s.category === seed.category)
                  );

                  if (!existing) {
                    await setDoc(
                      doc(db, 'songs', seed.docId),
                      {
                        title: seed.title,
                        artist: seed.artist,
                        content: seed.content,
                        category: seed.category,
                        youtubeUrl: seed.youtubeUrl,
                        lineHeight: 1.5,
                        letterSpacing: 0,
                        textAlign: 'left',
                        ownerId: 'Vilmardigital',
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp()
                      },
                      { merge: true }
                    );
                  } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                    await updateDoc(doc(db, 'songs', existing.id), {
                      youtubeUrl: seed.youtubeUrl,
                      updatedAt: serverTimestamp()
                    });
                  }
                })
              );
            }
            localStorage.setItem('shalom_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras da Comunidade Católica Shalom:', seedErr);
            shalomSeedStarted = false;
          }
        })();
      }

      if (
        !adoracaoEVidaSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('adoracao_e_vida_seeded_v1') !== 'done'
      ) {
        adoracaoEVidaSeedStarted = true;
        (async () => {
          try {
            const chunkSize = 10;
            for (let i = 0; i < ADORACAO_E_VIDA_SONGS.length; i += chunkSize) {
              const chunk = ADORACAO_E_VIDA_SONGS.slice(i, i + chunkSize);
              await Promise.all(
                chunk.map(async (seed) => {
                  const targetNorm = normalizeSongTitle(seed.title);
                  const existing = docs.find(
                    (s) =>
                      s.id === seed.docId ||
                      (normalizeSongTitle(s.title) === targetNorm && s.category === seed.category)
                  );

                  if (!existing) {
                    await setDoc(
                      doc(db, 'songs', seed.docId),
                      {
                        title: seed.title,
                        artist: seed.artist,
                        content: seed.content,
                        category: seed.category,
                        youtubeUrl: seed.youtubeUrl,
                        lineHeight: 1.5,
                        letterSpacing: 0,
                        textAlign: 'left',
                        ownerId: 'Vilmardigital',
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp()
                      },
                      { merge: true }
                    );
                  } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                    await updateDoc(doc(db, 'songs', existing.id), {
                      youtubeUrl: seed.youtubeUrl,
                      updatedAt: serverTimestamp()
                    });
                  }
                })
              );
            }
            localStorage.setItem('adoracao_e_vida_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras do Ministério Adoração e Vida:', seedErr);
            adoracaoEVidaSeedStarted = false;
          }
        })();
      }

      if (
        !juninhoVidaReluzSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('juninho_vida_reluz_seeded_v1') !== 'done'
      ) {
        juninhoVidaReluzSeedStarted = true;
        (async () => {
          try {
            const chunkSize = 10;
            for (let i = 0; i < JUNINHO_VIDA_RELUZ_SONGS.length; i += chunkSize) {
              const chunk = JUNINHO_VIDA_RELUZ_SONGS.slice(i, i + chunkSize);
              await Promise.all(
                chunk.map(async (seed) => {
                  const targetNorm = normalizeSongTitle(seed.title);
                  const existing = docs.find(
                    (s) =>
                      s.id === seed.docId ||
                      (normalizeSongTitle(s.title) === targetNorm && s.category === seed.category)
                  );

                  if (!existing) {
                    await setDoc(
                      doc(db, 'songs', seed.docId),
                      {
                        title: seed.title,
                        artist: seed.artist,
                        content: seed.content,
                        category: seed.category,
                        youtubeUrl: seed.youtubeUrl,
                        lineHeight: 1.5,
                        letterSpacing: 0,
                        textAlign: 'left',
                        ownerId: 'Vilmardigital',
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp()
                      },
                      { merge: true }
                    );
                  } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                    await updateDoc(doc(db, 'songs', existing.id), {
                      youtubeUrl: seed.youtubeUrl,
                      updatedAt: serverTimestamp()
                    });
                  }
                })
              );
            }
            localStorage.setItem('juninho_vida_reluz_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras de Juninho Cassimiro e Vida Reluz:', seedErr);
            juninhoVidaReluzSeedStarted = false;
          }
        })();
      }

      if (
        !freiGilsonSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('frei_gilson_seeded_v1') !== 'done'
      ) {
        freiGilsonSeedStarted = true;
        (async () => {
          try {
            const chunkSize = 10;
            for (let i = 0; i < FREI_GILSON_SONGS.length; i += chunkSize) {
              const chunk = FREI_GILSON_SONGS.slice(i, i + chunkSize);
              await Promise.all(
                chunk.map(async (seed) => {
                  const targetNorm = normalizeSongTitle(seed.title);
                  const existing = docs.find(
                    (s) =>
                      s.id === seed.docId ||
                      (normalizeSongTitle(s.title) === targetNorm && s.category === seed.category)
                  );

                  if (!existing) {
                    await setDoc(
                      doc(db, 'songs', seed.docId),
                      {
                        title: seed.title,
                        artist: seed.artist,
                        content: seed.content,
                        category: seed.category,
                        youtubeUrl: seed.youtubeUrl,
                        lineHeight: 1.5,
                        letterSpacing: 0,
                        textAlign: 'left',
                        ownerId: 'Vilmardigital',
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp()
                      },
                      { merge: true }
                    );
                  } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                    await updateDoc(doc(db, 'songs', existing.id), {
                      youtubeUrl: seed.youtubeUrl,
                      updatedAt: serverTimestamp()
                    });
                  }
                })
              );
            }
            localStorage.setItem('frei_gilson_seeded_v1', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifras do Frei Gilson:', seedErr);
            freiGilsonSeedStarted = false;
          }
        })();
      }

      if (
        !adventoSeedStarted &&
        !snapshot.metadata.fromCache &&
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        localStorage.getItem('advento_songs_seeded_v5') !== 'done'
      ) {
        adventoSeedStarted = true;
        (async () => {
          try {
            await Promise.all(
              ADVENTO_SONGS.map(async (seed) => {
                const targetNorm = normalizeSongTitle(seed.title);
                const existing = docs.find(
                  (s) =>
                    s.id === seed.docId ||
                    (normalizeSongTitle(s.title) === targetNorm && s.category === seed.category)
                );

                if (!existing) {
                  await setDoc(
                    doc(db, 'songs', seed.docId),
                    {
                      title: seed.title,
                      artist: seed.artist,
                      content: seed.content,
                      category: seed.category,
                      youtubeUrl: seed.youtubeUrl,
                      lineHeight: 1.5,
                      letterSpacing: 0,
                      textAlign: 'left',
                      ownerId: 'Vilmardigital',
                      createdAt: serverTimestamp(),
                      updatedAt: serverTimestamp()
                    },
                    { merge: true }
                  );
                } else if (!existing.youtubeUrl || existing.youtubeUrl.trim() === '') {
                  await updateDoc(doc(db, 'songs', existing.id), {
                    youtubeUrl: seed.youtubeUrl,
                    updatedAt: serverTimestamp()
                  });
                }
              })
            );
            localStorage.setItem('advento_songs_seeded_v5', 'done');
          } catch (seedErr) {
            console.error('Erro ao adicionar cifra de Tempo do Advento:', seedErr);
            adventoSeedStarted = false;
          }
        })();
      }

      if (!snapshot.metadata.fromCache && typeof navigator !== 'undefined' && navigator.onLine) {
        latestLiveDocs = docs;
        const hasPendingYoutube = latestLiveDocs.some(
          (s) =>
            Boolean(s.title?.trim()) &&
            (!s.youtubeUrl || !extractYoutubeId(s.youtubeUrl)) &&
            !attemptedYoutubeBackfillIds.has(s.id)
        );
        if (hasPendingYoutube && !youtubeBackfillRunning) {
          youtubeBackfillRunning = true;
          (async () => {
            try {
              const batchSize = 3;
              while (true) {
                const pendingBatch = latestLiveDocs
                  .filter(
                    (s) =>
                      Boolean(s.title?.trim()) &&
                      (!s.youtubeUrl || !extractYoutubeId(s.youtubeUrl)) &&
                      !attemptedYoutubeBackfillIds.has(s.id)
                  )
                  .slice(0, batchSize);

                if (pendingBatch.length === 0) break;

                await Promise.all(
                  pendingBatch.map(async (songItem) => {
                    attemptedYoutubeBackfillIds.add(songItem.id);
                    try {
                      const match = await findYoutubeVideoForSong({
                        title: songItem.title,
                        artist: songItem.artist,
                        category: songItem.category
                      });
                      if (match?.url) {
                        await updateDoc(doc(db, 'songs', songItem.id), {
                          youtubeUrl: match.url,
                          updatedAt: serverTimestamp()
                        });
                      }
                    } catch (ytErr) {
                      console.warn(`Não foi possível adicionar vídeo do YouTube para "${songItem.title}":`, ytErr);
                    }
                  })
                );

                await new Promise((resolve) => setTimeout(resolve, 150));
              }
            } finally {
              youtubeBackfillRunning = false;
            }
          })();
        }
      }
    }, (error) => {
      console.error("Songs listener error:", error);
      setLoading(false);
      clearTimeout(timeout);
    });

    const playlistsQuery = query(
      collection(db, 'playlists'),
      orderBy('createdAt', 'desc')
    );

    const unsubPlaylists = onSnapshot(playlistsQuery, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Playlist[];
      setPlaylists(docs);
      writeOfflineCache('offline_cache_playlists', docs);
    }, (error) => {
      console.error("Playlists listener error:", error);
    });

    const usersQuery = query(
      collection(db, 'access_users'),
      orderBy('createdAt', 'desc')
    );

    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AccessUser[];
      setAccessUsers(docs);
      writeOfflineCache('offline_cache_users', docs);
      setLoading(false);
      clearTimeout(timeout);
    }, (error) => {
      console.warn("Users listener notice:", error?.message || error);
      setLoading(false);
      clearTimeout(timeout);
    });

    const eventsQuery = query(
      collection(db, 'events')
    );

    const unsubEvents = onSnapshot(eventsQuery, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      // Sort in-memory safely to handle local pending timestamps and documents missing createdAt
      const sortedDocs = [...docs].sort((a, b) => {
        const getTime = (item: any) => {
          if (!item.createdAt) return 0;
          if (typeof item.createdAt.toMillis === 'function') {
            return item.createdAt.toMillis();
          }
          if (item.createdAt.seconds !== undefined) {
            return item.createdAt.seconds * 1000 + ((item.createdAt.nanoseconds || 0) / 1000000);
          }
          if (item.createdAt instanceof Date) {
            return item.createdAt.getTime();
          }
          if (typeof item.createdAt === 'number') {
            return item.createdAt;
          }
          if (typeof item.createdAt === 'string') {
            const parsed = Date.parse(item.createdAt);
            return isNaN(parsed) ? 0 : parsed;
          }
          return 0;
        };
        return getTime(b) - getTime(a);
      });
      setEvents(sortedDocs);
      writeOfflineCache('offline_cache_events', sortedDocs);
    }, (error) => {
      console.error("Events listener error:", error);
    });

    const photosQuery = query(
      collection(db, 'massa_photos')
    );

    const unsubPhotos = onSnapshot(photosQuery, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as MassaPhoto[];
      // Sort in-memory safely to handle local pending timestamps and documents missing createdAt
      const sortedDocs = [...docs].sort((a, b) => {
        const getTime = (photo: MassaPhoto) => {
          if (!photo.createdAt) return 0;
          if (typeof photo.createdAt.toMillis === 'function') {
            return photo.createdAt.toMillis();
          }
          if (photo.createdAt.seconds !== undefined) {
            return photo.createdAt.seconds * 1000 + ((photo.createdAt.nanoseconds || 0) / 1000000);
          }
          if (photo.createdAt instanceof Date) {
            return photo.createdAt.getTime();
          }
          if (typeof photo.createdAt === 'number') {
            return photo.createdAt;
          }
          if (typeof photo.createdAt === 'string') {
            const parsed = Date.parse(photo.createdAt);
            return isNaN(parsed) ? 0 : parsed;
          }
          return 0;
        };
        return getTime(b) - getTime(a);
      });
      setMassaPhotos(sortedDocs);
      writeOfflineCache('offline_cache_massa_photos', sortedDocs.slice(0, 12));
    }, (error) => {
      console.error("Photos listener error:", error);
    });

    const videoLessonsQuery = query(
      collection(db, 'video_lessons')
    );

    const unsubVideoLessons = onSnapshot(videoLessonsQuery, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as VideoLesson[];
      const sortedDocs = [...docs].sort((a, b) => {
        const getTime = (item: VideoLesson) => {
          if (!item.createdAt) return 0;
          if (typeof item.createdAt.toMillis === 'function') return item.createdAt.toMillis();
          if (item.createdAt.seconds !== undefined) {
            return item.createdAt.seconds * 1000 + ((item.createdAt.nanoseconds || 0) / 1000000);
          }
          if (item.createdAt instanceof Date) return item.createdAt.getTime();
          if (typeof item.createdAt === 'number') return item.createdAt;
          if (typeof item.createdAt === 'string') {
            const parsed = Date.parse(item.createdAt);
            return isNaN(parsed) ? 0 : parsed;
          }
          return 0;
        };
        return getTime(b) - getTime(a);
      });
      setVideoLessons(sortedDocs);
      writeOfflineCache('offline_cache_video_lessons', sortedDocs);
    }, (error) => {
      console.error("Video lessons listener error:", error);
    });

    const tutorialMediaQuery = query(
      collection(db, 'tutorial_media')
    );

    const unsubTutorialMedia = onSnapshot(tutorialMediaQuery, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as TutorialMedia[];
      const sortedDocs = [...docs].sort((a, b) => {
        const getTime = (item: TutorialMedia) => {
          if (!item.createdAt) return 0;
          if (typeof item.createdAt.toMillis === 'function') return item.createdAt.toMillis();
          if (item.createdAt.seconds !== undefined) {
            return item.createdAt.seconds * 1000 + ((item.createdAt.nanoseconds || 0) / 1000000);
          }
          if (item.createdAt instanceof Date) return item.createdAt.getTime();
          if (typeof item.createdAt === 'number') return item.createdAt;
          if (typeof item.createdAt === 'string') {
            const parsed = Date.parse(item.createdAt);
            return isNaN(parsed) ? 0 : parsed;
          }
          return 0;
        };
        return getTime(b) - getTime(a);
      });
      setTutorialMedia(sortedDocs);
      writeOfflineCache('offline_cache_tutorial_media', sortedDocs);
    }, (error) => {
      console.error("Tutorial media listener error:", error);
    });

    return () => {
      unsubSongs();
      unsubPlaylists();
      unsubEvents();
      unsubUsers();
      unsubPhotos();
      unsubVideoLessons();
      unsubTutorialMedia();
      clearTimeout(timeout);
    };
  }, []);

  // Load and save draft
  useEffect(() => {
    if (viewMode === 'edit-song' && editingSong && !editingSong.id && (editingSong.title || editingSong.content)) {
      localStorage.setItem('songDraft', JSON.stringify(editingSong));
    }
  }, [editingSong, viewMode]);

  useEffect(() => {
    if (viewMode === 'edit-song') {
      const savedDraft = localStorage.getItem('songDraft');
      if (savedDraft && !editingSong?.id && !editingSong?.title && !editingSong?.content) {
        try {
          const draft = JSON.parse(savedDraft);
          setEditingSong(draft);
        } catch (e) {
          console.error("Erro ao carregar rascunho", e);
        }
      }
    }
  }, [viewMode]);

  const handleCancelEdit = () => {
    const hasContent = editingSong?.title || editingSong?.content || editingSong?.artist;
    if (hasContent && !editingSong?.id) {
      if (window.confirm('Você tem alterações não salvas. Deseja realmente descartar este rascunho?')) {
        localStorage.removeItem('songDraft');
        setEditingSong(null);
        setViewMode('songs');
      }
    } else {
      setEditingSong(null);
      setViewMode('songs');
    }
  };

  // Slide auto-play for mass photos
  useEffect(() => {
    if (slidePhotos.length <= 1) return;
    const interval = setInterval(() => {
      setActivePhotoSlide((prev) => (prev + 1) % slidePhotos.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [slidePhotos]);

  const [saveOnlyIntroAndChords, setSaveOnlyIntroAndChords] = useState(false);

  const handleCreateOrUpdateSong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSong || saving) return;

    if (!editingSong.content || editingSong.content.trim() === "") {
      alert("Por favor, preencha o conteúdo da cifra.");
      return;
    }

    setSaving(true);
    try {
      let songContent = editingSong.content || '';
      if (saveOnlyIntroAndChords) {
        songContent = extractOnlyIntroAndChords(songContent);
      }

      const data = {
        title: editingSong.title || '',
        artist: editingSong.artist || '',
        content: songContent,
        category: (editingSong.category || selectedCategory || 'Comum').trim(),
        youtubeUrl: editingSong.youtubeUrl || '',
        lineHeight: editingSong.lineHeight || 1.5,
        letterSpacing: editingSong.letterSpacing || 0,
        textAlign: editingSong.textAlign || 'left',
        ownerId: editingSong.id ? (editingSong.ownerId || 'Vilmardigital') : userIdentifier,
        updatedAt: serverTimestamp()
      };

      if (editingSong.id) {
        const currentSong = songs.find(s => s.id === editingSong.id);
        if (currentSong && !isMasterAdmin && currentSong.ownerId !== userIdentifier) {
          alert("Você só pode editar as cifras que você mesmo adicionou.");
          setSaving(false);
          return;
        }
        await awaitOfflineSafe(updateDoc(doc(db, 'songs', editingSong.id), data));
      } else {
        await awaitOfflineSafe(addDoc(collection(db, 'songs'), {
          ...data,
          createdAt: serverTimestamp()
        }));
      }
      localStorage.removeItem('songDraft');
      setEditingSong(null);
      setViewMode('songs');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'songs');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateOrUpdatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlaylist || saving) return;

    setSaving(true);
    try {
      const data = {
        title: editingPlaylist.title || 'Nova Playlist',
        date: editingPlaylist.date || '',
        songIds: editingPlaylist.songIds || [],
        transpositions: editingPlaylist.transpositions || {},
        ownerId: editingPlaylist.id ? editingPlaylist.ownerId : userIdentifier,
        updatedAt: serverTimestamp()
      };

      if (editingPlaylist.id) {
        if (!isMasterAdmin && editingPlaylist.ownerId !== userIdentifier) {
          alert('Apenas o administrador mestre ou o proprietário da playlist podem editá-la.');
          setSaving(false);
          return;
        }
        await awaitOfflineSafe(updateDoc(doc(db, 'playlists', editingPlaylist.id), data));
      } else {
        await awaitOfflineSafe(addDoc(collection(db, 'playlists'), {
          ...data,
          createdAt: serverTimestamp()
        }));
      }
      setEditingPlaylist(null);
      setPlaylistSongSearchTerm('');
      setCategorySectionSearchTerm('');
      setCurrentCategoryTab(null);
      setActiveTab('songs');
      setViewMode('categories');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'playlists');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    setIsReorderingPlaylist(false);
    setReorderDraftEntries([]);
  }, [selectedPlaylist?.id, viewMode]);

  useEffect(() => {
    if (viewMode === 'edit-playlist' && editingPlaylist) {
      const ids = Array.isArray(editingPlaylist.songIds) ? editingPlaylist.songIds : [];
      const entries: ReorderablePlaylistEntry[] = ids
        .map((id, idx) => {
          const song = songs.find(s => s.id === id);
          if (!song) return null;
          return { uid: `${id}_${idx}`, songId: id, song };
        })
        .filter((e): e is ReorderablePlaylistEntry => e !== null);
      setEditPlaylistEntries(entries);
    }
  }, [viewMode, editingPlaylist?.id]);

  const handleCreateAutoMissaPlaylist = async (payload: {
    title: string;
    date: string;
    songIds: string[];
  }) => {
    const newDocRef = doc(collection(db, 'playlists'));
    const data = {
      title: payload.title,
      date: payload.date,
      songIds: payload.songIds,
      transpositions: {},
      ownerId: userIdentifier,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await awaitOfflineSafe(setDoc(newDocRef, data));
      const optimisticPlaylist: Playlist = {
        id: newDocRef.id,
        title: payload.title,
        date: payload.date,
        songIds: payload.songIds,
        transpositions: {},
        ownerId: userIdentifier,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setSelectedPlaylist(optimisticPlaylist);
      setActiveTab('playlists');
      setViewMode('view-playlist');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `playlists/${newDocRef.id}`);
      throw err;
    }
  };

  const handleStartReorderPlaylist = () => {
    if (!selectedPlaylist) return;
    const entries: ReorderablePlaylistEntry[] = selectedPlaylist.songIds
      .map((id, idx) => {
        const song = songs.find(s => s.id === id);
        if (!song) return null;
        return { uid: `${id}_${idx}`, songId: id, song };
      })
      .filter((e): e is ReorderablePlaylistEntry => e !== null);
    setReorderDraftEntries(entries);
    setIsReorderingPlaylist(true);
  };

  const handleSavePlaylistOrder = async () => {
    if (!selectedPlaylist || savingPlaylistOrder) return;
    const canEdit =
      userRole === 'admin' &&
      (isMasterAdmin || selectedPlaylist.ownerId === userIdentifier || selectedPlaylist.ownerId === userId);
    if (!canEdit) return;

    const nextSongIds = reorderDraftEntries.map(e => e.songId);
    setSavingPlaylistOrder(true);
    try {
      await awaitOfflineSafe(
        updateDoc(doc(db, 'playlists', selectedPlaylist.id), {
          songIds: nextSongIds,
          updatedAt: serverTimestamp(),
        })
      );
      setSelectedPlaylist(prev =>
        prev && prev.id === selectedPlaylist.id ? { ...prev, songIds: nextSongIds } : prev
      );
      setIsReorderingPlaylist(false);
      setReorderDraftEntries([]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `playlists/${selectedPlaylist.id}`);
    } finally {
      setSavingPlaylistOrder(false);
    }
  };

  const editablePlaylists = useMemo(() => {
    return playlists.filter(p => {
      if (isMasterAdmin) return true;
      if (userRole === 'admin') {
        return p.ownerId === userIdentifier || p.ownerId === userId;
      }
      return false;
    });
  }, [playlists, isMasterAdmin, userRole, userIdentifier, userId]);

  const handleToggleSongInPlaylist = async (playlist: Playlist, song: Song) => {
    if (playlistPickerSavingId) return;
    if (!isMasterAdmin && playlist.ownerId !== userIdentifier && playlist.ownerId !== userId) {
      setPlaylistPickerFeedback('Sem permissão para alterar esta playlist.');
      return;
    }

    const currentIds = Array.isArray(playlist.songIds) ? playlist.songIds : [];
    const exists = currentIds.includes(song.id);
    const nextIds = exists
      ? currentIds.filter(id => id !== song.id)
      : [...currentIds, song.id];

    setPlaylistPickerSavingId(playlist.id);
    setPlaylistPickerFeedback(null);
    try {
      await awaitOfflineSafe(
        updateDoc(doc(db, 'playlists', playlist.id), {
          songIds: nextIds,
          updatedAt: serverTimestamp()
        })
      );
      setPlaylistPickerFeedback(
        exists
          ? `Removida da playlist "${playlist.title}".`
          : `Adicionada à playlist "${playlist.title}"!`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'playlists');
    } finally {
      setPlaylistPickerSavingId(null);
    }
  };

  const handleQuickCreatePlaylistWithSong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistPickerSong || creatingQuickPlaylist) return;
    const trimmedTitle = newQuickPlaylistTitle.trim();
    if (!trimmedTitle) return;

    setCreatingQuickPlaylist(true);
    setPlaylistPickerFeedback(null);
    try {
      await awaitOfflineSafe(
        addDoc(collection(db, 'playlists'), {
          title: trimmedTitle,
          date: '',
          songIds: [playlistPickerSong.id],
          transpositions: {},
          ownerId: userIdentifier,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        })
      );
      setNewQuickPlaylistTitle('');
      setPlaylistPickerFeedback(`Playlist "${trimmedTitle}" criada com a cifra!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'playlists');
    } finally {
      setCreatingQuickPlaylist(false);
    }
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDeleteSong = async (id: string) => {
    const songToDelete = songs.find(s => s.id === id);
    if (songToDelete && !isMasterAdmin && songToDelete.ownerId !== userIdentifier) {
      alert("Você só pode apagar as cifras que você mesmo adicionou.");
      return;
    }
    try {
      await awaitOfflineSafe(deleteDoc(doc(db, 'songs', id)));
      setDeletingId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `songs/${id}`);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setIsConvertingPhotos(true);
    setPhotoError(null);
    const filesArray = Array.from(files);
    
    const processedFiles: File[] = [];
    const processedPreviews: string[] = [];

    try {
      for (const file of filesArray) {
        const isHEIC = 
          file.name.toLowerCase().endsWith('.heic') || 
          file.name.toLowerCase().endsWith('.heif') || 
          file.type === 'image/heic' || 
          file.type === 'image/heif';

        if (isHEIC) {
          try {
            console.log(`Converting HEIC file to JPEG: ${file.name}`);
            // heic2any converts HEIC/HEIF to Blob/Blob[]
            const convertedResult = await heic2any({
              blob: file,
              toType: 'image/jpeg',
              quality: 0.85
            });

            const blob = Array.isArray(convertedResult) ? convertedResult[0] : convertedResult;
            const newName = file.name.replace(/\.[^/.]+$/, "") + ".jpg";
            const convertedFile = new File([blob], newName, { type: "image/jpeg" });

            processedFiles.push(convertedFile);

            // Generate preview
            const previewUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(convertedFile);
            });
            processedPreviews.push(previewUrl);

          } catch (heicErr: any) {
            console.error("Failed to convert HEIC to JPEG, using original file:", heicErr);
            processedFiles.push(file);

            const previewUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(file);
            });
            processedPreviews.push(previewUrl);
          }
        } else {
          processedFiles.push(file);

          const previewUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
          processedPreviews.push(previewUrl);
        }
      }

      setNewPhotoFiles(prev => [...prev, ...processedFiles]);
      setNewPhotoPreviews(prev => [...prev, ...processedPreviews]);
    } catch (err: any) {
      console.error("Error processing selected photos:", err);
      setPhotoError("Erro ao processar/converter as fotos selecionadas.");
    } finally {
      setIsConvertingPhotos(false);
      // Reset input value so same files can be re-selected if needed
      e.target.value = '';
    }
  };

  const handleRemovePendingPhoto = (index: number) => {
    setNewPhotoFiles(prev => prev.filter((_, i) => i !== index));
    setNewPhotoPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleCreatePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPhotoFiles.length === 0) return;
    setNewPhotoSaving(true);
    setPhotoError(null);
    setUploadProgress({ current: 0, total: newPhotoFiles.length });
    
    const today = new Date();
    const offset = -3; // UTC-3 Brasília
    const localDate = new Date(today.getTime() + offset * 3600 * 1000);
    const dateStr = localDate.toISOString().split("T")[0];
    const autoFormattedDate = formatPhotoDate(dateStr);

    try {
      for (let i = 0; i < newPhotoFiles.length; i++) {
        const file = newPhotoFiles[i];
        
        // 1. Compress image to super-lightweight JPEG Base64 Web-ready
        let base64Url = "";
        try {
          // Compress to 640px max-dimension and 0.45 quality so it saves fast and consumes very little bandwidth/space
          base64Url = await compressImage(file, 640, 0.45);
        } catch (compressErr) {
          console.warn("Compression failed, using fallback reader", compressErr);
          // Fallback to reading file normally if canvas-compressed fails
          base64Url = await new Promise<string>((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result as string);
            r.onerror = (errFileReader) => reject(errFileReader);
            r.readAsDataURL(file);
          });
        }

        // 2. Add document to Firestore directly (bypassing Firebase Storage API setup completely)
        await awaitOfflineSafe(addDoc(collection(db, 'massa_photos'), {
          url: base64Url,
          date: autoFormattedDate,
          description: newPhotoDesc.trim() || '',
          storagePath: null,
          createdAt: serverTimestamp(),
          isBase64: true
        }));

        // Short timeout to let UI update and separate sequential batch saves nicely
        await new Promise(resolve => setTimeout(resolve, 80));
        setUploadProgress({ current: i + 1, total: newPhotoFiles.length });
      }

      setNewPhotoFiles([]);
      setNewPhotoPreviews([]);
      setNewPhotoDesc('');
      setUploadProgress(null);
    } catch (err: any) {
      console.error("Error in handleCreatePhoto:", err);
      setPhotoError(err?.message || String(err) || "Erro ao salvar as fotos.");
    } finally {
      setNewPhotoSaving(false);
    }
  };

  const handleDeletePhoto = async (photoId: string, storagePath?: string) => {
    try {
      await awaitOfflineSafe(deleteDoc(doc(db, 'massa_photos', photoId)));
      if (storagePath && storage && navigator.onLine) {
        const fileRef = ref(storage, storagePath);
        await deleteObject(fileRef).catch(err => {
          console.error("Error deleting from Storage (might not exist):", err);
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `massa_photos/${photoId}`);
    } finally {
      setConfirmingDeleteId(null);
    }
  };

  const handleBannerSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setIsConvertingBanners(true);
    setBannerError(null);
    const filesArray = Array.from(files);
    
    const processedFiles: File[] = [];
    const processedPreviews: string[] = [];

    try {
      for (const file of filesArray) {
        const isHEIC = 
          file.name.toLowerCase().endsWith('.heic') || 
          file.name.toLowerCase().endsWith('.heif') || 
          file.type === 'image/heic' || 
          file.type === 'image/heif';

        if (isHEIC) {
          try {
            console.log(`Converting HEIC file to JPEG for banner: ${file.name}`);
            const convertedResult = await heic2any({
              blob: file,
              toType: 'image/jpeg',
              quality: 0.85
            });

            const blob = Array.isArray(convertedResult) ? convertedResult[0] : convertedResult;
            const newName = file.name.replace(/\.[^/.]+$/, "") + ".jpg";
            const convertedFile = new File([blob], newName, { type: "image/jpeg" });

            processedFiles.push(convertedFile);

            const previewUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(convertedFile);
            });
            processedPreviews.push(previewUrl);

          } catch (heicErr: any) {
            console.error("Failed to convert HEIC to JPEG for banner:", heicErr);
            processedFiles.push(file);

            const previewUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(file);
            });
            processedPreviews.push(previewUrl);
          }
        } else {
          processedFiles.push(file);

          const previewUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
          processedPreviews.push(previewUrl);
        }
      }

      setNewBannerFiles(prev => [...prev, ...processedFiles]);
      setNewBannerPreviews(prev => [...prev, ...processedPreviews]);
    } catch (err: any) {
      console.error("Error processing selected banners:", err);
      setBannerError("Erro ao processar as imagens de banner.");
    } finally {
      setIsConvertingBanners(false);
      e.target.value = '';
    }
  };

  const handleRemovePendingBanner = (index: number) => {
    setNewBannerFiles(prev => prev.filter((_, i) => i !== index));
    setNewBannerPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newBannerFiles.length === 0) return;
    setNewBannerSaving(true);
    setBannerError(null);
    setBannerProgress({ current: 0, total: newBannerFiles.length });
    
    try {
      for (let i = 0; i < newBannerFiles.length; i++) {
        const file = newBannerFiles[i];
        
        let base64Url = "";
        try {
          // Compress to 640px max-dimension and 0.45 quality so it saves fast and consumes very little bandwidth/space
          base64Url = await compressImage(file, 640, 0.45);
        } catch (compressErr) {
          console.warn("Banner compression failed, using fallback reader", compressErr);
          base64Url = await new Promise<string>((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result as string);
            r.onerror = (errFileReader) => reject(errFileReader);
            r.readAsDataURL(file);
          });
        }

        // Add document to Firestore directly (bypassing Firebase Storage API setup completely)
        await awaitOfflineSafe(addDoc(collection(db, 'massa_photos'), {
          url: base64Url,
          date: newBannerDate.trim() || 'Destaque',
          description: newBannerDesc.trim() || '',
          storagePath: null,
          createdAt: serverTimestamp(),
          isBase64: true,
          isBanner: true
        }));

        // Short timeout to let UI update and separate sequential batch saves nicely
        await new Promise(resolve => setTimeout(resolve, 80));
        setBannerProgress({ current: i + 1, total: newBannerFiles.length });
      }

      setNewBannerFiles([]);
      setNewBannerPreviews([]);
      setNewBannerDesc('');
      setNewBannerDate('');
      setBannerProgress(null);
    } catch (err: any) {
      console.error("Error in handleCreateBanner:", err);
      setBannerError(err?.message || String(err) || "Erro ao salvar os banners.");
    } finally {
      setNewBannerSaving(false);
    }
  };

  const handleDownloadPhoto = async (photoUrl: string, index: number, description?: string) => {
    try {
      const filename = description 
        ? `${description.replace(/[^a-z0-0]/gi, '_').toLowerCase()}.jpg` 
        : `foto_celebracao_${index + 1}.jpg`;

      if (photoUrl.startsWith('data:')) {
        const link = document.createElement('a');
        link.href = photoUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        const response = await fetch(photoUrl);
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
      }
    } catch (error) {
      console.error("Erro ao baixar a foto:", error);
      const link = document.createElement('a');
      link.href = photoUrl;
      link.target = "_blank";
      link.download = "foto.jpg";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const copyLyricsOnly = () => {
    if (!viewingSong || !viewingSong.content) return;
    const lyricsOnly = viewingSong.content.replace(CHORD_REGEX, '');
    navigator.clipboard.writeText(lyricsOnly);
    alert('Letra copiada sem cifras!');
  };

  const handleDeletePlaylist = async (id: string) => {
    const playlistToDelete = playlists.find(p => p.id === id);
    if (playlistToDelete && !isMasterAdmin && playlistToDelete.ownerId !== userIdentifier) {
      alert("Você só pode apagar as playlists que você mesmo criou.");
      return;
    }
    try {
      await awaitOfflineSafe(deleteDoc(doc(db, 'playlists', id)));
      setDeletingId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `playlists/${id}`);
    }
  };

  const handleCreateAccessUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);
    setUserFormSuccess(null);

    if (!isMasterAdmin && userRole !== 'admin') {
      setUserFormError("Apenas administradores e o administrador mestre podem cadastrar novos usuários.");
      return;
    }

    const cleanName = newUserName.replace(/[^a-zA-ZÀ-ÿ]/g, '').trim();
    const cleanPassword = newUserPassword.replace(/\D/g, '').trim();

    if (!cleanName || !/^[a-zA-ZÀ-ÿ]+$/.test(cleanName)) {
      setUserFormError("O login deve conter apenas letras (sem números ou espaços).");
      return;
    }
    if (!cleanPassword || !/^[0-9]+$/.test(cleanPassword)) {
      setUserFormError("A senha deve conter apenas números.");
      return;
    }

    const alreadyExists =
      cleanName.toLowerCase() === 'vilmardigital' ||
      cleanName.toLowerCase() === 'usuario' ||
      accessUsers.some(u => u.name.toLowerCase() === cleanName.toLowerCase());

    if (alreadyExists) {
      setUserFormError("Já existe um usuário cadastrado com este login.");
      return;
    }

    if (saving) return;

    setSaving(true);
    try {
      await awaitOfflineSafe(addDoc(collection(db, 'access_users'), {
        name: cleanName,
        password: cleanPassword,
        role: isMasterAdmin ? newUserRole : 'viewer',
        createdBy: userId || 'master',
        creatorName: userIdentifier,
        createdAt: serverTimestamp()
      }));
      setNewUserName('');
      setNewUserPassword('');
      setUserFormSuccess(`Login "${cleanName}" cadastrado com sucesso!`);
      setTimeout(() => setUserFormSuccess(null), 3500);
    } catch (err) {
      setUserFormError("Erro ao cadastrar usuário. Tente novamente.");
      handleFirestoreError(err, OperationType.WRITE, 'access_users');
    } finally {
      setSaving(false);
    }
  };

  const getExpectedAdminPassword = (): string => {
    if (currentUserDoc?.password) return currentUserDoc.password;
    if (isMasterAdmin || userIdentifier?.toLowerCase() === 'vilmardigital') return '4526';
    return '';
  };

  const handleOpenDeleteUserModal = (target: { mode: 'single'; user: AccessUser } | { mode: 'all' }) => {
    setUserFormError(null);
    setUserFormSuccess(null);

    if (!isMasterAdmin && userRole !== 'admin') {
      setUserFormError("Apenas administradores podem apagar logins.");
      return;
    }

    if (target.mode === 'single' && !isMasterAdmin && target.user.createdBy !== (userId || 'master')) {
      setUserFormError("Você só pode remover usuários que você mesmo cadastrou.");
      return;
    }

    setDeleteAdminPasswordInput('');
    setDeleteAdminPasswordError(null);
    setUserDeleteTarget(target);
  };

  const handleConfirmDeleteAccessUsers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userDeleteTarget || deletingUsersLoading) return;

    const enteredPassword = deleteAdminPasswordInput.replace(/\D/g, '').trim();
    const expectedPassword = getExpectedAdminPassword();

    if (!enteredPassword) {
      setDeleteAdminPasswordError("Digite a senha numérica de login do administrador.");
      return;
    }

    if (!expectedPassword || enteredPassword !== expectedPassword) {
      setDeleteAdminPasswordError("Senha de administrador incorreta.");
      return;
    }

    setDeletingUsersLoading(true);
    setDeleteAdminPasswordError(null);

    try {
      if (userDeleteTarget.mode === 'single') {
        await awaitOfflineSafe(deleteDoc(doc(db, 'access_users', userDeleteTarget.user.id)));
        setUserFormSuccess(`Login "${userDeleteTarget.user.name}" apagado com sucesso.`);
      } else {
        const targets = accessUsers.filter(u =>
          u.role !== 'master' && (isMasterAdmin || u.createdBy === (userId || 'master'))
        );
        for (const u of targets) {
          await awaitOfflineSafe(deleteDoc(doc(db, 'access_users', u.id)));
        }
        setUserFormSuccess(`${targets.length} login(s) criado(s) apagado(s) com sucesso.`);
      }
      setUserDeleteTarget(null);
      setDeleteAdminPasswordInput('');
      setTimeout(() => setUserFormSuccess(null), 4000);
    } catch (err) {
      setDeleteAdminPasswordError("Erro ao apagar login(s). Tente novamente.");
      handleFirestoreError(err, OperationType.DELETE, 'access_users');
    } finally {
      setDeletingUsersLoading(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName.trim() || !newEventDate.trim()) return;
    setEventSaving(true);
    try {
      await awaitOfflineSafe(addDoc(collection(db, 'events'), {
        name: newEventName.trim(),
        date: newEventDate.trim(),
        createdAt: serverTimestamp()
      }));
      setNewEventName('');
      setNewEventDate('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'events');
    } finally {
      setEventSaving(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!window.confirm("Deseja realmente excluir este evento? Esta ação não pode ser desfeita.")) return;
    try {
      await awaitOfflineSafe(deleteDoc(doc(db, 'events', eventId)));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `events/${eventId}`);
    }
  };

  const isMasterProfile = isMasterAdmin || userIdentifier?.toLowerCase() === 'vilmardigital';

  const resetLessonForm = () => {
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonYoutubeUrl('');
    setLessonCategory('Violão');
    setLessonLevel('Todos os Níveis');
    setLessonDescription('');
    setLessonError(null);
  };

  const handleSaveVideoLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMasterProfile) return;

    setLessonError(null);
    setLessonSuccessMsg(null);

    const trimmedTitle = lessonTitle.trim();
    const trimmedUrl = lessonYoutubeUrl.trim();
    const extractedId = getYoutubeId(trimmedUrl);

    if (!trimmedTitle) {
      setLessonError('Informe o título da vídeo aula.');
      return;
    }
    if (!extractedId) {
      setLessonError('URL do YouTube inválida. Cole um link válido do YouTube (ex: youtube.com/watch?v=..., youtu.be/... ou shorts).');
      return;
    }

    setLessonSaving(true);
    try {
      const payload = {
        title: trimmedTitle,
        youtubeUrl: trimmedUrl,
        youtubeId: extractedId,
        category: lessonCategory,
        level: lessonLevel,
        description: lessonDescription.trim(),
        ownerId: 'Vilmardigital',
        updatedAt: serverTimestamp(),
      };

      if (editingLessonId) {
        await awaitOfflineSafe(updateDoc(doc(db, 'video_lessons', editingLessonId), payload));
        if (activeVideoLesson?.id === editingLessonId) {
          setActiveVideoLesson({ ...activeVideoLesson, ...payload });
        }
        setLessonSuccessMsg('Vídeo aula atualizada com sucesso!');
      } else {
        await awaitOfflineSafe(addDoc(collection(db, 'video_lessons'), {
          ...payload,
          createdAt: serverTimestamp(),
        }));
        setLessonSuccessMsg('Vídeo aula salva com sucesso no perfil Vilmardigital!');
      }

      resetLessonForm();
      setShowLessonForm(false);
      setTimeout(() => setLessonSuccessMsg(null), 4000);
    } catch (err) {
      setLessonError('Erro ao salvar a vídeo aula. Verifique a conexão e tente novamente.');
      handleFirestoreError(err, OperationType.WRITE, 'video_lessons');
    } finally {
      setLessonSaving(false);
    }
  };

  const handleEditVideoLesson = (lesson: VideoLesson) => {
    if (!isMasterProfile) return;
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonYoutubeUrl(lesson.youtubeUrl);
    setLessonCategory(lesson.category);
    setLessonLevel(lesson.level || 'Todos os Níveis');
    setLessonDescription(lesson.description || '');
    setLessonError(null);
    setLessonSuccessMsg(null);
    setShowLessonForm(true);
  };

  const handleDeleteVideoLesson = async (lessonId: string) => {
    if (!isMasterProfile) return;
    try {
      await awaitOfflineSafe(deleteDoc(doc(db, 'video_lessons', lessonId)));
      if (activeVideoLesson?.id === lessonId) {
        setActiveVideoLesson(null);
      }
      setConfirmingDeleteLessonId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `video_lessons/${lessonId}`);
    }
  };

  const handleSearchSalmosYoutube = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = salmoYoutubeQuery.trim();
    if (!q) {
      setSalmoYoutubeError('Digite o nome, número ou refrão do salmo para localizar no YouTube.');
      return;
    }
    if (!navigator.onLine) {
      setSalmoYoutubeError('Você está no modo off-line. Conecte-se à internet para localizar salmos no YouTube.');
      return;
    }

    setSalmoYoutubeLoading(true);
    setSalmoYoutubeError(null);
    setSalmoYoutubeSearched(false);

    try {
      const response = await fetch(`/api/youtube-search?q=${encodeURIComponent(q)}`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Erro ao buscar vídeos no YouTube.');
      }
      setSalmoYoutubeResults(Array.isArray(data.videos) ? data.videos : []);
      setSalmoYoutubeSearched(true);
    } catch (err: any) {
      setSalmoYoutubeError(err?.message || 'Não foi possível localizar salmos no YouTube.');
      setSalmoYoutubeResults([]);
    } finally {
      setSalmoYoutubeLoading(false);
    }
  };

  const handleSearchLiturgiaYoutube = async (
    queryText: string,
    label: string,
    targetCategory: Category
  ) => {
    const q = queryText.trim();
    if (!q) return;

    setLiturgiaYtLabel(label);
    setLiturgiaYtTargetCategory(targetCategory);
    setLiturgiaYtError(null);

    if (!navigator.onLine) {
      setLiturgiaYtResults([]);
      setLiturgiaYtError('Você está no modo off-line. Conecte-se à internet para ouvir sugestões no YouTube.');
      return;
    }

    setLiturgiaYtLoading(true);
    setLiturgiaYtResults([]);
    setActiveLiturgiaYtVideo(null);

    window.setTimeout(() => {
      liturgiaYtPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);

    try {
      const response = await fetch(`/api/youtube-search?q=${encodeURIComponent(q)}`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Erro ao buscar vídeos no YouTube.');
      }
      const videos = Array.isArray(data.videos) ? data.videos : [];
      setLiturgiaYtResults(videos);
      if (videos.length === 0) {
        setLiturgiaYtError(`Nenhum vídeo encontrado no YouTube para "${label}".`);
      }
    } catch (err: any) {
      setLiturgiaYtError(err?.message || 'Não foi possível localizar vídeos no YouTube.');
      setLiturgiaYtResults([]);
    } finally {
      setLiturgiaYtLoading(false);
    }
  };

  const handleCopyLiturgiaSuggestions = async () => {
    if (!liturgiaSuggestionsResult || !liturgiaData) return;
    const { context, groups } = liturgiaSuggestionsResult;
    const lines: string[] = [
      `SUGESTÕES DE MÚSICAS PARA A MISSA`,
      `${liturgiaData.readableDate || liturgiaDate} • ${context.celebracao} (${context.seasonLabel})`,
      ''
    ];

    for (const group of groups) {
      lines.push(`• ${group.moment.label.toUpperCase()}:`);
      if (group.appSongs.length > 0) {
        group.appSongs.slice(0, 2).forEach((s) => {
          lines.push(`  - ${s.title}${s.artist ? ` (${s.artist})` : ''} [Cifra no app]`);
        });
      }
      group.curatedSuggestions.slice(0, 2).forEach((item) => {
        lines.push(`  - ${item.title} (${item.artist})`);
      });
      if (group.liturgicalNote) {
        lines.push(`  (${group.liturgicalNote})`);
      }
      lines.push('');
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n').trim());
      setLiturgiaCopied(true);
      window.setTimeout(() => setLiturgiaCopied(false), 3000);
    } catch {
      alert('Não foi possível copiar as sugestões.');
    }
  };

  const handleTransposeChange = async (songId: string, transpose: number) => {
    if (viewMode === 'view-playlist' && selectedPlaylist) {
      if (userIdentifier === 'Público') return; // Don't write to DB for public access profile
      try {
        const transpositions = { ...(selectedPlaylist.transpositions || {}) };
        transpositions[songId] = transpose;
        await awaitOfflineSafe(updateDoc(doc(db, 'playlists', selectedPlaylist.id), {
          transpositions,
          updatedAt: serverTimestamp()
        }));
      } catch (err) {
        console.error("Error saving transposition:", err);
      }
    }
  };

  const reloadNoticeBanner = reloadNotice ? (
    <aside 
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[999999] max-w-md w-[92vw] sm:w-auto bg-zinc-950/95 text-white px-4 py-2.5 rounded-2xl border border-emerald-500/50 shadow-2xl backdrop-blur-md flex items-center gap-3 animate-in fade-in slide-in-from-top-3 duration-200 pointer-events-auto"
    >
      <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
        <Info className="w-4 h-4" />
      </div>
      <div className="flex-1 text-xs sm:text-sm pr-1">
        <p className="font-bold text-emerald-400">Navegação Interna Ativa</p>
        <p className="text-zinc-300 text-xs leading-snug">
          A página não é recarregada para manter seus dados e posição. Use as opções e botões de navegação do próprio aplicativo.
        </p>
      </div>
      <button 
        onClick={() => setReloadNotice(false)}
        className="p-1 text-zinc-400 hover:text-white rounded-lg transition-colors cursor-pointer"
        title="Fechar aviso"
        aria-label="Fechar aviso"
      >
        <X className="w-4 h-4" />
      </button>
    </aside>
  ) : null;

  if (showHiddenGuide) {
    return (
      <>
        {reloadNoticeBanner}
        <OfflineIndicator />
        <HiddenTutorialPage
          onBackToLogin={closeHiddenGuide}
          tutorialMedia={tutorialMedia}
          accessUsers={accessUsers}
          initialAdminUnlocked={userRole === 'admin'}
          initialAdminIdentifier={userIdentifier}
        />
      </>
    );
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-orange-50">
      {reloadNoticeBanner}
      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-orange-600"></div>
    </div>
  );

  if (!userRole || !userIdentifier) {
    return (
      <>
        {reloadNoticeBanner}
        <OfflineIndicator />
        <PasswordView 
          accessUsers={accessUsers}
          massaPhotos={massaPhotos}
          instagramPosts={instagramPosts}
          onOpenGuide={openHiddenGuide}
          onUnlock={async (role, identifier, id, isMaster = false) => {
            const newSession = Math.random().toString(36).substring(2) + Date.now().toString(36);
            
            if (id && navigator.onLine) {
              updateDoc(doc(db, 'access_users', id), {
                currentSessionId: newSession
              }).catch((err) => {
                console.error("Error securing session:", err);
              });
            }

            setUserRole(role);
            setUserIdentifier(identifier);
            setUserId(id || null);
            setSessionId(newSession);
            setIsMasterAdmin(isMaster);
            sessionStorage.setItem('userRole', role);
            sessionStorage.setItem('userIdentifier', identifier);
            if (id) sessionStorage.setItem('userId', id);
            sessionStorage.setItem('sessionId', newSession);
            sessionStorage.setItem('isMasterAdmin', String(isMaster));
            localStorage.setItem('offline_userRole', role);
            localStorage.setItem('offline_userIdentifier', identifier);
            if (id) localStorage.setItem('offline_userId', id);
            localStorage.setItem('offline_sessionId', newSession);
            localStorage.setItem('offline_isMasterAdmin', String(isMaster));
            setActiveTab('songs');
            setViewMode('categories');
            setSelectedCategory(null);
            setSearchTerm('');
          }} 
        />
      </>
    );
  }

  const currentUserDoc = accessUsers.find(u => u.name === userIdentifier || u.id === userId);

  const scrollSyncOwnerKey = isMasterAdmin
    ? 'master'
    : userRole === 'admin'
    ? sanitizeScrollSyncOwnerKey(userIdentifier || userId)
    : sanitizeScrollSyncOwnerKey(currentUserDoc?.creatorName || currentUserDoc?.createdBy || 'master');

  const handleSaveSongScrollSync = async (songId: string, scrollSyncData: ScrollSyncData | null) => {
    if (userRole !== 'admin' || !db) return;
    const targetSong = songs.find(s => s.id === songId) || viewingSong;
    const nextByOwner: Record<string, ScrollSyncData | null> = {
      ...(targetSong?.scrollSyncByOwner || {})
    };
    if (scrollSyncData) {
      nextByOwner[scrollSyncOwnerKey] = scrollSyncData;
    } else {
      delete nextByOwner[scrollSyncOwnerKey];
    }

    const updatePayload: Record<string, any> = {
      scrollSyncByOwner: nextByOwner,
      updatedAt: serverTimestamp()
    };
    if (isMasterAdmin || !targetSong?.scrollSync) {
      updatePayload.scrollSync = scrollSyncData;
    }

    setSongs(prev =>
      prev.map(s =>
        s.id === songId
          ? {
              ...s,
              scrollSyncByOwner: nextByOwner,
              ...(isMasterAdmin || !s.scrollSync ? { scrollSync: scrollSyncData } : {})
            }
          : s
      )
    );
    setViewingSong(prev =>
      prev && prev.id === songId
        ? {
            ...prev,
            scrollSyncByOwner: nextByOwner,
            ...(isMasterAdmin || !prev.scrollSync ? { scrollSync: scrollSyncData } : {})
          }
        : prev
    );

    try {
      await awaitOfflineSafe(updateDoc(doc(db, 'songs', songId), updatePayload));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `songs/${songId}`);
    }
  };

  const handleSaveSongLineHighlights = async (songId: string, highlights: SongHighlightsMap | null) => {
    if (userRole !== 'admin' || !db) return;
    const targetSong = songs.find(s => s.id === songId) || viewingSong;
    const nextByOwner: Record<string, SongHighlightsMap | null> = {
      ...(targetSong?.lineHighlightsByOwner || {})
    };
    if (highlights && Object.keys(highlights).length > 0) {
      nextByOwner[scrollSyncOwnerKey] = highlights;
    } else {
      delete nextByOwner[scrollSyncOwnerKey];
    }

    const updatePayload: Record<string, any> = {
      lineHighlightsByOwner: nextByOwner,
      updatedAt: serverTimestamp()
    };
    if (isMasterAdmin || !targetSong?.lineHighlights) {
      updatePayload.lineHighlights = highlights;
    }

    setSongs(prev =>
      prev.map(s =>
        s.id === songId
          ? {
              ...s,
              lineHighlightsByOwner: nextByOwner,
              ...(isMasterAdmin || !s.lineHighlights ? { lineHighlights: highlights } : {})
            }
          : s
      )
    );
    setViewingSong(prev =>
      prev && prev.id === songId
        ? {
            ...prev,
            lineHighlightsByOwner: nextByOwner,
            ...(isMasterAdmin || !prev.lineHighlights ? { lineHighlights: highlights } : {})
          }
        : prev
    );

    try {
      await awaitOfflineSafe(updateDoc(doc(db, 'songs', songId), updatePayload));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `songs/${songId}`);
    }
  };

  const normalizeSearchText = (text: string) =>
    (text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const stripChordBrackets = (text: string) =>
    (text || '').replace(/\[[^\]]+\]/g, '');

  const songMatchesSearchQuery = (song: Song, rawQuery: string) => {
    const normalizedQuery = normalizeSearchText(rawQuery).replace(/\s+/g, ' ').trim();
    if (!normalizedQuery) return true;

    const normTitle = normalizeSearchText(song.title || '').replace(/\s+/g, ' ');
    const normRawContent = normalizeSearchText(song.content || '').replace(/\s+/g, ' ');
    const normLyricsOnly = normalizeSearchText(stripChordBrackets(song.content || '')).replace(/\s+/g, ' ');

    if (
      normTitle.includes(normalizedQuery) ||
      normRawContent.includes(normalizedQuery) ||
      normLyricsOnly.includes(normalizedQuery)
    ) {
      return true;
    }

    const tokens = normalizedQuery.split(' ').filter(Boolean);
    if (tokens.length > 1) {
      const combined = `${normTitle} ${normRawContent} ${normLyricsOnly}`;
      return tokens.every(token => combined.includes(token));
    }

    return false;
  };

  const getMatchingLyricSnippet = (song: Song, rawQuery: string): string | null => {
    const normalizedQuery = normalizeSearchText(rawQuery).replace(/\s+/g, ' ').trim();
    if (!normalizedQuery) return null;

    const lines = (song.content || '').split(/\r?\n/);
    let fallbackLine: string | null = null;
    const tokens = normalizedQuery.split(' ').filter(t => t.length >= 2);

    for (const line of lines) {
      const cleanLine = stripChordBrackets(line).replace(/\s+/g, ' ').trim();
      if (!cleanLine) continue;
      const normLine = normalizeSearchText(cleanLine);
      if (normLine.includes(normalizedQuery)) {
        return cleanLine;
      }
      if (!fallbackLine && tokens.length > 0 && tokens.every(t => normLine.includes(t))) {
        fallbackLine = cleanLine;
      }
    }

    if (fallbackLine) return fallbackLine;

    if (tokens.length > 0) {
      for (const line of lines) {
        const cleanLine = stripChordBrackets(line).replace(/\s+/g, ' ').trim();
        if (!cleanLine) continue;
        const normLine = normalizeSearchText(cleanLine);
        if (tokens.some(t => normLine.includes(t))) {
          return cleanLine;
        }
      }
    }

    return null;
  };

  const accessibleSongs = songs.filter(s => {
    if (isMasterAdmin) return true;
    if (userRole === 'admin') return true;
    if (userRole === 'viewer') {
      if (userIdentifier === 'Público') {
        return true; // Public access has view permissions for all songs
      }
      const creatorName = currentUserDoc?.creatorName;
      const creatorId = currentUserDoc?.createdBy;
      const isCreatorMaster = creatorId === 'master' || creatorName === 'Vilmardigital' || creatorName === 'Master' || !creatorId;
      const isFromMyCreator = creatorName && (s.ownerId === creatorName || s.ownerId === creatorId);
      const isMasterSong = !s.ownerId || s.ownerId === 'Vilmardigital' || s.ownerId === 'master';
      return isFromMyCreator || (isCreatorMaster ? isMasterSong : false);
    }
    return true;
  });

  const filteredSongs = accessibleSongs
    .filter(s => !selectedCategory || s.category === selectedCategory)
    .filter(s => songMatchesSearchQuery(s, searchTerm))
    .sort((a, b) =>
      (a.title || '').trim().localeCompare((b.title || '').trim(), 'pt-BR', { sensitivity: 'base' })
    );

  const categorySectionMatchedSongs = currentCategoryTab
    ? accessibleSongs
        .filter(s =>
          (currentCategoryTab === 'missa' ? CATEGORIES_MISSA : CATEGORIES_GRUPO).includes(s.category)
        )
        .filter(s => songMatchesSearchQuery(s, categorySectionSearchTerm))
        .sort((a, b) =>
          (a.title || '').trim().localeCompare((b.title || '').trim(), 'pt-BR', { sensitivity: 'base' })
        )
    : [];

  const filteredPlaylists = playlists
    .filter(p => {
      if (isMasterAdmin) return true;
      if (userRole === 'admin') {
        return p.ownerId === userIdentifier || p.ownerId === userId;
      }
      if (userRole === 'viewer') {
        if (userIdentifier === 'Público') {
          return true; // Public access has view permissions for all playlists
        }
        const creatorName = currentUserDoc?.creatorName;
        const creatorId = currentUserDoc?.createdBy;
        const isFromMyCreator = creatorName && (p.ownerId === creatorName || p.ownerId === creatorId);
        return isFromMyCreator;
      }
      return p.ownerId === userIdentifier || (!p.ownerId && userIdentifier === '4040');
    })
    .filter(p => p.title.toLowerCase().includes(searchTerm.toLowerCase()));

  // Active songs for currently viewed playlist
  const playlistSongs = selectedPlaylist 
    ? selectedPlaylist.songIds.map(id => songs.find(s => s.id === id)).filter(Boolean) as Song[]
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50/50 to-white flex flex-col font-sans selection:bg-orange-100 selection:text-orange-900">
      {reloadNoticeBanner}
      {/* Background decoration elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-30 -z-10">
        <div className="absolute -top-[10%] -right-[10%] w-[50%] h-[50%] bg-orange-100/50 blur-[120px] rounded-full" />
        <div className="absolute bottom-[20%] -left-[10%] w-[40%] h-[40%] bg-orange-50/50 blur-[100px] rounded-full" />
      </div>
      {/* Header */}
      <header className="bg-white border-b border-orange-200 sticky top-0 z-30 shadow-2xs flex flex-col">
        {/* Top layer: back, title, logout */}
        <div className="flex items-center justify-between px-3 sm:px-4 py-1.5 min-h-[44px] relative w-full">
          {/* Left section: Back and Interactive Logo */}
          <div className="flex-1 flex items-center gap-1.5">
            {((activeTab !== 'liturgia' && activeTab !== 'video_aulas' && viewMode !== 'categories' && viewMode !== 'playlist-list') || (activeTab === 'songs' && viewMode === 'categories' && currentCategoryTab !== null)) && (
              <button 
                onClick={() => {
                  if (activeTab === 'songs' && viewMode === 'categories' && currentCategoryTab !== null) {
                    setCurrentCategoryTab(null);
                    setCategorySectionSearchTerm('');
                  } else if (viewMode === 'songs') {
                    setViewMode('categories');
                  } else if (viewMode === 'edit-song') {
                    handleCancelEdit();
                  } else if (viewMode === 'edit-playlist') {
                    setViewMode('playlist-list');
                  } else if (viewMode === 'view-playlist') {
                    setViewMode('playlist-list');
                  }
                }}
                className="p-1 -ml-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all cursor-pointer"
                title="Voltar"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <button 
              onClick={() => {
                setActiveTab('songs');
                setViewMode('categories');
                setCurrentCategoryTab(null);
                setCategorySectionSearchTerm('');
              }}
              className="shrink-0 bg-emerald-950 rounded-xl overflow-hidden shadow-2xs border border-emerald-400/60 hover:border-emerald-500 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center"
              title="Ir para o Menu Principal"
            >
              <Logo className="w-9 h-9 sm:w-10 sm:h-10" />
            </button>
          </div>

          {/* Centered Sophisticated Title with Lines */}
          <div className="flex-grow flex items-center justify-center gap-1.5 sm:gap-2 max-w-[65%]">
            <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-orange-300 to-orange-500 opacity-60" />
            <div className="flex items-center gap-1 shrink-0">
              <img 
                src={ourLadyImg} 
                alt="Nossa Senhora" 
                className="w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-full object-cover border border-amber-300/80 shadow-2xs shrink-0" 
                referrerPolicy="no-referrer"
              />
              <h1 className="font-opensans font-extrabold text-xs sm:text-[15px] text-orange-850 uppercase tracking-widest whitespace-nowrap text-center">
                catoliCifras
              </h1>
              <img 
                src={ourLadyImg} 
                alt="Nossa Senhora" 
                className="w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-full object-cover border border-amber-300/80 shadow-2xs shrink-0" 
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-orange-300 to-orange-500 opacity-60" />
          </div>

          {/* Right section: Offline Indicator + Logout */}
          <div className="flex-1 flex items-center justify-end gap-1.5">
            <OfflineIndicator />
            <button 
              onClick={handleLogout}
              className="p-1.5 -mr-1 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-full transition-all"
              title="Sair"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Sophisticated Divisor Stripe */}
        <div className="h-[1px] bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-70" />

        {/* Bottom layer: Profile information */}
        <div className="bg-orange-50/20 px-3 py-1 border-t border-orange-100/30 flex items-center justify-center gap-2">
          <div className="flex items-center gap-2 max-w-full text-zinc-900">
            {/* Foto (Avatar upload) */}
            <label className={`relative group shrink-0 ${userIdentifier === 'Público' ? 'pointer-events-none' : 'cursor-pointer'}`} title={userIdentifier === 'Público' ? 'Perfil Público (Visitante)' : 'Mudar foto de perfil'}>
              {userIdentifier !== 'Público' && (
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*"
                  onChange={handleProfilePicUpload}
                />
              )}
              <div className="w-6 h-6 rounded-full bg-orange-100 border border-orange-200 shadow-2xs flex items-center justify-center overflow-hidden transition-all group-hover:border-orange-500 group-active:scale-95">
                {userProfilePic && userIdentifier !== 'Público' ? (
                  <img src={userProfilePic} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className={`${userIdentifier === 'Público' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-600'} w-full h-full flex items-center justify-center font-bold text-[11px]`}>
                    {userIdentifier?.charAt(0).toUpperCase()}
                  </div>
                )}
                {userIdentifier !== 'Público' && (
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Plus className="w-3 h-3 text-white" />
                  </div>
                )}
              </div>
            </label>

            {/* Micro divisor line */}
            <div className="h-3 w-[1px] bg-orange-250" />

            {/* Nome e Local */}
            <div className="flex items-center gap-1.5 min-w-0">
              {/* Nome */}
              <span className={`font-extrabold text-[10.5px] sm:text-xs tracking-tight truncate max-w-[125px] uppercase ${userIdentifier === 'Público' ? 'text-emerald-700' : 'text-zinc-800'}`}>
                {userIdentifier || 'catoliCifras'}
              </span>
              {userIdentifier === 'Público' && (
                <span className="text-[7.5px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.2 rounded-md border border-emerald-200/55 shrink-0 uppercase tracking-widest hidden xs:inline-block">
                  Visitante
                </span>
              )}

              {/* Bullet divider */}
              <span className="text-orange-300 text-[9px] font-black shrink-0">•</span>

              {/* Local (Current section) */}
              <span className="text-[9.5px] font-black text-orange-700 uppercase tracking-wider bg-orange-100/60 px-1.5 py-0.2 rounded-md border border-orange-200/50 truncate max-w-[140px] sm:max-w-[200px]">
                {activeTab === 'liturgia' ? 'Liturgia Diária' :
                 activeTab === 'video_aulas' ? 'Vídeo Aulas' :
                 activeTab === 'events_panel' ? 'Painel de Eventos' :
                 viewMode === 'categories' ? (currentCategoryTab === 'missa' ? 'Cifras para Missa' : currentCategoryTab === 'grupo' ? 'Grupo de Oração' : 'Menu Principal') :
                 viewMode === 'playlist-list' ? 'Playlists' :
                 viewMode === 'songs' ? selectedCategory : 
                 viewMode === 'edit-song' ? (editingSong?.id ? 'Editar Cifra' : 'Nova Cifra') :
                 viewMode === 'edit-playlist' ? (editingPlaylist?.id ? 'Editar Playlist' : 'Nova Playlist') :
                 viewMode === 'view-playlist' ? selectedPlaylist?.title : 
                 viewMode === 'manage-users' ? 'Gerenciar Usuários' : ''}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto pb-28">
        <AnimatePresence mode="wait">
          {/* CATEGORIES TAB: Categories View */}
          {activeTab === 'songs' && viewMode === 'categories' && (
            <motion.div 
              key="categories"
              initial={{ opacity: 0, x: -25 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -25 }}
              className="p-4"
            >
              {currentCategoryTab === null ? (
                /* Main Menu Dashboard */
                <div className="flex flex-col gap-4">
                  {/* Category Directory Selection Cards */}
                  <div className="grid grid-cols-2 gap-3">
                    {/* Option 1: Cifras para Missa */}
                    <button
                      onClick={() => {
                        setCategorySectionSearchTerm('');
                        setCurrentCategoryTab('missa');
                      }}
                      className="bg-gradient-to-br from-white to-orange-50/10 p-3.5 rounded-2xl border-2 border-orange-500 flex flex-col items-start gap-2.5 hover:shadow-lg hover:-translate-y-0.5 transition-all group active:scale-95 text-left relative overflow-hidden shadow-xs cursor-pointer"
                    >
                      <div className="absolute -right-1 -bottom-1 opacity-5 pointer-events-none transform scale-110">
                        <Church className="w-16 h-16 text-orange-600" />
                      </div>
                      <div className="bg-orange-600 text-white p-2.5 rounded-xl group-hover:scale-105 transition-transform shadow-md shadow-orange-500/20 shrink-0">
                        <Church className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold text-orange-950 text-xs sm:text-sm tracking-tight uppercase leading-tight">Cifras para Missa</p>
                        <p className="text-[10px] text-gray-400 font-bold mt-1 leading-snug">
                          Entrada, Comunhão, etc.
                        </p>
                        <span className="inline-block mt-2 text-[9px] bg-orange-100 text-orange-700 font-black px-2 py-0.5 rounded-lg uppercase tracking-wider">
                          {songs.filter(s => CATEGORIES_MISSA.includes(s.category)).length} Cifras
                        </span>
                      </div>
                    </button>

                    {/* Option 2: Grupo de Oração */}
                    <button
                      onClick={() => {
                        setCategorySectionSearchTerm('');
                        setCurrentCategoryTab('grupo');
                      }}
                      className="bg-gradient-to-br from-white to-orange-50/10 p-3.5 rounded-2xl border-2 border-orange-500 flex flex-col items-start gap-2.5 hover:shadow-lg hover:-translate-y-0.5 transition-all group active:scale-95 text-left relative overflow-hidden shadow-xs cursor-pointer"
                    >
                      <div className="absolute -right-1 -bottom-1 opacity-5 pointer-events-none transform scale-110">
                        <Users className="w-16 h-16 text-orange-600" />
                      </div>
                      <div className="bg-orange-600 text-white p-2.5 rounded-xl group-hover:scale-105 transition-transform shadow-md shadow-orange-500/20 shrink-0">
                        <Users className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold text-orange-950 text-xs sm:text-sm tracking-tight uppercase leading-tight">Grupo de Oração</p>
                        <p className="text-[10px] text-gray-400 font-bold mt-1 leading-snug">
                          Reflexão, Louvores, etc.
                        </p>
                        <span className="inline-block mt-2 text-[9px] bg-orange-100 text-orange-700 font-black px-2 py-0.5 rounded-lg uppercase tracking-wider">
                          {songs.filter(s => CATEGORIES_GRUPO.includes(s.category)).length} Cifras
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Visitor Counter Widget (Contador de Visitantes - Compacto) */}
                  <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 rounded-xl px-3 py-2 text-white shadow-xs border border-orange-400/40">
                    <div className="flex items-center justify-between gap-2">
                      {/* Left side: Icon + Title */}
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1.5 bg-white/20 backdrop-blur-md rounded-lg text-white shrink-0">
                          <Eye className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="font-extrabold text-xs uppercase tracking-wide text-white truncate">
                            Visitantes
                          </span>
                          <span className="flex h-1.5 w-1.5 relative shrink-0" title="Tempo real">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300"></span>
                          </span>
                        </div>
                      </div>

                      {/* Right side: Stats */}
                      <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                        {/* Total Acessos */}
                        <div className="bg-white/15 backdrop-blur-md px-2 py-0.5 rounded-lg border border-white/20 flex items-center gap-1">
                          <span className="text-orange-100 font-bold uppercase text-[9px]">Acessos:</span>
                          <span className="font-black text-xs text-white font-mono">{visits.length || 1}</span>
                        </div>

                        {/* Online Agora */}
                        <div className="bg-emerald-900/40 backdrop-blur-md px-2 py-0.5 rounded-lg border border-emerald-400/30 flex items-center gap-1">
                          <span className="text-emerald-200 font-bold uppercase text-[9px]">Online:</span>
                          <span className="font-black text-xs text-emerald-300 font-mono">{onlineCount}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Instagram Slide Carousel on Main Page (@paroquia_nsluz) */}
                  <div className="bg-white border border-orange-100 rounded-3xl p-2 sm:p-3 shadow-xs">
                    <div className="flex items-center justify-between gap-2 mb-2 px-2 pb-2 border-b border-orange-50">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1.5 bg-orange-100 text-orange-600 rounded-xl shrink-0">
                          <Instagram className="w-4 h-4 font-bold" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-orange-950 text-xs sm:text-sm uppercase tracking-tight leading-none truncate">
                            {instagramProfile?.fullName || 'Paróquia Nossa Senhora da Luz'}
                          </h3>
                          <p className="text-[9px] text-gray-400 font-bold uppercase mt-0.5 truncate">
                            @{instagramProfile?.username || 'paroquia_nsluz'} • Últimas fotos do Instagram
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => fetchInstagramFeed(true)}
                          disabled={instagramLoading}
                          className="p-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-600 transition-colors disabled:opacity-50 cursor-pointer"
                          title="Atualizar fotos do Instagram"
                          aria-label="Atualizar fotos do Instagram"
                        >
                          {instagramLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <a
                          href={instagramProfile?.profileUrl || 'https://www.instagram.com/paroquia_nsluz/'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 transition-colors"
                          title="Abrir @paroquia_nsluz no Instagram"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    {slidePhotos.length > 0 ? (
                      <div className="relative w-full h-56 sm:h-72 md:h-80 lg:h-[380px] xl:h-[420px] rounded-xl overflow-hidden shadow-inner border border-orange-200 bg-neutral-950">
                        <AnimatePresence mode="popLayout" initial={false}>
                          {slidePhotos.map((photo, index) => {
                            if (index !== activePhotoSlide) return null;
                            return (
                              <motion.div
                                key={photo.id}
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 1.02 }}
                                transition={{ duration: 0.4 }}
                                className="absolute inset-0 w-full h-full cursor-pointer group outline-none flex items-center justify-center overflow-hidden"
                                onClick={() => {
                                  setLightboxPhotos(slidePhotos);
                                  setLightboxIndex(index);
                                }}
                              >
                                {photo.url ? (
                                  <>
                                    {/* Imagem de fundo desfocada para preencher as laterais e evitar cortes brutos */}
                                    <img 
                                      src={photo.url} 
                                      alt="" 
                                      className="absolute inset-0 w-full h-full object-cover blur-lg opacity-45 scale-110 select-none pointer-events-none"
                                      referrerPolicy="no-referrer"
                                    />
                                    {/* Imagem principal centralizada sem nenhum tipo de corte */}
                                    <img 
                                      src={photo.url} 
                                      className="relative w-full h-full object-contain z-10 transition-transform duration-500 group-hover:scale-101" 
                                      alt={photo.description || "Publicação do Instagram @paroquia_nsluz"} 
                                      referrerPolicy="no-referrer"
                                    />
                                    {photo.isVideo && (
                                      <div className="absolute top-3 left-3 z-20 bg-black/70 backdrop-blur-xs text-white px-2.5 py-1 rounded-full flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider">
                                        <PlayCircle className="w-3.5 h-3.5 text-orange-400" />
                                        Vídeo
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  <div className="absolute inset-0 bg-gradient-to-br from-orange-500 via-amber-500 to-yellow-500 flex flex-col justify-center items-center p-6 text-center select-none">
                                    <Instagram className="w-14 h-14 text-white/90 animate-pulse mb-3" />
                                    <span className="text-white/90 text-[10px] font-bold tracking-wider uppercase">@paroquia_nsluz</span>
                                  </div>
                                )}
                                {(photo.description || photo.date) && (
                                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 pt-10 flex flex-col justify-end z-20">
                                    {photo.date && (
                                      <span className="text-[9px] font-black text-orange-300 uppercase tracking-widest mb-0.5">
                                        {formatPhotoDate(photo.date)} • @paroquia_nsluz
                                      </span>
                                    )}
                                    {photo.description && (
                                      <p className="font-extrabold text-xs sm:text-sm text-white leading-tight line-clamp-2 max-w-[85%] drop-shadow-xs">
                                        {photo.description}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>

                        {/* Arrows */}
                        {slidePhotos.length > 1 && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActivePhotoSlide((prev) => (prev - 1 + slidePhotos.length) % slidePhotos.length);
                              }}
                              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/45 hover:bg-orange-600 rounded-full text-white backdrop-blur-xs transition-colors cursor-pointer z-20"
                              aria-label="Foto anterior"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActivePhotoSlide((prev) => (prev + 1) % slidePhotos.length);
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/45 hover:bg-orange-600 rounded-full text-white backdrop-blur-xs transition-colors cursor-pointer z-20"
                              aria-label="Próxima foto"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </>
                        )}

                        {/* Indicators dots */}
                        {slidePhotos.length > 1 && (
                          <div className="absolute bottom-3 right-4 flex gap-1 z-20">
                            {slidePhotos.map((_, i) => (
                              <button
                                key={i}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActivePhotoSlide(i);
                                }}
                                className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${
                                  i === activePhotoSlide ? 'bg-orange-600 w-3' : 'bg-white/50 hover:bg-white'
                                }`}
                                aria-label={`Slide ${i + 1}`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    ) : instagramLoading ? (
                      <div className="text-center py-12 flex flex-col items-center gap-2.5 bg-orange-50/40 border border-orange-100 rounded-2xl">
                        <Loader2 className="w-7 h-7 text-orange-600 animate-spin" />
                        <p className="text-xs text-orange-900 font-bold">Buscando últimas fotos de @paroquia_nsluz...</p>
                      </div>
                    ) : (
                      <div className="text-center py-8 px-4 flex flex-col items-center gap-2.5 bg-orange-50/20 border border-dashed border-orange-200 rounded-2xl">
                        <Instagram className="w-8 h-8 text-orange-400" />
                        <p className="text-xs text-gray-600 font-bold">
                          {instagramError || 'Nenhuma publicação carregada do Instagram ainda.'}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap justify-center">
                          <button
                            type="button"
                            onClick={() => fetchInstagramFeed(true)}
                            className="px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold cursor-pointer transition-colors"
                          >
                            Tentar novamente
                          </button>
                          <a
                            href="https://www.instagram.com/paroquia_nsluz/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-1.5 rounded-xl bg-white border border-orange-200 text-orange-700 text-xs font-extrabold flex items-center gap-1"
                          >
                            Abrir @paroquia_nsluz
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Mural de Notícias */}
                  <div className="mt-2.5">
                    {/* Mural de Notícias (Novas Músicas) */}
                    <div className="bg-white border border-orange-100 rounded-2xl p-4 shadow-xs relative overflow-hidden animate-none">
                      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-orange-100">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-orange-100 text-orange-600 rounded-lg">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-black text-orange-600 text-xs uppercase tracking-widest leading-none">Novas Músicas</h3>
                            <p className="text-[8px] text-gray-400 font-bold uppercase mt-0.5">Últimas adições à comunidade</p>
                          </div>
                        </div>
                        <button
                          onClick={() => setMuralSongsExpanded(!muralSongsExpanded)}
                          className="p-1 hover:bg-orange-50 active:bg-orange-100 rounded-lg text-orange-600 transition-colors flex items-center justify-center shrink-0 cursor-pointer animate-none"
                          aria-label="Alternar exibição de novas músicas"
                        >
                          {muralSongsExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {muralSongsExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            {newSongsLast48h.length === 0 ? (
                              <p className="text-xs text-gray-400 italic text-center py-6">Nenhuma música nova adicionada nas últimas 48h.</p>
                            ) : (
                              <div className="flex flex-col gap-2.5 pt-1">
                                {newSongsLast48h.slice(0, 4).map(song => (
                                  <div
                                    key={song.id}
                                    onClick={() => setViewingSong(song)}
                                    className="flex items-center justify-between p-2.5 rounded-2xl hover:bg-orange-50/40 cursor-pointer border border-dashed border-orange-100 hover:border-orange-200 transition-all"
                                  >
                                    <div className="min-w-0 flex-1 flex items-center gap-2.5 pr-2">
                                      <div className="shrink-0 text-orange-600 bg-orange-50 p-2 rounded-xl">
                                        {getCategoryIcon(song.category, "w-4 h-4")}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="font-extrabold text-sm text-gray-900 truncate tracking-tight">{song.title}</p>
                                        <p className="text-[9px] text-orange-600 font-black uppercase tracking-wider mt-0.5">{song.category}</p>
                                      </div>
                                    </div>
                                    <span className="text-[9px] bg-orange-100 text-orange-700 px-2.5 py-1 rounded-xl font-extrabold uppercase tracking-widest shrink-0 cursor-pointer">
                                      Abrir
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              ) : (
                /* Subcategory View (Inside Missa or Grupo) */
                <div className="flex flex-col gap-4">
                  {/* Category list tag context */}
                  <div className="bg-orange-50/50 rounded-2xl p-4 border border-orange-100 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-black text-orange-950 uppercase tracking-widest">
                        {currentCategoryTab === 'missa' ? 'Celebração de Missa' : 'Encontro de Louvor'}
                      </p>
                      <p className="text-[10px] text-gray-400 font-bold mt-0.5">
                        {currentCategoryTab === 'missa' ? 'Cifras canônicas e cantos rituais ordinários' : 'Músicas para rebanho, oração e louvores'}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setCurrentCategoryTab(null);
                        setCategorySectionSearchTerm('');
                      }}
                      className="px-3 py-1.5 bg-white border border-orange-200 hover:border-orange-300 rounded-xl text-[10px] font-black text-orange-700 shadow-sm uppercase tracking-wider cursor-pointer"
                    >
                      Voltar
                    </button>
                  </div>

                  {/* Lyrics & Word Search Box inside Missa / Grupo de Oração */}
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-500 w-5 h-5" />
                    <input
                      type="text"
                      value={categorySectionSearchTerm}
                      onChange={(e) => setCategorySectionSearchTerm(e.target.value)}
                      placeholder={
                        currentCategoryTab === 'missa'
                          ? 'Localizar cifra por trecho da letra ou palavras...'
                          : 'Localizar cifra por trecho da letra ou palavras...'
                      }
                      className="w-full bg-white border-2 border-orange-200 focus:border-orange-500 rounded-2xl py-3 pl-12 pr-10 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-4 focus:ring-orange-500/10 transition-all shadow-xs"
                    />
                    {categorySectionSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setCategorySectionSearchTerm('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-orange-600 rounded-full hover:bg-orange-50 transition-colors cursor-pointer"
                        aria-label="Limpar busca"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {categorySectionSearchTerm.trim() ? (
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] font-black uppercase tracking-wider text-orange-700">
                          {categorySectionMatchedSongs.length}{' '}
                          {categorySectionMatchedSongs.length === 1 ? 'cifra encontrada' : 'cifras encontradas'}
                        </span>
                      </div>

                      {categorySectionMatchedSongs.length > 0 ? (
                        <div className="flex flex-col gap-2.5">
                          {categorySectionMatchedSongs.map(song => {
                            const snippet = getMatchingLyricSnippet(song, categorySectionSearchTerm);
                            return (
                              <div
                                key={song.id}
                                className="bg-white p-4 rounded-xl border border-orange-200 flex items-center justify-between group active:bg-gray-50"
                              >
                                <div
                                  onClick={() => setViewingSong(song)}
                                  className="flex-1 cursor-pointer overflow-hidden flex items-center gap-3"
                                >
                                  <div className="shrink-0 text-orange-700 bg-orange-50 p-2 rounded-lg">
                                    {getCategoryIcon(song.category, "w-4 h-4")}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className="font-bold text-gray-900 truncate">{song.title}</h3>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-xs text-orange-600 font-bold uppercase tracking-wider">
                                        {song.category}
                                      </span>
                                      {song.ownerId && (
                                        <>
                                          <span className="text-gray-300 text-[10px]">•</span>
                                          <span className="text-[10px] text-gray-400 font-semibold lowercase bg-gray-100 px-1.5 py-0.5 rounded">
                                            by {song.ownerId}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                    {snippet && (
                                      <p className="text-xs text-gray-500 italic truncate mt-1">
                                        "{snippet}"
                                      </p>
                                    )}
                                  </div>
                                </div>
                                {userRole === 'admin' && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setPlaylistPickerSong(song);
                                        setPlaylistPickerSearch('');
                                        setNewQuickPlaylistTitle('');
                                        setPlaylistPickerFeedback(null);
                                      }}
                                      title="Adicionar à playlist"
                                      aria-label="Adicionar à playlist"
                                      className="p-2 text-gray-400 hover:text-orange-600 transition-colors cursor-pointer"
                                    >
                                      <ListPlus className="w-5 h-5" />
                                    </button>
                                    {(isMasterAdmin || song.ownerId === userIdentifier) && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setEditingSong(song);
                                            setViewMode('edit-song');
                                          }}
                                          title="Editar cifra"
                                          aria-label="Editar cifra"
                                          className="p-2 text-gray-400 hover:text-orange-600 transition-colors cursor-pointer"
                                        >
                                          <Edit2 className="w-5 h-5" />
                                        </button>
                                        {deletingId === song.id ? (
                                          <div className="flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setDeletingId(null);
                                              }}
                                              className="px-2 py-1 text-xs font-bold text-gray-500 bg-gray-100 rounded-lg"
                                            >
                                              Não
                                            </button>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteSong(song.id);
                                              }}
                                              className="px-2 py-1 text-xs font-bold text-white bg-orange-600 rounded-lg shadow-sm"
                                            >
                                              Sim
                                            </button>
                                          </div>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              setDeletingId(song.id);
                                            }}
                                            title="Excluir cifra"
                                            aria-label="Excluir cifra"
                                            className="p-2 text-gray-400 hover:text-orange-600 transition-colors z-10 cursor-pointer"
                                          >
                                            <Trash2 className="w-5 h-5" />
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="py-12 flex flex-col items-center justify-center text-center opacity-50">
                          <Music className="w-12 h-12 mb-3 text-orange-400" />
                          <p className="text-sm font-bold text-gray-600">
                            Nenhuma cifra encontrada com esse trecho ou palavra
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {(currentCategoryTab === 'missa' ? CATEGORIES_MISSA : CATEGORIES_GRUPO).map(category => (
                        <button
                          key={category}
                          onClick={() => {
                            setSelectedCategory(category);
                            setViewMode('songs');
                          }}
                          className="bg-white p-3.5 rounded-2xl border-2 border-orange-500 flex flex-col items-start gap-2.5 hover:shadow-lg hover:-translate-y-0.5 transition-all group active:scale-95 relative overflow-hidden text-left cursor-pointer"
                        >
                          <div className="absolute top-0 right-0 p-2 opacity-10 pointer-events-none transform translate-x-2 -translate-y-2">
                            {getCategoryIcon(category, "w-12 h-12 text-orange-600")}
                          </div>
                          <div className="bg-orange-100 text-orange-600 p-1.5 rounded-lg group-hover:bg-orange-200 transition-colors backdrop-blur-sm border border-orange-200">
                            {getCategoryIcon(category, "w-4 h-4")}
                          </div>
                          <div className="text-left">
                            <span className="block font-bold text-orange-950 text-sm leading-tight drop-shadow-sm">{category}</span>
                            <span className="text-[9px] text-orange-600 font-bold uppercase tracking-wider">
                              {songs.filter(s => s.category === category).length} CIFRAS
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* CATEGORIES TAB: Songs in Category */}
          {activeTab === 'songs' && viewMode === 'songs' && (
            <motion.div 
              key="songs"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="p-4 flex flex-col gap-4"
            >
              {/* Ferramenta exclusiva da categoria Salmos: Localizar Salmos no YouTube */}
              {selectedCategory === 'Salmos' && (
                <div className="bg-white border-2 border-red-200 rounded-2xl p-4 shadow-xs flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-red-50 text-red-600 rounded-xl border border-red-100 shrink-0">
                        <Youtube className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-xs sm:text-sm text-zinc-900 uppercase tracking-wide">
                          Localizar Salmos no YouTube
                        </h3>
                        <p className="text-[11px] text-gray-500 font-bold">
                          Digite a "Melodia do Salmo 100" número do dia referente
                        </p>
                      </div>
                    </div>
                    {(salmoYoutubeResults.length > 0 || salmoYoutubeSearched || activeSalmoYoutubeVideo) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSalmoYoutubeResults([]);
                          setSalmoYoutubeSearched(false);
                          setSalmoYoutubeError(null);
                          setActiveSalmoYoutubeVideo(null);
                        }}
                        className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-gray-500 hover:text-red-600 bg-gray-100 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      >
                        Limpar Busca
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleSearchSalmosYoutube} className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Youtube className="w-4 h-4 text-red-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={salmoYoutubeQuery}
                        onChange={(e) => setSalmoYoutubeQuery(e.target.value)}
                        placeholder="Ex: Melodia do Salmo 101"
                        className="w-full bg-red-50/30 border border-red-200 rounded-xl pl-10 pr-8 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 text-zinc-900 placeholder:text-gray-400"
                      />
                      {salmoYoutubeQuery && (
                        <button
                          type="button"
                          onClick={() => setSalmoYoutubeQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                          title="Limpar texto"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={salmoYoutubeLoading}
                      className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-extrabold text-xs uppercase tracking-wider shadow-sm active:scale-95 transition-all disabled:opacity-60 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    >
                      <Search className="w-4 h-4" />
                      <span>{salmoYoutubeLoading ? 'Localizando...' : 'Localizar no YouTube'}</span>
                    </button>
                  </form>

                  {salmoYoutubeError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-xl text-xs font-bold">
                      {salmoYoutubeError}
                    </div>
                  )}

                  {/* Player inline do Salmo selecionado */}
                  {activeSalmoYoutubeVideo && (
                    <div className="bg-zinc-950 rounded-2xl overflow-hidden border border-red-500/70 shadow-md">
                      <div className="px-3.5 py-2.5 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-white truncate">
                            {activeSalmoYoutubeVideo.title}
                          </p>
                          <p className="text-[10px] text-zinc-400 font-semibold truncate">
                            {activeSalmoYoutubeVideo.channel}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={activeSalmoYoutubeVideo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg transition-colors"
                            title="Abrir no YouTube"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setActiveSalmoYoutubeVideo(null)}
                            className="p-1.5 bg-zinc-800 hover:bg-red-600 text-zinc-200 hover:text-white rounded-lg transition-colors cursor-pointer"
                            title="Fechar Player"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="aspect-video w-full bg-black">
                        <iframe
                          key={activeSalmoYoutubeVideo.id}
                          src={`https://www.youtube.com/embed/${activeSalmoYoutubeVideo.id}?autoplay=1`}
                          title={activeSalmoYoutubeVideo.title}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      </div>
                    </div>
                  )}

                  {/* Resultados do YouTube */}
                  {salmoYoutubeSearched && salmoYoutubeResults.length === 0 && !salmoYoutubeLoading && (
                    <p className="text-xs text-gray-500 text-center py-3 font-medium">
                      Nenhum vídeo encontrado no YouTube para "{salmoYoutubeQuery}". Tente outras palavras.
                    </p>
                  )}

                  {salmoYoutubeResults.length > 0 && (
                    <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
                      {salmoYoutubeResults.map((video) => {
                        const isPlaying = activeSalmoYoutubeVideo?.id === video.id;
                        return (
                          <div
                            key={video.id}
                            onClick={() => setActiveSalmoYoutubeVideo(video)}
                            className={`flex items-center gap-3 p-2 rounded-xl border transition-all cursor-pointer ${
                              isPlaying
                                ? 'bg-red-50/70 border-red-400'
                                : 'bg-gray-50/70 hover:bg-red-50/40 border-gray-200 hover:border-red-300'
                            }`}
                          >
                            <div className="relative w-24 sm:w-28 aspect-video rounded-lg overflow-hidden bg-zinc-900 shrink-0">
                              <img
                                src={video.thumbnail}
                                alt={video.title}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                                <Play className="w-4 h-4 text-white fill-current" />
                              </div>
                              {video.duration && (
                                <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] font-bold px-1 rounded">
                                  {video.duration}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-extrabold text-zinc-900 line-clamp-2 leading-snug">
                                {video.title}
                              </p>
                              <p className="text-[10px] text-gray-500 font-semibold truncate mt-0.5">
                                {video.channel}{video.views ? ` • ${video.views}` : ''}
                              </p>
                            </div>

                            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                              {userRole === 'admin' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSong({
                                      title: video.title,
                                      category: 'Salmos',
                                      youtubeUrl: video.url,
                                      content: '',
                                    });
                                    setViewMode('edit-song');
                                  }}
                                  className="px-2 py-1.5 bg-orange-100 hover:bg-orange-200 text-orange-800 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer"
                                  title="Usar este vídeo em uma nova cifra de Salmo"
                                >
                                  Cifra
                                </button>
                              )}
                              <a
                                href={video.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Abrir no YouTube"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input 
                  type="text" 
                  placeholder="Buscar por título, trecho da letra ou palavras..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white border border-orange-200 rounded-xl py-3 pl-12 pr-10 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-shadow"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-orange-600 rounded-full hover:bg-orange-50 transition-colors cursor-pointer"
                    aria-label="Limpar busca"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {filteredSongs.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {filteredSongs.map(song => {
                    const lyricSnippet = searchTerm.trim() ? getMatchingLyricSnippet(song, searchTerm) : null;
                    return (
                    <div 
                      key={song.id}
                      className="bg-white p-4 rounded-xl border border-orange-200 flex items-center justify-between group active:bg-gray-50"
                    >
                      <div 
                        onClick={() => setViewingSong(song)}
                        className="flex-1 cursor-pointer overflow-hidden flex items-center gap-3"
                      >
                        <div className="shrink-0 text-orange-700 bg-orange-50 p-2 rounded-lg">
                          {getCategoryIcon(song.category, "w-4 h-4")}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-gray-900 truncate">{song.title}</h3>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">
                              {song.category}
                            </span>
                            {song.ownerId && (
                              <>
                                <span className="text-gray-300 text-[10px]">•</span>
                                <span className="text-[10px] text-gray-400 font-semibold lowercase bg-gray-100 px-1.5 py-0.5 rounded">
                                  by {song.ownerId}
                                </span>
                              </>
                            )}
                          </div>
                          {lyricSnippet && (
                            <p className="text-xs text-gray-500 italic truncate mt-1">
                              "{lyricSnippet}"
                            </p>
                          )}
                        </div>
                      </div>
                      {userRole === 'admin' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setPlaylistPickerSong(song);
                              setPlaylistPickerSearch('');
                              setNewQuickPlaylistTitle('');
                              setPlaylistPickerFeedback(null);
                            }}
                            title="Adicionar à playlist"
                            aria-label="Adicionar à playlist"
                            className="p-2 text-gray-400 hover:text-orange-600 transition-colors cursor-pointer"
                          >
                            <ListPlus className="w-5 h-5" />
                          </button>
                          {(isMasterAdmin || song.ownerId === userIdentifier) && (
                            <>
                              <button 
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingSong(song);
                                  setViewMode('edit-song');
                                }}
                                title="Editar cifra"
                                aria-label="Editar cifra"
                                className="p-2 text-gray-400 hover:text-orange-600 transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-5 h-5" />
                              </button>
                              {deletingId === song.id ? (
                                <div className="flex items-center gap-1">
                                  <button 
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeletingId(null);
                                    }}
                                    className="px-2 py-1 text-xs font-bold text-gray-500 bg-gray-100 rounded-lg"
                                  >
                                    Não
                                  </button>
                                  <button 
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteSong(song.id);
                                    }}
                                    className="px-2 py-1 text-xs font-bold text-white bg-orange-600 rounded-lg shadow-sm"
                                  >
                                    Sim
                                  </button>
                                </div>
                              ) : (
                                <button 
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setDeletingId(song.id);
                                  }}
                                  title="Excluir cifra"
                                  aria-label="Excluir cifra"
                                  className="p-2 text-gray-400 hover:text-orange-600 transition-colors z-10 cursor-pointer"
                                >
                                  <Trash2 className="w-5 h-5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-20 flex flex-col items-center justify-center text-center opacity-40">
                  <Music className="w-16 h-16 mb-4" />
                  <p className="text-lg font-medium">Nenhuma cifra encontrada</p>
                </div>
              )}
            </motion.div>
          )}

          {/* EDIT SONG FORM */}
          {viewMode === 'edit-song' && (
            <motion.div 
              key="edit-song"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="p-4"
            >
              <form onSubmit={handleCreateOrUpdateSong} className="flex flex-col gap-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 uppercase tracking-wider mb-2">Título da Música</label>
                    <input 
                      type="text" 
                      required
                      value={editingSong?.title || ''}
                      onChange={e => setEditingSong({...editingSong, title: e.target.value})}
                      placeholder="Título da música"
                      className="w-full bg-white border border-realorange-250 rounded-xl px-4 py-3 focus:ring-2 focus:ring-realorange-500 outline-none text-zinc-900 placeholder:text-gray-405"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 uppercase tracking-wider mb-2">Artista (Opcional)</label>
                    <input 
                      type="text" 
                      value={editingSong?.artist || ''}
                      onChange={e => setEditingSong({...editingSong, artist: e.target.value})}
                      placeholder="Nome do artista ou banda"
                      className="w-full bg-white border border-realorange-250 rounded-xl px-4 py-3 focus:ring-2 focus:ring-realorange-500 outline-none text-zinc-900 placeholder:text-gray-405"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-bold text-gray-700 uppercase tracking-wider">Categoria</label>
                    <button 
                      type="button"
                      onClick={() => {
                        const query = `${editingSong?.title || ''} ${editingSong?.artist || ''} cifra`.trim();
                        if (query.length > 5) {
                          window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
                        } else {
                          alert('Por favor, digite o título da música para pesquisar.');
                        }
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-realorange-50 text-realorange-600 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-realorange-100 transition-colors border border-realorange-200 shadow-xs cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" />
                      Procurar Cifra no Google
                    </button>
                  </div>
                  <select 
                    value={editingSong?.category || selectedCategory || 'Comum'}
                    onChange={e => setEditingSong({...editingSong, category: e.target.value as Category})}
                    className="w-full bg-white border border-realorange-250 rounded-xl px-4 py-3 focus:ring-2 focus:ring-realorange-500 outline-none appearance-none cursor-pointer"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2 gap-2">
                    <label className="block text-sm font-bold text-gray-700 uppercase tracking-wider">Link do YouTube (Opcional)</label>
                    <button
                      type="button"
                      disabled={searchingSongYoutube}
                      onClick={async () => {
                        const title = editingSong?.title?.trim() || '';
                        if (!title) {
                          setSongYoutubeSearchMsg('Digite o título da música antes de buscar no YouTube.');
                          return;
                        }
                        setSongYoutubeSearchMsg(null);
                        setSearchingSongYoutube(true);
                        try {
                          const match = await findYoutubeVideoForSong({
                            title,
                            artist: editingSong?.artist,
                            category: editingSong?.category || selectedCategory || undefined
                          });
                          if (match?.url) {
                            setEditingSong((prev) => prev ? { ...prev, youtubeUrl: match.url } : prev);
                            setSongYoutubeSearchMsg(`Vídeo localizado: ${match.title}`);
                          } else {
                            setSongYoutubeSearchMsg('Nenhum vídeo encontrado para esta cifra.');
                          }
                        } finally {
                          setSearchingSongYoutube(false);
                        }
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-red-100 transition-colors border border-red-200 shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {searchingSongYoutube ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Youtube className="w-3.5 h-3.5" />
                      )}
                      {searchingSongYoutube ? 'Buscando...' : 'Buscar no YouTube'}
                    </button>
                  </div>
                  <div className="relative">
                    <Youtube className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input 
                      type="text" 
                      value={editingSong?.youtubeUrl || ''}
                      onChange={e => {
                        setSongYoutubeSearchMsg(null);
                        setEditingSong({...editingSong, youtubeUrl: e.target.value});
                      }}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full bg-white border border-realorange-250 rounded-xl pl-12 pr-4 py-3 focus:ring-2 focus:ring-realorange-500 outline-none text-zinc-900 placeholder:text-gray-405"
                    />
                  </div>
                  {songYoutubeSearchMsg && (
                    <p className="mt-1.5 text-xs text-gray-500 font-medium">{songYoutubeSearchMsg}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-bold text-gray-700 uppercase tracking-wider">Conteúdo (Cifras e Letras)</label>
                  </div>

                  {/* Opções de Formatação */}
                  <div className="flex flex-wrap gap-2 p-2 bg-realorange-50/50 rounded-xl border border-realorange-100 shadow-xs mb-3">
                    {/* Alinhamento */}
                    <div className="flex gap-1 border-r border-realorange-200 pr-2">
                      <button 
                        type="button"
                        onClick={() => setEditingSong({...editingSong, textAlign: 'left'})}
                        className={`p-2 rounded-lg transition-all cursor-pointer ${editingSong?.textAlign === 'left' || !editingSong?.textAlign ? 'bg-realorange-600 text-white shadow-md' : 'bg-white text-gray-500 hover:bg-realorange-100'}`}
                        title="Alinhar à Esquerda"
                      >
                        <AlignLeft className="w-4 h-4" />
                      </button>
                      <button 
                        type="button"
                        onClick={() => setEditingSong({...editingSong, textAlign: 'center'})}
                        className={`p-2 rounded-lg transition-all cursor-pointer ${editingSong?.textAlign === 'center' ? 'bg-realorange-600 text-white shadow-md' : 'bg-white text-gray-500 hover:bg-realorange-100'}`}
                        title="Centralizar"
                      >
                        <AlignCenter className="w-4 h-4" />
                      </button>
                      <button 
                        type="button"
                        onClick={() => setEditingSong({...editingSong, textAlign: 'right'})}
                        className={`p-2 rounded-lg transition-all cursor-pointer ${editingSong?.textAlign === 'right' ? 'bg-realorange-600 text-white shadow-md' : 'bg-white text-gray-500 hover:bg-realorange-100'}`}
                        title="Alinhar à Direita"
                      >
                        <AlignRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Espaçamento Vertical */}
                    <div className="flex items-center gap-2 border-r border-realorange-200 pr-2">
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1 mb-0.5">
                          <ArrowUpDown className="w-2.5 h-2.5 text-realorange-400" />
                          <span className="text-[8px] font-black text-realorange-600">{(editingSong?.lineHeight || 1.5).toFixed(1)}</span>
                        </div>
                        <div className="flex gap-1">
                          <button 
                            type="button"
                            onClick={() => setEditingSong({...editingSong, lineHeight: Math.max(0.8, (editingSong?.lineHeight || 1.5) - 0.1)})} 
                            className="w-6 h-6 bg-white border border-realorange-200 rounded-md hover:bg-realorange-100 hover:text-realorange-600 transition-all flex items-center justify-center text-[10px] font-black shadow-2xs cursor-pointer"
                          >
                            -
                          </button>
                          <button 
                            type="button"
                            onClick={() => setEditingSong({...editingSong, lineHeight: Math.min(4, (editingSong?.lineHeight || 1.5) + 0.1)})} 
                            className="w-6 h-6 bg-white border border-realorange-200 rounded-md hover:bg-realorange-100 hover:text-realorange-600 transition-all flex items-center justify-center text-[10px] font-black shadow-2xs cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Espaçamento Horizontal */}
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1 mb-0.5">
                          <ArrowLeftRight className="w-2.5 h-2.5 text-realorange-400" />
                          <span className="text-[8px] font-black text-realorange-600">{editingSong?.letterSpacing || 0}px</span>
                        </div>
                        <div className="flex gap-1">
                          <button 
                            type="button"
                            onClick={() => setEditingSong({...editingSong, letterSpacing: Math.max(-2, (editingSong?.letterSpacing || 0) - 1)})} 
                            className="w-6 h-6 bg-white border border-realorange-200 rounded-md hover:bg-realorange-100 hover:text-realorange-600 transition-all flex items-center justify-center text-[10px] font-black shadow-2xs cursor-pointer"
                          >
                            -
                          </button>
                          <button 
                            type="button"
                            onClick={() => setEditingSong({...editingSong, letterSpacing: Math.min(10, (editingSong?.letterSpacing || 0) + 1)})} 
                            className="w-6 h-6 bg-white border border-realorange-200 rounded-md hover:bg-realorange-100 hover:text-realorange-600 transition-all flex items-center justify-center text-[10px] font-black shadow-2xs cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <textarea 
                      required
                      rows={15}
                      value={editingSong?.content || ''}
                      onChange={e => setEditingSong({...editingSong, content: e.target.value})}
                      placeholder="Cole aqui a cifra..."
                      className="w-full bg-realorange-50/20 border border-realorange-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-realorange-500 focus:border-realorange-500 outline-none font-mono text-sm sm:text-base text-gray-900 font-bold shadow-inner resize-y whitespace-pre-wrap"
                      style={{ 
                        lineHeight: editingSong?.lineHeight || 1.5, 
                        letterSpacing: `${editingSong?.letterSpacing || 0}px`,
                        textAlign: editingSong?.textAlign || 'left',
                        tabSize: 4,
                        MozTabSize: 4,
                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
                      }}
                    />
                    <p className="text-[11px] text-gray-500 font-medium mt-1">
                      💡 <strong>Dica de Paginação:</strong> Músicas muito extensas (com mais de 32 linhas) são divididas automaticamente em páginas sem recortar estrofes. Para forçar uma quebra de página manual e precisa, insira uma linha contendo apenas <code>---</code> ou <code>===</code>.
                    </p>
                  </div>
                </div>

                {/* Opção de Salvar Apenas Introdução e Cifra */}
                <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-3 flex items-center gap-3 shadow-2xs">
                  <input 
                    type="checkbox"
                    id="saveOnlyIntro"
                    checked={saveOnlyIntroAndChords}
                    onChange={e => setSaveOnlyIntroAndChords(e.target.checked)}
                    className="w-4 h-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded cursor-pointer shrink-0"
                  />
                  <label htmlFor="saveOnlyIntro" className="text-xs sm:text-sm font-extrabold text-amber-950 cursor-pointer select-none flex items-center gap-1.5">
                    <Scissors className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Salvar apenas a introdução e a cifra (remover letras longas ao salvar)</span>
                  </label>
                </div>

                <div className="flex gap-3 pt-1 pb-10">
                  <button 
                    type="button"
                    onClick={handleCancelEdit}
                    className="flex-1 bg-gray-100 text-gray-700 py-4 rounded-xl font-bold active:scale-95 transition-transform cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    disabled={saving}
                    className="flex-1 bg-realorange-600 text-white py-4 rounded-xl font-bold shadow-lg shadow-realorange-200 active:scale-95 transition-transform disabled:opacity-50 disabled:active:scale-100 cursor-pointer"
                  >
                    {saving ? 'Salvando...' : 'Salvar'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* PLAYLISTS TAB: Playlists List */}
          {activeTab === 'playlists' && viewMode === 'playlist-list' && (
            <motion.div 
              key="playlist-list"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="p-4 flex flex-col gap-4"
            >
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input 
                  type="text" 
                  placeholder="Buscar playlist..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white border border-orange-200 rounded-xl py-3 pl-12 pr-4 focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>

              {userRole === 'admin' && (
                <button
                  type="button"
                  onClick={() => setAutoMissaOpen(true)}
                  className="w-full bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white rounded-2xl px-4 py-3.5 shadow-md shadow-orange-200/80 flex items-center justify-between gap-3 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="text-left min-w-0">
                      <p className="text-sm sm:text-base font-extrabold leading-tight">
                        Nova Missa
                      </p>
                      <p className="text-[11px] text-orange-100 font-medium truncate">
                        Auto escala: Entrada, Ato penit., Glória, Salmo, Aleluia...
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-white/80 shrink-0" />
                </button>
              )}

              {filteredPlaylists.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {filteredPlaylists.map(playlist => (
                    <div 
                      key={playlist.id}
                      className="bg-white p-5 rounded-2xl border border-orange-200 flex items-center justify-between active:bg-gray-50"
                    >
                      <div 
                        onClick={() => {
                          setSelectedPlaylist(playlist);
                          setViewMode('view-playlist');
                        }}
                        className="flex-1 cursor-pointer"
                      >
                        <h3 className="font-bold text-gray-900 text-lg">{playlist.title}</h3>
                        <div className="flex items-center gap-2 mt-1 text-gray-400 text-sm">
                          <Music className="w-4 h-4" />
                          <span>{playlist.songIds.length} músicas</span>
                          {playlist.date && (
                            <>
                              <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                              <Calendar className="w-4 h-4" />
                              <span>{new Date(playlist.date).toLocaleDateString('pt-BR')}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {userRole === 'admin' && (isMasterAdmin || playlist.ownerId === userIdentifier) && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingPlaylist(playlist);
                              setPlaylistSongSearchTerm('');
                              setViewMode('edit-playlist');
                            }}
                            className="p-2 text-gray-400 hover:text-orange-600"
                          >
                            <Edit2 className="w-5 h-5" />
                          </button>
                        )}
                        {userRole === 'admin' && (isMasterAdmin || playlist.ownerId === userIdentifier) && (
                          <>
                            {deletingId === playlist.id ? (
                              <div className="flex items-center gap-1">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeletingId(null);
                                  }}
                                  className="px-2 py-1 text-xs font-bold text-gray-500 bg-gray-100 rounded-lg"
                                >
                                  Não
                                </button>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeletePlaylist(playlist.id);
                                  }}
                                  className="px-2 py-1 text-xs font-bold text-white bg-orange-600 rounded-lg shadow-sm"
                                >
                                  Sim
                                </button>
                              </div>
                            ) : (
                              <button 
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setDeletingId(playlist.id);
                                }}
                                className="p-2 text-gray-400 hover:text-orange-600 transition-colors z-10 cursor-pointer"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-20 flex flex-col items-center justify-center text-center opacity-40">
                  <ListMusic className="w-16 h-16 mb-4" />
                  <p className="text-lg font-medium">Nenhuma playlist encontrada</p>
                </div>
              )}
            </motion.div>
          )}

          {/* PLAYLISTS TAB: View Playlist Songs */}
          {viewMode === 'view-playlist' && selectedPlaylist && (
            <motion.div 
              key="view-playlist"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="p-4"
            >
              <div className="bg-orange-600 rounded-3xl p-6 mb-4 text-white shadow-xl shadow-orange-100 text-[13px] leading-[3px] h-[60px]">
                <h2 className="text-[16px] font-bold mb-2">{selectedPlaylist.title}</h2>
                <p className="opacity-80 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {selectedPlaylist.date ? new Date(selectedPlaylist.date).toLocaleDateString('pt-BR') : 'Sem data'}
                </p>
              </div>

              <div className="mb-5 bg-white border border-orange-200/90 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    playlistLyricsOnly ? 'bg-orange-600 text-white' : 'bg-orange-50 text-orange-600'
                  }`}>
                    <Mic2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-gray-900 truncate">
                      Ocultar Cifra (Somente Letra)
                    </p>
                    <p className="text-[11px] text-gray-500 font-medium truncate">
                      Deixa as músicas da playlist limpas e prontas para cantar
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={playlistLyricsOnly}
                  onClick={() => setPlaylistLyricsOnly((prev) => !prev)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    playlistLyricsOnly ? 'bg-orange-600' : 'bg-gray-200'
                  }`}
                  title={playlistLyricsOnly ? 'Desativar modo somente letra' : 'Ativar modo somente letra para cantar'}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      playlistLyricsOnly ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {(() => {
                const canReorderSelected =
                  userRole === 'admin' &&
                  (isMasterAdmin || selectedPlaylist.ownerId === userIdentifier || selectedPlaylist.ownerId === userId);
                return (
                  <>
                    {canReorderSelected && playlistSongs.length > 0 && (
                      <div className="mb-3 flex items-center justify-between gap-2 bg-orange-50 border border-orange-200 rounded-2xl px-3.5 py-2.5">
                        {isReorderingPlaylist ? (
                          <>
                            <p className="text-xs font-bold text-orange-900 min-w-0 truncate">
                              Arraste ou use as setas para reordenar
                            </p>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsReorderingPlaylist(false);
                                  setReorderDraftEntries([]);
                                }}
                                disabled={savingPlaylistOrder}
                                className="px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-gray-700 text-xs font-bold cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={handleSavePlaylistOrder}
                                disabled={savingPlaylistOrder}
                                className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold flex items-center gap-1 shadow-xs disabled:opacity-50 cursor-pointer"
                              >
                                {savingPlaylistOrder ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                Salvar Ordem
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <p className="text-xs font-bold text-orange-900/80 flex items-center gap-1.5 min-w-0 truncate">
                              <ArrowUpDown className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                              {playlistSongs.length} {playlistSongs.length === 1 ? 'música' : 'músicas'} na ordem
                            </p>
                            <button
                              type="button"
                              onClick={handleStartReorderPlaylist}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-orange-100 border border-orange-300 text-orange-700 text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                            >
                              <ArrowUpDown className="w-3.5 h-3.5" />
                              Reordenar
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    {isReorderingPlaylist ? (
                      <Reorder.Group
                        axis="y"
                        values={reorderDraftEntries}
                        onReorder={setReorderDraftEntries}
                        className="flex flex-col gap-2.5"
                      >
                        {reorderDraftEntries.map((entry, index) => (
                          <PlaylistSongReorderRow
                            key={entry.uid}
                            entry={entry}
                            index={index}
                            total={reorderDraftEntries.length}
                            transposition={selectedPlaylist.transpositions?.[entry.songId]}
                            onMoveUp={() =>
                              setReorderDraftEntries(prev => moveArrayItem(prev, index, index - 1))
                            }
                            onMoveDown={() =>
                              setReorderDraftEntries(prev => moveArrayItem(prev, index, index + 1))
                            }
                            onRemove={() =>
                              setReorderDraftEntries(prev => prev.filter(e => e.uid !== entry.uid))
                            }
                            getCategoryIcon={getCategoryIcon}
                          />
                        ))}
                      </Reorder.Group>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {playlistSongs.map((song, index) => (
                          <button
                            key={`${song.id}_${index}`}
                            onClick={() => {
                              setCurrentPlaylistSongIndex(index);
                              setViewingSong(song);
                            }}
                            className="bg-white px-4 py-3 rounded-xl border border-orange-200 flex items-center gap-4 active:bg-gray-50 text-left hover:border-orange-200 transition-all min-h-[50px]"
                          >
                            <div className="w-8 h-8 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-sm shrink-0">
                              {index + 1}
                            </div>
                            <div className="flex-1 overflow-hidden flex items-center gap-3">
                              <div className="text-orange-600">
                                {getCategoryIcon(song.category, "w-4 h-4")}
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-bold text-gray-900 truncate text-[14px]">{song.title}</h3>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">{song.category}</p>
                                  {song.ownerId && (
                                    <span className="text-[10px] text-gray-400 font-semibold lowercase bg-gray-100 px-1.5 py-0.5 rounded">
                                      by {song.ownerId}
                                    </span>
                                  )}
                                  {selectedPlaylist.transpositions?.[song.id] !== undefined && selectedPlaylist.transpositions[song.id] !== 0 && (
                                    <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-bold">
                                      {selectedPlaylist.transpositions[song.id] > 0 ? `+${selectedPlaylist.transpositions[song.id]}` : selectedPlaylist.transpositions[song.id]}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-gray-300" />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </motion.div>
          )}

          {/* EDIT PLAYLIST FORM */}
          {viewMode === 'edit-playlist' && (
            <motion.div 
              key="edit-playlist"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 flex flex-col gap-3"
            >
              <form onSubmit={handleCreateOrUpdatePlaylist} className="flex flex-col gap-3">
                <div>
                  <label className="block text-sm font-bold text-gray-700 uppercase tracking-wider mb-1">Título da Playlist</label>
                  <input 
                    type="text" 
                    required
                    value={editingPlaylist?.title || ''}
                    onChange={e => setEditingPlaylist({...editingPlaylist, title: e.target.value})}
                    placeholder="Missa de Domingo, etc."
                    className="w-full h-11 bg-white border-2 border-orange-200 rounded-xl px-4 py-2 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 uppercase tracking-wider mb-1">Data</label>
                  <input 
                    type="date" 
                    value={editingPlaylist?.date || ''}
                    onChange={e => setEditingPlaylist({...editingPlaylist, date: e.target.value})}
                    className="w-48 h-11 bg-white border-2 border-orange-200 rounded-xl px-4 py-2 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all text-sm"
                  />
                </div>

                {editPlaylistEntries.length > 0 && (
                  <div className="flex flex-col gap-2 pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                        <ArrowUpDown className="w-4 h-4 text-orange-600" />
                        Ordem das Músicas ({editPlaylistEntries.length})
                      </label>
                    </div>
                    <p className="text-xs text-gray-500 -mt-1">
                      Arraste pelo ícone ou use as setas para mudar a posição antes de salvar.
                    </p>
                    <Reorder.Group
                      axis="y"
                      values={editPlaylistEntries}
                      onReorder={(nextEntries) => {
                        setEditPlaylistEntries(nextEntries);
                        setEditingPlaylist(prev =>
                          prev ? { ...prev, songIds: nextEntries.map(e => e.songId) } : prev
                        );
                      }}
                      className="flex flex-col gap-2"
                    >
                      {editPlaylistEntries.map((entry, index) => (
                        <PlaylistSongReorderRow
                          key={entry.uid}
                          entry={entry}
                          index={index}
                          total={editPlaylistEntries.length}
                          transposition={editingPlaylist?.transpositions?.[entry.songId]}
                          onMoveUp={() => {
                            const next = moveArrayItem(editPlaylistEntries, index, index - 1);
                            setEditPlaylistEntries(next);
                            setEditingPlaylist(prev =>
                              prev ? { ...prev, songIds: next.map(e => e.songId) } : prev
                            );
                          }}
                          onMoveDown={() => {
                            const next = moveArrayItem(editPlaylistEntries, index, index + 1);
                            setEditPlaylistEntries(next);
                            setEditingPlaylist(prev =>
                              prev ? { ...prev, songIds: next.map(e => e.songId) } : prev
                            );
                          }}
                          onRemove={() => {
                            const next = editPlaylistEntries.filter(e => e.uid !== entry.uid);
                            setEditPlaylistEntries(next);
                            setEditingPlaylist(prev =>
                              prev ? { ...prev, songIds: next.map(e => e.songId) } : prev
                            );
                          }}
                          getCategoryIcon={getCategoryIcon}
                        />
                      ))}
                    </Reorder.Group>
                  </div>
                )}

                <div className="flex gap-2 pt-2 pb-6">
                  <button 
                    type="button"
                    onClick={() => {
                      setViewMode('playlist-list');
                      setPlaylistSongSearchTerm('');
                    }}
                    className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold text-sm"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    disabled={saving}
                    className="flex-1 bg-orange-600 text-white py-3 rounded-xl font-bold text-sm shadow-lg shadow-orange-200 disabled:opacity-50"
                  >
                    {saving ? 'Salvando...' : 'Salvar Playlist'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}





          {/* LITURGIA TAB */}
          {activeTab === 'liturgia' && (() => {
            const getCorLiturgicaDetails = (cor: string) => {
              const c = (cor || '').toLowerCase();
              if (c.includes('verd')) {
                return {
                  bg: 'bg-emerald-50 border-emerald-200',
                  text: 'text-emerald-800',
                  badge: 'bg-emerald-600 text-white',
                  label: 'Verde (Tempo Comum - Esperança)'
                };
              }
              if (c.includes('rox') || c.includes('violet') || c.includes('púrp') || c.includes('purp')) {
                return {
                  bg: 'bg-purple-50 border-purple-200',
                  text: 'text-purple-800',
                  badge: 'bg-purple-600 text-white',
                  label: 'Roxo (Penitência e Preparação)'
                };
              }
              if (c.includes('branc') || c.includes('alv')) {
                return {
                  bg: 'bg-amber-50/30 border-amber-200',
                  text: 'text-zinc-800',
                  badge: 'bg-amber-100 text-amber-900 border border-amber-200',
                  label: 'Branco (Alegria, Glória e Pureza)'
                };
              }
              if (c.includes('vermelh')) {
                return {
                  bg: 'bg-rose-50 border-rose-200',
                  text: 'text-rose-800',
                  badge: 'bg-rose-600 text-white',
                  label: 'Vermelho (Espírito Santo e Mártires)'
                };
              }
              if (c.includes('ros')) {
                return {
                  bg: 'bg-pink-50 border-pink-200',
                  text: 'text-pink-800',
                  badge: 'bg-pink-500 text-white',
                  label: 'Rosa (Gaudete / Laetare)'
                };
              }
              if (c.includes('pret')) {
                return {
                  bg: 'bg-zinc-100 border-zinc-300',
                  text: 'text-zinc-900',
                  badge: 'bg-zinc-800 text-white',
                  label: 'Preto (Luto e Finados)'
                };
              }
              return {
                bg: 'bg-orange-50 border-orange-200',
                text: 'text-orange-950',
                badge: 'bg-orange-600 text-white',
                label: cor || 'Outra Cor'
              };
            };

            const adjustDate = (days: number) => {
              const current = new Date(liturgiaDate + 'T12:00:00');
              current.setDate(current.getDate() + days);
              setLiturgiaDate(current.toISOString().split('T')[0]);
            };

            return (
              <motion.div
                key="liturgia"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 15 }}
                className="p-4 flex flex-col gap-4 text-gray-800 max-w-2xl mx-auto"
              >
                {/* Date Selection Card */}
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-orange-100 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => adjustDate(-1)}
                      className="p-2.5 rounded-xl hover:bg-orange-50 border border-orange-100 text-orange-600 transition-colors active:scale-95 duration-100"
                      title="Dia Anterior"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    
                    <div className="flex flex-col items-center flex-1 text-center min-w-0">
                      <span className="text-[10px] uppercase font-extrabold tracking-widest text-orange-600">
                        Calendário Litúrgico
                      </span>
                      <span className="font-extrabold text-zinc-800 truncate text-sm sm:text-base">
                        {liturgiaData?.readableDate || "Buscando data..."}
                      </span>
                    </div>

                    <button
                      onClick={() => adjustDate(1)}
                      className="p-2.5 rounded-xl hover:bg-orange-50 border border-orange-100 text-orange-600 transition-colors active:scale-95 duration-100"
                      title="Próximo Dia"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex gap-2 items-center justify-center flex-wrap">
                    <input
                      type="date"
                      value={liturgiaDate}
                      onChange={(e) => setLiturgiaDate(e.target.value)}
                      className="px-3 py-1.5 text-xs font-bold text-gray-700 bg-orange-50 border border-orange-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500"
                    />
                    <button
                      onClick={() => {
                        const today = new Date();
                        const offset = -3;
                        const localDate = new Date(today.getTime() + offset * 3600 * 1000);
                        setLiturgiaDate(localDate.toISOString().split('T')[0]);
                      }}
                      className="px-3 py-1.5 text-xs font-extrabold text-orange-700 bg-orange-100 rounded-lg hover:bg-orange-200 transition-colors active:scale-95 cursor-pointer"
                    >
                      Hoje
                    </button>
                    {liturgiaSuggestionsResult && !liturgiaLoading && !liturgiaError && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMassMoment('all');
                          setLiturgiaSongsOpen(true);
                        }}
                        className="px-3.5 py-1.5 text-xs font-extrabold text-white bg-orange-600 hover:bg-orange-700 rounded-lg shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                      >
                        <ListMusic className="w-3.5 h-3.5" />
                        <span>Sugestões de Músicas</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Loading Banner */}
                {liturgiaLoading && (
                  <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <div className="relative">
                      <div className="w-12 h-12 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div>
                      <Church className="w-5 h-5 text-orange-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold text-gray-700">Lendo as Escrituras...</p>
                      <p className="text-xs text-gray-400 mt-1">Conectando ao banco de dados litúrgico católico</p>
                    </div>
                  </div>
                )}

                {/* Connection Error Banner */}
                {!liturgiaLoading && liturgiaError && (
                  <div className="bg-red-50 border border-red-200 rounded-3xl p-6 text-center flex flex-col items-center gap-3">
                    <div className="p-3 bg-red-100 rounded-full text-red-600">
                      <Info className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-red-900 text-base">Falha ao Buscar</h3>
                    <p className="text-sm text-red-700 max-w-md">
                      {liturgiaError}
                    </p>
                    <button
                      onClick={() => {
                        setLiturgiaDate(prev => prev);
                      }}
                      className="mt-2 bg-red-600 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-md hover:bg-red-700 transition-colors"
                    >
                      Tentar Novamente
                    </button>
                  </div>
                )}

                {/* Presenting Information Panels */}
                {!liturgiaLoading && !liturgiaError && liturgiaData && (() => {
                  const corInfo = getCorLiturgicaDetails(liturgiaData.corLiturgica);
                  return (
                    <div className="flex flex-col gap-4">
                      {/* Liturgical Celebration Header Panel */}
                      <div className={`rounded-3xl p-6 border shadow-sm transition-all ${corInfo.bg}`}>
                        <div className="flex items-center gap-2.5 mb-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${corInfo.badge}`}>
                            {corInfo.label}
                          </span>
                          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                            {liturgiaData.tempoLiturgico}
                          </span>
                        </div>
                        
                        <h2 className="font-extrabold text-zinc-900 text-lg sm:text-xl tracking-tight leading-snug">
                          {liturgiaData.celebracao}
                        </h2>
                      </div>

                      {/* Santo do Dia Panel */}
                      <div className="bg-white rounded-3xl p-6 shadow-sm border border-orange-100 flex flex-col gap-3">
                        <div className="flex items-center gap-3 border-b border-orange-50 pb-3">
                          <div className="bg-amber-100/50 text-amber-600 p-2 rounded-xl">
                            <Crown className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-extrabold text-zinc-900 text-sm">Santo do Dia</h3>
                            <p className="text-[10px] text-zinc-500 italic mt-0.5 font-medium leading-tight truncate">
                              &ldquo;{liturgiaData.santoDoDiaResumo}&rdquo;
                            </p>
                          </div>
                        </div>
                        
                        <div className="text-xs text-zinc-650 leading-relaxed whitespace-pre-line text-justify max-h-56 overflow-y-auto pr-1">
                          {liturgiaData.santoDoDia}
                        </div>
                      </div>

                      {/* Biblical Readings Panel */}
                      <div className="bg-white rounded-3xl p-6 shadow-sm border border-orange-100 flex flex-col gap-4">
                        <div className="flex items-center gap-3 border-b border-orange-50 pb-2">
                          <div className="bg-orange-100/50 text-orange-600 p-2 rounded-xl">
                            <Wand2 className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-extrabold text-zinc-900 text-sm">Leituras Oficiais da Liturgia</h3>
                            <p className="text-[10px] text-gray-400">Proclamação bíblica sugerida para hoje no Brasil</p>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          {Array.isArray(liturgiaData.leituras) ? (
                            liturgiaData.leituras.map((leitura: string, index: number) => (
                              <div 
                                key={index} 
                                className="flex items-start gap-2.5 bg-orange-50/40 border border-orange-100/50 px-3.5 py-2.5 rounded-xl text-xs hover:bg-orange-100/30 transition-all shadow-sm"
                              >
                                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0 animate-pulse" />
                                <span className="font-bold text-zinc-800 leading-tight">{leitura}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-gray-400 italic">Pesquisando as leituras...</p>
                          )}
                        </div>

                        {/* Executed Gospel text fully proclaimed */}
                        <div className="mt-2 bg-amber-50/25 border border-amber-100 rounded-2xl p-4 flex flex-col gap-2.5 shadow-sm">
                          <div className="flex items-center justify-between gap-2 border-b border-amber-100 pb-2">
                            <span className="text-amber-800 font-extrabold text-xs uppercase tracking-wider">
                              Evangelho Proclamado
                            </span>
                            <span className="text-[10px] bg-amber-100 text-amber-950 px-2 py-0.5 rounded-full font-bold">
                              {liturgiaData.evangelhoTitulo}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-700 leading-relaxed italic text-justify whitespace-pre-line bg-white/70 p-3.5 rounded-xl border border-amber-50 shadow-inner">
                            {liturgiaData.evangelhoTexto}
                          </p>
                        </div>
                      </div>

                      {/* Homily reflection panel */}
                      <div className="bg-white rounded-3xl p-6 shadow-sm border border-orange-100 flex flex-col gap-3">
                        <div className="flex items-center gap-3 border-b border-orange-50 pb-3">
                          <div className="bg-emerald-100/50 text-emerald-600 p-2 rounded-xl">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-extrabold text-zinc-900 text-sm">Reflexão Prática Diária</h3>
                            <p className="text-[10px] text-gray-400">Nutrição espiritual para inspirar orações e cantos</p>
                          </div>
                        </div>
                        
                        <div className="text-xs text-zinc-650 leading-relaxed text-justify whitespace-pre-line">
                          {liturgiaData.reflexao}
                        </div>
                      </div>

                      {/* Devotional Prayer block */}
                      <div className="bg-gradient-to-tr from-amber-50/60 to-orange-50/60 border border-amber-100 rounded-3xl p-6 flex flex-col gap-3 shadow-sm">
                        <div className="flex items-center gap-2 text-amber-800">
                          <Church className="w-5 h-5 shrink-0" />
                          <h4 className="font-extrabold text-xs uppercase tracking-wider">Oração Espiritual</h4>
                        </div>
                        <blockquote className="text-zinc-700 italic text-xs leading-relaxed text-center font-medium">
                          &ldquo;{liturgiaData.oracao}&rdquo;
                        </blockquote>
                      </div>

                      {/* Citations Grounding Sources and references link */}
                      {liturgiaData.sources && liturgiaData.sources.length > 0 && (
                        <div className="flex flex-col gap-2 p-1">
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-zinc-400">
                            Referências Autênticas de Busca
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {liturgiaData.sources.slice(0, 3).map((source: any, idx: number) => (
                              <a
                                key={idx}
                                href={source.url}
                                target="_blank"
                                referrerPolicy="no-referrer"
                                rel="noreferrer"
                                className="text-[10px] text-orange-600 font-bold bg-orange-50 hover:bg-orange-100 px-2.5 py-1 rounded-lg transition-all inline-flex items-center gap-1 border border-orange-100/60 shadow-sm hover:-translate-y-0.5"
                              >
                                <span>{source.title.length > 30 ? source.title.substring(0, 30) + '...' : source.title}</span>
                                <ExternalLink className="w-3 h-3 text-orange-500" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

              </motion.div>
            );
          })()}

          {/* PHOTOS GALLERY TAB */}
          {activeTab === 'photos' && (
            <motion.div
              key="photos-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="p-4 flex flex-col gap-5"
            >
              {/* Header Box */}
              <div className="bg-orange-50/50 rounded-2xl p-4 border border-orange-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-black text-orange-950 uppercase tracking-widest">
                    Mural de Banners & Slides
                  </p>
                  <p className="text-[10px] text-gray-400 font-bold mt-0.5 uppercase">
                    Configure os avisos, divulgação de eventos e slides rotativos do aplicativo
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveTab('songs');
                    setViewMode('categories');
                  }}
                  className="px-3 py-1.5 bg-white border border-orange-200 hover:border-orange-300 rounded-xl text-[10px] font-black text-orange-700 shadow-xs uppercase tracking-wider cursor-pointer"
                >
                  Voltar
                </button>
              </div>

              {/* SUBMODE = BANNERS (SLIDESHOW) */}
              {photoSubMode === 'banners' && (
                <>
                  {/* ADMIN FORM: Upload Novo Banner */}
                  {isMasterAdmin && (
                    <div className="bg-white border border-emerald-200 rounded-3xl p-5 shadow-xs">
                      <div className="flex items-center gap-3 mb-6 pb-2.5 border-b border-emerald-100">
                        <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl">
                          <Image className="w-5 h-5 font-bold" />
                        </div>
                        <div>
                          <h2 className="font-extrabold text-emerald-950 text-sm uppercase">Carregar Novo Banner / Slide</h2>
                          <p className="text-[10px] text-gray-400 font-bold uppercase mt-0.5">Adicione avisos ou fotos de eventos para a tela de login</p>
                        </div>
                      </div>

                      <form onSubmit={handleCreateBanner} className="flex flex-col gap-4">
                        {/* Banner Selector Area */}
                        <div>
                          <label className="block text-[11px] font-black text-emerald-850 uppercase tracking-widest mb-1.5">
                            Selecionar Banners (HEIC do iPhone aceito)
                          </label>
                          <div className="flex flex-col items-center justify-center border-2 border-dashed border-emerald-200 rounded-2xl p-6 bg-emerald-50/20 hover:border-emerald-400 transition-all cursor-pointer relative min-h-[140px]">
                            {isConvertingBanners ? (
                              <div className="text-center flex flex-col items-center gap-3">
                                <div className="p-3 bg-emerald-100 text-emerald-600 rounded-full animate-spin">
                                  <RotateCcw className="w-5 h-5" />
                                </div>
                                <div>
                                  <p className="text-xs font-black text-emerald-950 uppercase tracking-wider">Otimizando imagens...</p>
                                  <p className="text-[10px] text-gray-500 font-bold mt-1 uppercase">Convertendo HEIC para JPEG leve</p>
                                </div>
                              </div>
                            ) : (
                              <>
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  required={newBannerFiles.length === 0}
                                  onChange={handleBannerSelect}
                                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                                />
                                <div className="text-center flex flex-col items-center gap-2">
                                  <div className="p-2.5 bg-emerald-100 text-emerald-600 rounded-full">
                                    <Plus className="w-5 h-5" />
                                  </div>
                                  <div>
                                    <p className="text-xs font-bold text-gray-700">Selecione banners de divulgação</p>
                                    <p className="text-[10px] text-gray-400 font-medium">Toque ou arraste os banners juntos</p>
                                    <p className="text-[9px] text-orange-650 font-extrabold uppercase mt-1">Dica: Medidas de 16:9 (como 1280x720) evitam barras pretas!</p>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Previews Grid list */}
                        {newBannerPreviews.length > 0 && (
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-black text-gray-500 uppercase tracking-wider">
                                Banners selecionados ({newBannerPreviews.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setNewBannerFiles([]);
                                  setNewBannerPreviews([]);
                                }}
                                className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer"
                              >
                                Limpar todos
                              </button>
                            </div>
                            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-[180px] overflow-y-auto p-1.5 bg-emerald-50/20 border border-emerald-100 rounded-2xl">
                              {newBannerPreviews.map((preview, idx) => (
                                <div key={idx} className="relative aspect-square rounded-lg overflow-hidden group shadow-xs">
                                  <img src={preview} alt="Prévia" className="w-full h-full object-cover" />
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePendingBanner(idx)}
                                    className="absolute top-1 right-1 p-1 bg-black/60 rounded-full text-white hover:bg-red-500 transition-colors cursor-pointer"
                                    title="Remover"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Tag Date Field */}
                        <div>
                          <label className="block text-[11px] font-black text-emerald-850 uppercase tracking-widest mb-1.5">
                            Data, Horário de divugação ou Tag
                          </label>
                          <input
                            type="text"
                            value={newBannerDate}
                            onChange={(e) => setNewBannerDate(e.target.value)}
                            placeholder="Ex: SÁBADO, 14/06 - 19:30, EM BREVE, HOJE..."
                            className="w-full bg-emerald-50/50 border border-emerald-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-zinc-900 placeholder:text-gray-400 animate-none"
                          />
                        </div>

                        {/* Description input */}
                        <div>
                          <label className="block text-[11px] font-black text-emerald-850 uppercase tracking-widest mb-1.5">
                            Chamada de Divulgação / Título curto do Banner
                          </label>
                          <input
                            type="text"
                            value={newBannerDesc}
                            onChange={(e) => setNewBannerDesc(e.target.value)}
                            placeholder="Ex: Cerimônia Especial de Crisma e Festa Pastoral"
                            className="w-full bg-emerald-50/50 border border-emerald-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-zinc-900 placeholder:text-gray-400 animate-none"
                          />
                        </div>

                        {/* Progress indicators */}
                        {bannerProgress && (
                          <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-3.5 flex flex-col gap-2 mt-1">
                            <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                              <span>Sincronizando banners para carrossel...</span>
                              <span className="font-extrabold text-emerald-700">
                                {bannerProgress.current} de {bannerProgress.total} ({Math.round((bannerProgress.current / bannerProgress.total) * 100)}%)
                              </span>
                            </div>
                            <div className="w-full bg-emerald-100 rounded-full h-2 overflow-hidden shadow-inner">
                              <div 
                                className="bg-emerald-600 h-full rounded-full transition-all duration-300" 
                                style={{ width: `${(bannerProgress.current / bannerProgress.total) * 100}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {bannerError && (
                          <div className="bg-red-50 border border-red-200 text-red-750 p-4 rounded-2xl text-[11px] font-black uppercase tracking-wide flex flex-col gap-1">
                            <span>Erro ao carregar banner:</span>
                            <span className="text-[10px] font-bold text-gray-500 normal-case">{bannerError}</span>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={newBannerSaving || newBannerFiles.length === 0}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl py-3 font-extrabold text-xs uppercase tracking-widest shadow-md shadow-emerald-500/20 active:scale-98 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer mt-2"
                        >
                          {newBannerSaving ? (
                            <span>Enviando banner...</span>
                          ) : (
                            <span>Adicionar {newBannerFiles.length > 1 ? `${newBannerFiles.length} Banners` : 'Banner'} para Carrossel</span>
                          )}
                        </button>
                      </form>
                    </div>
                  )}

                  {/* Banners Gallery list inside application */}
                  <div className="bg-white border border-emerald-250 rounded-3xl p-5 shadow-xs">
                    <div className="flex items-center gap-2.5 mb-5 pb-2 border-b border-emerald-100">
                      <div className="p-1 px-2.5 bg-emerald-100 text-emerald-600 rounded-lg text-xs font-black uppercase">
                        Banners Ativos
                      </div>
                      <div>
                        <h3 className="font-extrabold text-emerald-950 text-sm uppercase font-sans">Divulgações de Eventos ({eventBannersOnly.length})</h3>
                        <p className="text-[9px] text-gray-400 font-bold uppercase mt-0.5">Esses banners aparecem em slide rotativo na tela de login</p>
                      </div>
                    </div>

                    {eventBannersOnly.length === 0 ? (
                      <div className="text-center py-12 flex flex-col items-center gap-2">
                        <Image className="w-10 h-10 text-emerald-200 animate-pulse" />
                        <p className="text-xs text-gray-400 italic">Nenhum banner cadastrado ainda. Use o adicionador acima.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {eventBannersOnly.map((banner, index) => (
                          <div 
                            key={banner.id}
                            className="group border border-emerald-100 rounded-2xl overflow-hidden bg-neutral-950 shadow-xs relative aspect-video flex items-center justify-center cursor-pointer"
                            onClick={() => {
                              setLightboxPhotos(eventBannersOnly);
                              setLightboxIndex(index);
                            }}
                          >
                            {/* Blur background for consistency */}
                            <img 
                              src={banner.url} 
                              alt="" 
                              className="absolute inset-0 w-full h-full object-cover blur-md opacity-40 scale-105 select-none pointer-events-none"
                              referrerPolicy="no-referrer"
                            />
                            {/* Main uncropped image */}
                            <img 
                              src={banner.url} 
                              alt={banner.description || "Banner de Evento"} 
                              className="relative w-full h-full object-contain z-10 transition-transform group-hover:scale-102 duration-350"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-2.5 pt-6 flex flex-col justify-end z-20">
                              {banner.date && (
                                <span className="text-[7.5px] font-black uppercase tracking-widest text-emerald-300 mb-0.5 drop-shadow-sm">
                                  {banner.date}
                                </span>
                              )}
                              <p className="text-[9px] sm:text-[10px] font-black text-white leading-tight uppercase tracking-tight truncate group-hover:whitespace-normal group-hover:overflow-visible drop-shadow-xs">
                                {banner.description || "Sem descrição"}
                              </p>
                            </div>
                            {isMasterAdmin && (
                              <div className="absolute top-2 right-2 flex gap-1 z-10">
                                {confirmingDeleteId === banner.id ? (
                                  <>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeletePhoto(banner.id, banner.storagePath);
                                      }}
                                      className="px-2 py-1.5 bg-red-650 hover:bg-red-600 text-white font-extrabold text-[10px] rounded-lg tracking-wider uppercase shadow-md cursor-pointer select-none"
                                    >
                                      Sim
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfirmingDeleteId(null);
                                      }}
                                      className="px-2 py-1.5 bg-zinc-850 hover:bg-zinc-700 text-white font-extrabold text-[10px] rounded-lg tracking-wider uppercase shadow-md cursor-pointer select-none"
                                    >
                                      Não
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setConfirmingDeleteId(banner.id);
                                    }}
                                    className="p-1.5 bg-black/60 hover:bg-red-600 rounded-full text-white backdrop-blur-xs transition-colors cursor-pointer shadow-sm"
                                    title="Excluir Banner"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* VIDEO AULAS TAB (Violão e Música) */}
          {activeTab === 'video_aulas' && (() => {
            const previewYoutubeId = getYoutubeId(lessonYoutubeUrl);
            const filteredLessons = videoLessons.filter((lesson) => {
              const matchesCategory = lessonCategoryFilter === 'Todas' || lesson.category === lessonCategoryFilter;
              const term = lessonSearchTerm.trim().toLowerCase();
              const matchesSearch = !term ||
                lesson.title.toLowerCase().includes(term) ||
                lesson.category.toLowerCase().includes(term) ||
                (lesson.description || '').toLowerCase().includes(term);
              return matchesCategory && matchesSearch;
            });

            return (
              <motion.div
                key="video-aulas-tab"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="p-4 flex flex-col gap-5 max-w-5xl mx-auto"
              >
                {/* Header Banner */}
                <div className="bg-gradient-to-r from-orange-50 via-amber-50/70 to-emerald-50/50 rounded-2xl p-4 border border-orange-200/80 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-orange-600 text-white rounded-2xl shadow-md shadow-orange-500/20 shrink-0">
                      <PlayCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-black text-orange-950 uppercase tracking-wider">
                        Vídeo Aulas de Violão e Música
                      </p>
                      <p className="text-[10px] text-gray-500 font-bold mt-0.5 uppercase">
                        Aulas em vídeo selecionadas por Vilmardigital ({videoLessons.length})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isMasterProfile && (
                      <button
                        type="button"
                        onClick={() => {
                          if (showLessonForm && !editingLessonId) {
                            setShowLessonForm(false);
                          } else {
                            resetLessonForm();
                            setShowLessonForm(true);
                          }
                        }}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-sm flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{showLessonForm && !editingLessonId ? 'Fechar Formulário' : 'Nova Vídeo Aula'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('songs');
                        setViewMode('categories');
                      }}
                      className="px-3 py-2 bg-white border border-orange-200 hover:border-orange-300 rounded-xl text-[10px] font-black text-orange-700 shadow-2xs uppercase tracking-wider cursor-pointer"
                    >
                      Voltar
                    </button>
                  </div>
                </div>

                {/* Success Message */}
                {lessonSuccessMsg && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{lessonSuccessMsg}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLessonSuccessMsg(null)}
                      className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Master-Only Form (Vilmardigital) */}
                {isMasterProfile && showLessonForm && (
                  <div className="bg-white border-2 border-emerald-300 rounded-3xl p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-3 mb-5 pb-3 border-b border-emerald-100">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                          <Youtube className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="font-extrabold text-emerald-950 text-sm uppercase">
                            {editingLessonId ? 'Editar Vídeo Aula' : 'Adicionar Vídeo Aula do YouTube'}
                          </h2>
                          <p className="text-[10px] text-emerald-700 font-bold uppercase mt-0.5">
                            Exclusivo Perfil Master: Vilmardigital
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          resetLessonForm();
                          setShowLessonForm(false);
                        }}
                        className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl cursor-pointer"
                        title="Fechar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <form onSubmit={handleSaveVideoLesson} className="flex flex-col gap-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-black text-emerald-900 uppercase tracking-widest mb-1.5">
                            Título da Aula *
                          </label>
                          <input
                            type="text"
                            required
                            value={lessonTitle}
                            onChange={(e) => setLessonTitle(e.target.value)}
                            placeholder="Ex: Batida de Guarânia no Violão (Passo a Passo)"
                            className="w-full bg-emerald-50/40 border border-emerald-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-zinc-900 placeholder:text-gray-400"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-black text-emerald-900 uppercase tracking-widest mb-1.5">
                            URL do YouTube *
                          </label>
                          <div className="relative">
                            <Youtube className="w-4 h-4 text-red-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              value={lessonYoutubeUrl}
                              onChange={(e) => setLessonYoutubeUrl(e.target.value)}
                              placeholder="https://www.youtube.com/watch?v=... ou youtu.be/..."
                              className="w-full bg-emerald-50/40 border border-emerald-200 rounded-2xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-zinc-900 placeholder:text-gray-400"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-black text-emerald-900 uppercase tracking-widest mb-1.5">
                            Categoria
                          </label>
                          <select
                            value={lessonCategory}
                            onChange={(e) => setLessonCategory(e.target.value as VideoLessonCategory)}
                            className="w-full bg-emerald-50/40 border border-emerald-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-zinc-900"
                          >
                            {VIDEO_LESSON_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-black text-emerald-900 uppercase tracking-widest mb-1.5">
                            Nível
                          </label>
                          <select
                            value={lessonLevel}
                            onChange={(e) => setLessonLevel(e.target.value as VideoLessonLevel)}
                            className="w-full bg-emerald-50/40 border border-emerald-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-zinc-900"
                          >
                            {VIDEO_LESSON_LEVELS.map((lvl) => (
                              <option key={lvl} value={lvl}>{lvl}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-black text-emerald-900 uppercase tracking-widest mb-1.5">
                          Anotações / Descrição (Opcional)
                        </label>
                        <textarea
                          rows={2}
                          value={lessonDescription}
                          onChange={(e) => setLessonDescription(e.target.value)}
                          placeholder="Dicas de acordes, ritmo, campo harmônico ou observações da aula..."
                          className="w-full bg-emerald-50/40 border border-emerald-200 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-zinc-900 placeholder:text-gray-400 resize-y"
                        />
                      </div>

                      {/* Live YouTube Preview */}
                      {lessonYoutubeUrl.trim() && (
                        <div className="bg-zinc-950 rounded-2xl p-3 border border-emerald-200 flex items-center gap-3">
                          {previewYoutubeId ? (
                            <>
                              <img
                                src={`https://img.youtube.com/vi/${previewYoutubeId}/mqdefault.jpg`}
                                alt="Prévia do YouTube"
                                className="w-28 aspect-video rounded-xl object-cover border border-white/10 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-[10px] font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" /> Vídeo do YouTube reconhecido
                                </p>
                                <p className="text-xs text-zinc-300 font-medium truncate mt-0.5">
                                  ID: {previewYoutubeId}
                                </p>
                              </div>
                            </>
                          ) : (
                            <p className="text-xs text-amber-400 font-bold px-2 py-1">
                              Link não reconhecido ainda. Verifique se copiou a URL completa do vídeo no YouTube.
                            </p>
                          )}
                        </div>
                      )}

                      {lessonError && (
                        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-2xl text-xs font-bold">
                          {lessonError}
                        </div>
                      )}

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="submit"
                          disabled={lessonSaving}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl py-3 font-extrabold text-xs uppercase tracking-widest shadow-md shadow-emerald-500/20 active:scale-98 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Youtube className="w-4 h-4" />
                          <span>
                            {lessonSaving
                              ? 'Salvando...'
                              : editingLessonId
                              ? 'Salvar Alterações'
                              : 'Salvar Vídeo Aula (Vilmardigital)'}
                          </span>
                        </button>
                        {editingLessonId && (
                          <button
                            type="button"
                            onClick={() => {
                              resetLessonForm();
                              setShowLessonForm(false);
                            }}
                            className="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-2xl font-bold text-xs uppercase tracking-wider cursor-pointer"
                          >
                            Cancelar
                          </button>
                        )}
                      </div>
                    </form>
                  </div>
                )}

                {/* Featured Active Video Player */}
                {activeVideoLesson && (
                  <div
                    ref={videoPlayerRef}
                    className="bg-zinc-950 rounded-3xl overflow-hidden border-2 border-orange-500 shadow-xl"
                  >
                    <div className="px-4 py-3 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[9px] font-black uppercase tracking-wider bg-orange-600 text-white px-2 py-0.5 rounded-lg">
                            {activeVideoLesson.category}
                          </span>
                          {activeVideoLesson.level && (
                            <span className="text-[9px] font-bold uppercase tracking-wider bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded-lg">
                              {activeVideoLesson.level}
                            </span>
                          )}
                        </div>
                        <h3 className="text-white font-extrabold text-sm sm:text-base truncate mt-1">
                          {activeVideoLesson.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={activeVideoLesson.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl transition-colors"
                          title="Abrir no YouTube"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setActiveVideoLesson(null)}
                          className="p-2 bg-zinc-800 hover:bg-red-600 text-zinc-200 hover:text-white rounded-xl transition-colors cursor-pointer"
                          title="Fechar Player"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="aspect-video w-full bg-black">
                      {!isOnline ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-zinc-200 gap-2">
                          <Youtube className="w-10 h-10 text-amber-400" />
                          <p className="text-sm font-extrabold">Você está no modo off-line</p>
                          <p className="text-xs text-zinc-400 max-w-sm">
                            A reprodução de vídeos do YouTube requer conexão com a internet, mas todas as suas cifras, playlists e liturgia continuam disponíveis off-line.
                          </p>
                        </div>
                      ) : (
                        <iframe
                          key={activeVideoLesson.id}
                          src={getYoutubeEmbedUrl(activeVideoLesson.youtubeUrl, true) || `https://www.youtube.com/embed/${activeVideoLesson.youtubeId}?autoplay=1`}
                          title={activeVideoLesson.title}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      )}
                    </div>

                    {activeVideoLesson.description && (
                      <div className="px-4 py-3 bg-zinc-900/90 border-t border-zinc-800 text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                        {activeVideoLesson.description}
                      </div>
                    )}
                  </div>
                )}

                {/* Search & Category Filter */}
                <div className="bg-white border border-orange-100 rounded-3xl p-4 shadow-2xs flex flex-col gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={lessonSearchTerm}
                      onChange={(e) => setLessonSearchTerm(e.target.value)}
                      placeholder="Buscar vídeo aula de violão, teoria, batida..."
                      className="w-full bg-orange-50/40 border border-orange-200 rounded-2xl pl-10 pr-9 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 text-zinc-900 placeholder:text-gray-400"
                    />
                    {lessonSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setLessonSearchTerm('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(['Todas', ...VIDEO_LESSON_CATEGORIES] as const).map((cat) => {
                      const isActive = lessonCategoryFilter === cat;
                      const count = cat === 'Todas'
                        ? videoLessons.length
                        : videoLessons.filter(v => v.category === cat).length;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setLessonCategoryFilter(cat)}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer border ${
                            isActive
                              ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                              : 'bg-orange-50/50 text-orange-900 border-orange-200/70 hover:bg-orange-100/70'
                          }`}
                        >
                          {cat} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Video Lessons Grid */}
                {filteredLessons.length === 0 ? (
                  <div className="bg-white border border-orange-100 rounded-3xl p-10 text-center flex flex-col items-center gap-3 shadow-2xs">
                    <div className="p-4 bg-orange-50 text-orange-400 rounded-full">
                      <Video className="w-8 h-8" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-orange-950 uppercase">
                        Nenhuma vídeo aula encontrada
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {isMasterProfile
                          ? 'Clique em "Nova Vídeo Aula" acima para adicionar um vídeo do YouTube.'
                          : 'Aguarde o perfil master Vilmardigital publicar novas aulas de violão e música.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredLessons.map((lesson) => {
                      const isPlaying = activeVideoLesson?.id === lesson.id;
                      const thumbUrl = `https://img.youtube.com/vi/${lesson.youtubeId}/hqdefault.jpg`;
                      return (
                        <div
                          key={lesson.id}
                          onClick={() => {
                            setActiveVideoLesson(lesson);
                            setTimeout(() => {
                              videoPlayerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }, 80);
                          }}
                          className={`group bg-white rounded-3xl overflow-hidden border transition-all cursor-pointer flex flex-col shadow-2xs hover:shadow-md ${
                            isPlaying
                              ? 'border-2 border-orange-500 ring-2 ring-orange-500/20'
                              : 'border-orange-100 hover:border-orange-300'
                          }`}
                        >
                          {/* Thumbnail */}
                          <div className="relative aspect-video bg-zinc-950 overflow-hidden">
                            <img
                              src={thumbUrl}
                              alt={lesson.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                              <div className={`p-3 rounded-full shadow-lg transition-transform group-hover:scale-110 ${
                                isPlaying ? 'bg-orange-600 text-white' : 'bg-red-600/95 text-white'
                              }`}>
                                <Play className="w-5 h-5 fill-current" />
                              </div>
                            </div>
                            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                              <span className="bg-black/75 backdrop-blur-xs text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg">
                                {lesson.category}
                              </span>
                              {lesson.level && lesson.level !== 'Todos os Níveis' && (
                                <span className="bg-emerald-600/90 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg">
                                  {lesson.level}
                                </span>
                              )}
                            </div>
                            {isPlaying && (
                              <span className="absolute bottom-2 right-2 bg-orange-600 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg shadow">
                                Reproduzindo
                              </span>
                            )}
                          </div>

                          {/* Card Body */}
                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              <h3 className="font-extrabold text-sm text-zinc-900 leading-snug line-clamp-2">
                                {lesson.title}
                              </h3>
                              {lesson.description && (
                                <p className="text-xs text-gray-500 mt-1.5 line-clamp-2 leading-relaxed">
                                  {lesson.description}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between pt-2.5 border-t border-orange-50 gap-2">
                              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider truncate">
                                Por {lesson.ownerId || 'Vilmardigital'}
                              </span>

                              <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                <a
                                  href={lesson.youtubeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Abrir no YouTube"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>

                                {isMasterProfile && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleEditVideoLesson(lesson)}
                                      className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                      title="Editar Vídeo Aula"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    {confirmingDeleteLessonId === lesson.id ? (
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteVideoLesson(lesson.id)}
                                          className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white font-extrabold text-[10px] rounded-lg uppercase cursor-pointer"
                                        >
                                          Sim
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmingDeleteLessonId(null)}
                                          className="px-2 py-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-extrabold text-[10px] rounded-lg uppercase cursor-pointer"
                                        >
                                          Não
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmingDeleteLessonId(lesson.id)}
                                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                        title="Excluir Vídeo Aula"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            );
          })()}

           {/* USER MANAGEMENT TAB (Admin only) */}
          {activeTab === 'users' && userRole === 'admin' && (
            <motion.div
              key="manage-users"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 flex flex-col gap-6"
            >
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-orange-200">
                <div className="flex items-center gap-3 mb-6">
                  <div className="bg-orange-600 p-2 rounded-xl">
                    <Crown className="text-white w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-bold text-gray-900 text-lg tracking-tight">Gerenciar Acessos</h2>
                    <p className="text-xs text-gray-500">
                      Crie novos usuários e senhas de acesso
                    </p>
                  </div>
                </div>

                <form onSubmit={handleCreateAccessUser} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Login do Usuário (somente letras)</label>
                    <input
                      type="text"
                      required
                      value={newUserName}
                      onChange={e => {
                        setNewUserName(e.target.value.replace(/[^a-zA-ZÀ-ÿ]/g, ''));
                        if (userFormError) setUserFormError(null);
                      }}
                      pattern="[A-Za-zÀ-ÿ]+"
                      title="O login aceita apenas letras"
                      placeholder="Somente letras (ex: Joao)"
                      className="w-full bg-orange-50 border border-orange-200 px-4 py-3 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Senha de Acesso (somente números)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      required
                      value={newUserPassword}
                      onChange={e => {
                        setNewUserPassword(e.target.value.replace(/\D/g, ''));
                        if (userFormError) setUserFormError(null);
                      }}
                      title="A senha aceita apenas números"
                      placeholder="Somente números (ex: 1234)"
                      className="w-full bg-orange-50 border border-orange-200 px-4 py-3 rounded-2xl text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>
                  {isMasterAdmin && (
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Nível de Acesso</label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setNewUserRole('viewer')}
                          className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${
                            newUserRole === 'viewer' 
                              ? 'bg-orange-600 text-white shadow-md font-black' 
                              : 'bg-orange-50 text-orange-600'
                          }`}
                        >
                          Visualizador
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewUserRole('admin')}
                          className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${
                            newUserRole === 'admin' 
                              ? 'bg-orange-600 text-white shadow-md font-black' 
                              : 'bg-orange-50 text-orange-600'
                          }`}
                        >
                          Administrador
                        </button>
                      </div>
                    </div>
                  )}
                  {userFormError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold px-4 py-3 rounded-2xl">
                      {userFormError}
                    </div>
                  )}
                  {userFormSuccess && (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-4 py-3 rounded-2xl">
                      {userFormSuccess}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full bg-orange-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-orange-200 active:scale-95 transition-all cursor-pointer"
                  >
                    {saving ? 'Criando...' : 'Cadastrar Usuário'}
                  </button>
                </form>
              </div>

              <div className="space-y-4 pb-28">
                 {(() => {
                   const displayedUsers = accessUsers.filter(user => {
                     if (isMasterAdmin) return true;
                     return user.createdBy === (userId || 'master');
                   });
                   const deletableUsers = displayedUsers.filter(user =>
                     user.role !== 'master' && (isMasterAdmin || user.createdBy === (userId || 'master'))
                   );
                   return (
                     <>
                       <div className="flex flex-wrap items-center justify-between gap-2 px-2">
                         <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                           Usuários Cadastrados ({displayedUsers.length})
                         </h3>
                         {deletableUsers.length > 0 && (
                           <button
                             type="button"
                             onClick={() => handleOpenDeleteUserModal({ mode: 'all' })}
                             className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[11px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
                           >
                             <Trash2 className="w-3.5 h-3.5" />
                             Apagar Logins Criados ({deletableUsers.length})
                           </button>
                         )}
                       </div>
                       {displayedUsers.map(user => {
                         const isOnline = user.isOnline === true && user.lastActive && (Date.now() - user.lastActive < 45000);

                         return (
                           <div key={user.id} className="bg-white p-4 rounded-2xl border border-orange-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                             <div className="flex items-center gap-3">
                               <div className={`p-2 rounded-xl ${
                                 user.role === 'master' 
                                   ? 'bg-rose-100 text-rose-600 border border-rose-200 shadow-xs' 
                                   : user.role === 'admin' 
                                     ? 'bg-orange-100 text-orange-600' 
                                     : 'bg-gray-100 text-gray-600'
                               }`}>
                                 {user.role === 'master' ? <Crown className="w-5 h-5 stroke-[2.5]" /> : user.role === 'admin' ? <Crown className="w-5 h-5" /> : <Mic2 className="w-5 h-5" />}
                               </div>
                               <div>
                                 <h4 className="font-bold text-gray-900">{user.name}</h4>
                                 <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                   <span className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider border ${
                                     user.role === 'master' 
                                       ? 'bg-rose-50 text-rose-600 border-rose-100' 
                                       : user.role === 'admin' 
                                         ? 'bg-orange-50 text-orange-600 border-orange-100' 
                                         : 'bg-gray-50 text-gray-600 border-gray-100'
                                   }`}>
                                     {user.role === 'master' ? 'Master (Acesso Total)' : user.role === 'admin' ? 'Administrador' : 'Visualizador'}
                                   </span>
                                   {(isMasterAdmin || user.createdBy === (userId || 'master')) && (
                                     <p className="text-[11px] text-gray-400 font-medium ml-1">
                                       Senha: <span className="font-mono text-gray-600">{user.password}</span>
                                     </p>
                                   )}
                                 </div>
                               </div>
                             </div>

                             <div className="flex items-center justify-between sm:justify-end gap-2.5 ml-11 sm:ml-0">
                               {/* Status Luz (Verde quando logado / Vermelho quando deslogado) */}
                               <button
                                 type="button"
                                 onClick={async () => {
                                   if (isOnline) {
                                     const confirmKick = window.confirm(`Deseja forçar a desconexão da sessão ativa de "${user.name}"?`);
                                     if (confirmKick) {
                                       try {
                                         await updateDoc(doc(db, 'access_users', user.id), {
                                           isOnline: false,
                                           currentSessionId: 'kick_' + Date.now()
                                         });
                                         alert(`Usuário "${user.name}" foi desconectado.`);
                                       } catch (error) {
                                         console.error("Erro ao derrubar sessão:", error);
                                       }
                                     }
                                   } else {
                                     alert(`Status: "${user.name}" está deslogado.`);
                                   }
                                 }}
                                 className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all cursor-pointer select-none active:scale-95 ${
                                   isOnline 
                                     ? 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100 shadow-[0_0_8px_rgba(34,197,94,0.1)]' 
                                     : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'
                                 }`}
                                 title={isOnline ? "Clique para derrubar a conexão deste usuário" : "Usuário deslogado"}
                               >
                                 <span className="relative flex h-2 w-2">
                                   {isOnline && (
                                     <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                   )}
                                   <span className={`relative inline-flex rounded-full h-2 w-2 ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                 </span>
                                 <span>
                                   {isOnline ? 'Logado' : 'Deslogado'}
                                 </span>
                               </button>

                               {user.role !== 'master' && (isMasterAdmin || user.createdBy === (userId || 'master')) && (
                                 <button
                                   type="button"
                                   onClick={() => handleOpenDeleteUserModal({ mode: 'single', user })}
                                   className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                                   title="Apagar login com senha do administrador"
                                 >
                                   <Trash2 className="w-4 h-4" />
                                 </button>
                               )}
                             </div>
                           </div>
                         );
                       })}
                     </>
                   );
                 })()}
             </div>
           </motion.div>
         )}


         {false && (
            <motion.div 
              key="events_panel"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="p-4"
            >
              <div className="bg-white border border-orange-200 rounded-3xl p-5 shadow-sm max-w-lg mx-auto">
                <div className="flex items-center gap-3 mb-6 pb-2 border-b border-orange-100">
                  <div className="p-2 bg-orange-100 text-orange-600 rounded-xl">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-extrabold text-orange-950 text-md uppercase">Novo Evento / Atividade</h2>
                    <p className="text-xs text-gray-400 font-bold uppercase mt-0.5">Adicionar um novo aviso ou data ao mural</p>
                  </div>
                </div>

                <form onSubmit={handleCreateEvent} className="flex flex-col gap-4">
                  <div>
                    <label className="block text-[11px] font-black text-orange-850 uppercase tracking-widest mb-1.5">
                      Nome do Evento
                    </label>
                    <input
                      type="text"
                      required
                      value={newEventName}
                      onChange={(e) => setNewEventName(e.target.value)}
                      placeholder="Ex: Noite de Louvor e Clamor"
                      className="w-full bg-orange-50/50 border border-orange-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 font-medium text-zinc-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-orange-850 uppercase tracking-widest mb-1.5">
                      Data ou Horário do Evento
                    </label>
                    <input
                      type="text"
                      required
                      value={newEventDate}
                      onChange={(e) => setNewEventDate(e.target.value)}
                      placeholder="Ex: Terça-feira, 03/12 às 19:30h"
                      className="w-full bg-orange-50/50 border border-orange-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 font-medium text-zinc-900"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={eventSaving}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-2xl py-3 font-extrabold text-xs uppercase tracking-widest shadow-md shadow-orange-500/20 active:scale-98 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    {eventSaving ? 'Salvando...' : 'Adicionar ao Mural'}
                  </button>
                </form>
              </div>

              {/* Listed Events */}
              <div className="bg-white border border-orange-200 rounded-3xl p-5 shadow-sm max-w-lg mx-auto mt-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-orange-100">
                  <h3 className="font-bold text-gray-950 text-xs uppercase tracking-widest">Eventos Ativos</h3>
                </div>

                {events.length === 0 ? (
                  <p className="text-xs text-gray-405 italic text-center py-6">Nenhum evento agendado recentemente.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {events.map(event => (
                      <div 
                        key={event.id}
                        className="flex items-center justify-between p-3.5 bg-orange-50/20 rounded-2xl border border-orange-100/60"
                      >
                        <div className="min-w-0 pr-2 flex-1 text-left">
                          <p className="font-extrabold text-sm text-gray-900 tracking-tight leading-tight">{event.name}</p>
                          <p className="text-[10px] font-bold text-orange-700 mt-1 uppercase tracking-wider">{event.date}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteEvent(event.id)}
                          className="p-2 text-gray-400 hover:text-red-500 rounded-full hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}


        </AnimatePresence>

        {/* Rodapé compartilhado em outras telas */}
        <div className="w-full text-center py-6 border-t border-orange-100/60 mt-8 select-none flex flex-col items-center justify-center gap-1.5 shrink-0 text-zinc-400 text-[10px] font-bold">
          <div>© 2026 catoliCifras • Versão 2.4</div>
        </div>
      </main>

      {/* Floating Action Buttons */}
      {viewMode === 'songs' && !editingSong && userRole === 'admin' && (
        <button 
          onClick={() => {
            setEditingSong({});
            setViewMode('edit-song');
          }}
          className="fixed right-6 bottom-16 w-14 h-14 bg-orange-600 text-white rounded-full flex items-center justify-center shadow-xl shadow-orange-300 active:scale-90 transition-transform z-20"
        >
          <Plus className="w-8 h-8" />
        </button>
      )}

      {activeTab === 'playlists' && viewMode === 'playlist-list' && userRole === 'admin' && (
        <button 
          onClick={() => {
            setEditingPlaylist({ songIds: [], transpositions: {} });
            setPlaylistSongSearchTerm('');
            setViewMode('edit-playlist');
          }}
          className="fixed right-6 bottom-16 w-14 h-14 bg-orange-600 text-white rounded-full flex items-center justify-center shadow-xl shadow-orange-300 active:scale-90 transition-transform z-20"
        >
          <Plus className="w-8 h-8" />
        </button>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-orange-600 rounded-none border-t border-orange-500/40 flex items-stretch justify-around px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] z-40 shadow-2xl shadow-orange-600/30">
        <button 
          onClick={() => {
            setActiveTab('songs');
            setViewMode('categories');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-0.5 transition-colors ${activeTab === 'songs' ? 'text-white' : 'text-orange-200'}`}
        >
          <Music className="w-4.5 h-4.5" />
          <span className="text-[8px] font-extrabold uppercase tracking-tight">Cifras</span>
        </button>
        <button 
          onClick={() => {
            setActiveTab('playlists');
            setViewMode('playlist-list');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-0.5 transition-colors ${activeTab === 'playlists' ? 'text-white' : 'text-orange-200'}`}
        >
          <ListMusic className="w-4.5 h-4.5" />
          <span className="text-[8px] font-extrabold uppercase tracking-tight">Playlists</span>
        </button>

        <button 
          onClick={() => {
            setActiveTab('liturgia');
            setViewMode('categories'); // fallback safe viewMode
          }}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-0.5 px-0.5 transition-colors ${activeTab === 'liturgia' ? 'text-white' : 'text-orange-200'}`}
        >
          <Church className="w-4.5 h-4.5 shrink-0" />
          <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-tight leading-[1.05] text-center">Liturgia e Sugestões</span>
        </button>

        <button 
          onClick={() => {
            setActiveTab('photos');
            setViewMode('photos');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-0.5 transition-colors ${activeTab === 'photos' ? 'text-white' : 'text-orange-200'}`}
        >
          <Calendar className="w-4.5 h-4.5" />
          <span className="text-[8px] font-extrabold uppercase tracking-tight">Eventos</span>
        </button>

        <button 
          onClick={() => {
            setActiveTab('video_aulas');
            setViewMode('video_aulas');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-0.5 transition-colors ${activeTab === 'video_aulas' ? 'text-white' : 'text-orange-200'}`}
        >
          <PlayCircle className="w-4.5 h-4.5" />
          <span className="text-[8px] font-extrabold uppercase tracking-tight">Vídeo Aulas</span>
        </button>






        {/* Suggestions Tab */}
        {userRole === 'admin' && (
          <button 
            onClick={() => {
              setActiveTab('users');
              setViewMode('manage-users');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-0.5 transition-colors ${activeTab === 'users' ? 'text-white' : 'text-orange-200'}`}
          >
            <Lock className="w-4.5 h-4.5" />
            <span className="text-[8px] font-extrabold uppercase tracking-tight">Acessos</span>
          </button>
        )}


      </nav>

      {/* Modals Cleaned Up */}

      {/* Popup Modal da Ferramenta de Sugestões de Músicas para a Missa */}
      <AnimatePresence>
        {activeTab === 'liturgia' && liturgiaSongsOpen && liturgiaSuggestionsResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setLiturgiaSongsOpen(false)}
            className="fixed inset-0 z-[48] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            role="dialog"
            aria-modal="true"
            aria-label="Sugestões de Músicas para a Missa"
          >
            <motion.div
              ref={liturgiaSongsRef}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[88dvh] bg-white rounded-2xl sm:rounded-3xl border-2 border-orange-200 shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Cabeçalho Fixo da Popup */}
              <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-orange-100 bg-white shrink-0 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <div className="bg-orange-100 text-orange-600 p-2 sm:p-2.5 rounded-xl sm:rounded-2xl shrink-0">
                      <ListMusic className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-zinc-900 text-sm sm:text-base leading-snug">
                        Sugestões de Músicas para a Missa
                      </h3>
                      <p className="text-[11px] text-gray-500 font-semibold mt-0.5 leading-snug">
                        {liturgiaSuggestionsResult.context.seasonLabel} • Cor {liturgiaSuggestionsResult.context.corLiturgica}
                        {liturgiaSuggestionsResult.context.salmoRef ? ` • ${liturgiaSuggestionsResult.context.salmoRef}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyLiturgiaSuggestions}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all flex items-center gap-1.5 cursor-pointer ${
                        liturgiaCopied
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200'
                      }`}
                    >
                      {liturgiaCopied ? <Check className="w-3.5 h-3.5" /> : <Clipboard className="w-3.5 h-3.5" />}
                      <span className="sm:hidden">{liturgiaCopied ? 'Copiado!' : 'Copiar'}</span>
                      <span className="hidden sm:inline">{liturgiaCopied ? 'Copiado!' : 'Copiar Roteiro'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiturgiaSongsOpen(false)}
                      className="w-9 h-9 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 transition-colors cursor-pointer"
                      title="Fechar sugestões"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Filtro por parte da Missa */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedMassMoment('all')}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                      selectedMassMoment === 'all'
                        ? 'bg-orange-600 text-white border-orange-600 shadow-2xs'
                        : 'bg-gray-50 hover:bg-orange-50 text-gray-700 border-gray-200'
                    }`}
                  >
                    Todas (7)
                  </button>
                  {MASS_MOMENTS.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setSelectedMassMoment(m.key)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                        selectedMassMoment === m.key
                          ? 'bg-orange-600 text-white border-orange-600 shadow-2xs'
                          : 'bg-gray-50 hover:bg-orange-50 text-gray-700 border-gray-200'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* Conteúdo Rolável da Popup */}
              <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 flex flex-col gap-4">
                {/* Painel Inline de Resultados / Vídeo do YouTube para a sugestão selecionada */}
                {(liturgiaYtLoading || liturgiaYtError || liturgiaYtResults.length > 0 || activeLiturgiaYtVideo) && (
                  <div
                    ref={liturgiaYtPanelRef}
                    className="bg-red-50/40 border border-red-200 rounded-2xl p-3.5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Youtube className="w-4 h-4 text-red-600 shrink-0" />
                        <span className="text-xs font-extrabold text-zinc-900 truncate">
                          Vídeos no YouTube: {liturgiaYtLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLiturgiaYtResults([]);
                          setLiturgiaYtError(null);
                          setLiturgiaYtLabel(null);
                          setActiveLiturgiaYtVideo(null);
                        }}
                        className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
                        title="Fechar busca do YouTube"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {liturgiaYtLoading && (
                      <p className="text-xs font-bold text-gray-600 py-2">
                        Buscando vídeos no YouTube para este momento da missa...
                      </p>
                    )}

                    {liturgiaYtError && (
                      <div className="bg-white border border-red-200 text-red-700 px-3 py-2 rounded-xl text-xs font-bold">
                        {liturgiaYtError}
                      </div>
                    )}

                    {activeLiturgiaYtVideo && (
                      <div className="bg-zinc-950 rounded-2xl overflow-hidden border border-red-500/70 shadow-md">
                        <div className="px-3 py-2 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-white truncate">
                              {activeLiturgiaYtVideo.title}
                            </p>
                            <p className="text-[10px] text-zinc-400 font-semibold truncate">
                              {activeLiturgiaYtVideo.channel}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={activeLiturgiaYtVideo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg transition-colors"
                              title="Abrir no YouTube"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => setActiveLiturgiaYtVideo(null)}
                              className="p-1.5 bg-zinc-800 hover:bg-red-600 text-zinc-200 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Fechar Vídeo"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="aspect-video w-full bg-black">
                          <iframe
                            key={activeLiturgiaYtVideo.id}
                            src={`https://www.youtube.com/embed/${activeLiturgiaYtVideo.id}?autoplay=1`}
                            title={activeLiturgiaYtVideo.title}
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    )}

                    {liturgiaYtResults.length > 0 && (
                      <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                        {liturgiaYtResults.slice(0, 6).map((video) => {
                          const isPlaying = activeLiturgiaYtVideo?.id === video.id;
                          return (
                            <div
                              key={video.id}
                              onClick={() => setActiveLiturgiaYtVideo(video)}
                              className={`flex items-center gap-3 p-2 rounded-xl border transition-all cursor-pointer ${
                                isPlaying
                                  ? 'bg-white border-red-400 shadow-xs'
                                  : 'bg-white/80 hover:bg-white border-red-100'
                              }`}
                            >
                              <div className="relative w-20 aspect-video rounded-lg overflow-hidden bg-zinc-900 shrink-0">
                                <img
                                  src={video.thumbnail}
                                  alt={video.title}
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                                  <Play className="w-3.5 h-3.5 text-white fill-current" />
                                </div>
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-extrabold text-zinc-900 line-clamp-2 leading-snug">
                                  {video.title}
                                </p>
                                <p className="text-[10px] text-gray-500 font-semibold truncate mt-0.5">
                                  {video.channel}{video.duration ? ` • ${video.duration}` : ''}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                                {userRole === 'admin' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLiturgiaSongsOpen(false);
                                      setEditingSong({
                                        title: video.title,
                                        category: liturgiaYtTargetCategory,
                                        youtubeUrl: video.url,
                                        content: ''
                                      });
                                      setActiveTab('songs');
                                      setViewMode('edit-song');
                                    }}
                                    className="px-2 py-1 bg-orange-100 hover:bg-orange-200 text-orange-800 rounded-lg text-[10px] font-black uppercase cursor-pointer"
                                    title={`Criar cifra em ${liturgiaYtTargetCategory}`}
                                  >
                                    + Cifra
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Lista das 7 Partes Litúrgicas da Missa */}
                <div className="flex flex-col gap-3.5">
                  {liturgiaSuggestionsResult.groups
                    .filter((g) => selectedMassMoment === 'all' || g.moment.key === selectedMassMoment)
                    .map((group, idx) => (
                      <div
                        key={group.moment.key}
                        className="rounded-2xl border border-orange-100 bg-orange-50/20 p-4 flex flex-col gap-3"
                      >
                        <div className="flex items-start sm:items-center justify-between gap-2 flex-wrap">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-lg bg-orange-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                                {selectedMassMoment === 'all'
                                  ? idx + 1
                                  : MASS_MOMENTS.findIndex((m) => m.key === group.moment.key) + 1}
                              </span>
                              <h4 className="font-extrabold text-zinc-900 text-sm">
                                {group.moment.label}
                              </h4>
                              {group.appSongs.length > 0 && (
                                <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                                  {group.appSongs.length} no app
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                              {group.moment.description}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleSearchLiturgiaYoutube(
                                group.defaultYoutubeQuery,
                                group.moment.label,
                                group.moment.appCategory
                              )
                            }
                            className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 text-[11px] font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                            title={`Buscar sugestões de ${group.moment.label} no YouTube`}
                          >
                            <Youtube className="w-3.5 h-3.5" />
                            <span>Buscar no YouTube</span>
                          </button>
                        </div>

                        {group.liturgicalNote && (
                          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2 text-[11px] font-semibold flex items-start gap-2">
                            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>{group.liturgicalNote}</span>
                          </div>
                        )}

                        {/* Cifras já cadastradas no Repertório do App */}
                        {group.appSongs.length > 0 && (
                          <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                              Cifras disponíveis no seu repertório
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {group.appSongs.map((appSong) => (
                                <button
                                  key={appSong.id}
                                  type="button"
                                  onClick={() => setViewingSong(appSong)}
                                  className="text-left p-2.5 rounded-xl bg-white hover:bg-emerald-50/70 border border-emerald-200 hover:border-emerald-400 transition-all flex items-center justify-between gap-2 shadow-2xs cursor-pointer group"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-zinc-900 truncate group-hover:text-emerald-800">
                                      {appSong.title}
                                    </p>
                                    <p className="text-[10px] text-gray-500 font-semibold truncate">
                                      {appSong.artist || appSong.category}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    {appSong.youtubeUrl && (
                                      <Youtube className="w-3.5 h-3.5 text-red-500" />
                                    )}
                                    <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                                      Abrir Cifra
                                    </span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Sugestões Litúrgicas Recomendadas para o Dia */}
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-700">
                            Sugestões recomendadas para este dia litúrgico
                          </span>
                          <div className="flex flex-col gap-2">
                            {group.curatedSuggestions.map((item, sIdx) => (
                              <div
                                key={sIdx}
                                className="p-2.5 rounded-xl bg-white border border-orange-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-extrabold text-zinc-900 leading-snug">
                                    {item.title}
                                  </p>
                                  <p className="text-[10px] text-orange-700 font-bold">
                                    {item.artist}
                                  </p>
                                  <p className="text-[11px] text-gray-500 font-medium mt-0.5 leading-snug">
                                    {item.reason}
                                  </p>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                  {item.matchedAppSong && (
                                    <button
                                      type="button"
                                      onClick={() => setViewingSong(item.matchedAppSong!)}
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer transition-colors"
                                    >
                                      <Music className="w-3 h-3" />
                                      <span>Abrir Cifra</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSearchLiturgiaYoutube(
                                        item.youtubeQuery,
                                        item.title,
                                        group.moment.appCategory
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    <Play className="w-3 h-3" />
                                    <span>Ouvir</span>
                                  </button>
                                  {userRole === 'admin' && !item.matchedAppSong && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setLiturgiaSongsOpen(false);
                                        setEditingSong({
                                          title: item.title.replace(/\([^)]*\)/g, '').trim(),
                                          artist: item.artist,
                                          category: group.moment.appCategory,
                                          content: ''
                                        });
                                        setActiveTab('songs');
                                        setViewMode('edit-song');
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer transition-colors"
                                      title={`Adicionar esta cifra na categoria ${group.moment.appCategory}`}
                                    >
                                      <Plus className="w-3 h-3" />
                                      <span>Cifra</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Screen Song Viewer */}
      <AnimatePresence>
        {viewingSong && (
          <FullScreenSong 
            song={songs.find(s => s.id === viewingSong.id) || viewingSong} 
            onClose={() => setViewingSong(null)} 
            isPlaylistMode={viewMode === 'view-playlist'}
            hideChords={viewMode === 'view-playlist' && playlistLyricsOnly}
            onToggleHideChords={() => setPlaylistLyricsOnly((prev) => !prev)}
            scrollSyncOwnerKey={scrollSyncOwnerKey}
            canSaveToCloud={userRole === 'admin'}
            onSaveScrollSync={handleSaveSongScrollSync}
            onSaveLineHighlights={handleSaveSongLineHighlights}
            initialTranspose={viewMode === 'view-playlist' && selectedPlaylist ? (selectedPlaylist.transpositions?.[viewingSong.id] || 0) : 0}
            onTransposeChange={(val) => handleTransposeChange(viewingSong.id, val)}
            onPrev={currentPlaylistSongIndex > 0 && viewMode === 'view-playlist' ? () => {
              const prevIndex = currentPlaylistSongIndex - 1;
              setCurrentPlaylistSongIndex(prevIndex);
              setViewingSong(playlistSongs[prevIndex]);
            } : undefined}
            onNext={currentPlaylistSongIndex < playlistSongs.length - 1 && viewMode === 'view-playlist' ? () => {
              const nextIndex = currentPlaylistSongIndex + 1;
              setCurrentPlaylistSongIndex(nextIndex);
              setViewingSong(playlistSongs[nextIndex]);
            } : undefined}
          />
        )}

        {/* Interactive Photo Lightbox */}
        {lightboxIndex !== null && lightboxPhotos[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-[9999] flex flex-col items-center justify-between p-4 backdrop-blur-md select-none"
            onClick={() => setLightboxIndex(null)}
          >
            {/* Lightbox Header */}
            <div className="w-full max-w-5xl flex items-center justify-between text-white pb-3 border-b border-white/10 z-10">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-orange-400 stroke-[2.5]" />
                <span className="font-black text-xs uppercase tracking-widest text-orange-405">
                  Visualizar Foto
                </span>
                <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full font-bold">
                  {lightboxIndex + 1} de {lightboxPhotos.length}
                </span>
              </div>
              <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => handleDownloadPhoto(lightboxPhotos[lightboxIndex].url, lightboxIndex, lightboxPhotos[lightboxIndex].description)}
                  className="p-2 sm:px-4 sm:py-2 bg-orange-655 hover:bg-orange-500 rounded-full sm:rounded-xl text-white flex items-center gap-2 text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg active:scale-95"
                  title="Baixar Foto"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Baixar</span>
                </button>
                <button
                  onClick={() => setLightboxIndex(null)}
                  className="p-2 bg-white/10 hover:bg-red-650 rounded-full text-white transition-colors cursor-pointer"
                  title="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Main Interactive Visualizer */}
            <div className="flex-grow w-full max-w-5xl flex items-center justify-between gap-4 py-4 relative" onClick={e => e.stopPropagation()}>
              {/* Left Arrow Button */}
              {lightboxPhotos.length > 1 && (
                <button
                  onClick={() => setLightboxIndex(prev => (prev !== null ? (prev - 1 + lightboxPhotos.length) % lightboxPhotos.length : 0))}
                  className="p-3 bg-white/5 hover:bg-orange-650 rounded-full text-white backdrop-blur-md transition-colors cursor-pointer absolute sm:static left-2 z-10 border border-white/5 active:scale-90"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-6 h-6 stroke-[3]" />
                </button>
              )}

              {/* Centered Image Frame with Fade/Zoom Transition Animation */}
              <div className="flex-1 h-full flex flex-col justify-center items-center relative overflow-hidden">
                <motion.img
                  key={lightboxIndex}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  src={lightboxPhotos[lightboxIndex].url || undefined}
                  alt={lightboxPhotos[lightboxIndex].description || "Visualização da Foto"}
                  className="max-h-[70vh] max-w-full object-contain rounded-2xl shadow-2xl border border-white/5"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Right Arrow Button */}
              {lightboxPhotos.length > 1 && (
                <button
                  onClick={() => setLightboxIndex(prev => (prev !== null ? (prev + 1) % lightboxPhotos.length : 0))}
                  className="p-3 bg-white/5 hover:bg-orange-650 rounded-full text-white backdrop-blur-md transition-colors cursor-pointer absolute sm:static right-2 z-10 border border-white/5 active:scale-90"
                  aria-label="Próxima foto"
                >
                  <ChevronRight className="w-6 h-6 stroke-[3]" />
                </button>
              )}
            </div>

            {/* Description Card & Action Bar at the Bottom */}
            <div className="w-full max-w-2xl bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-3 text-center sm:text-left sm:flex-row sm:items-center sm:justify-between mb-2 z-10 backdrop-blur-md" onClick={e => e.stopPropagation()}>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-orange-400 font-extrabold uppercase tracking-widest leading-none mb-1 flex items-center justify-center sm:justify-start gap-1">
                  {lightboxPhotos[lightboxIndex].instagramUrl ? (
                    <>
                      <Instagram className="w-3 h-3" />
                      Instagram • @paroquia_nsluz
                    </>
                  ) : (
                    'Momento Registrado'
                  )}
                </p>
                <p className={`text-sm font-bold text-white tracking-wide ${lightboxPhotos[lightboxIndex].instagramUrl ? 'line-clamp-4 whitespace-pre-line text-xs sm:text-sm font-semibold' : 'uppercase'}`}>
                  {lightboxPhotos[lightboxIndex].fullCaption || lightboxPhotos[lightboxIndex].description || "Momento da Celebração"}
                </p>
                {lightboxPhotos[lightboxIndex].date && (
                  <p className="text-[10.5px] text-gray-400 font-semibold mt-1">
                    {lightboxPhotos[lightboxIndex].instagramUrl ? 'Publicado em: ' : 'Celebração de: '}
                    <span className="text-orange-100 font-bold">{formatPhotoDate(lightboxPhotos[lightboxIndex].date)}</span>
                  </p>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
                {lightboxPhotos[lightboxIndex].instagramUrl && (
                  <a
                    href={lightboxPhotos[lightboxIndex].instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto py-2.5 px-4 bg-white/10 hover:bg-white/20 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-colors border border-white/20"
                  >
                    <Instagram className="w-4 h-4 text-orange-300" />
                    Ver no Instagram
                  </a>
                )}
                <button
                  onClick={() => handleDownloadPhoto(lightboxPhotos[lightboxIndex].url, lightboxIndex, lightboxPhotos[lightboxIndex].description)}
                  className="w-full sm:w-auto py-2.5 px-5 bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-505 hover:to-orange-400 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-md transition-transform hover:scale-102 active:scale-98 cursor-pointer border border-orange-400/20"
                >
                  <Download className="w-4 h-4" />
                  Baixar Foto
                </button>
              </div>
            </div>
          </motion.div>
        )}


        {/* Modal de Confirmação com Senha do Administrador para Apagar Logins */}
        {userDeleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
            onClick={() => {
              if (!deletingUsersLoading) {
                setUserDeleteTarget(null);
                setDeleteAdminPasswordInput('');
                setDeleteAdminPasswordError(null);
              }
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-orange-200"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-red-100 text-red-600">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Confirmar Exclusão</h3>
                    <p className="text-xs text-gray-500">
                      {userDeleteTarget.mode === 'single'
                        ? `Apagar o login "${userDeleteTarget.user.name}"`
                        : 'Apagar todos os logins criados'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={deletingUsersLoading}
                  onClick={() => {
                    setUserDeleteTarget(null);
                    setDeleteAdminPasswordInput('');
                    setDeleteAdminPasswordError(null);
                  }}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmDeleteAccessUsers} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">
                    Senha de Login do Administrador (somente números)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    required
                    autoFocus
                    value={deleteAdminPasswordInput}
                    onChange={e => {
                      setDeleteAdminPasswordInput(e.target.value.replace(/\D/g, ''));
                      if (deleteAdminPasswordError) setDeleteAdminPasswordError(null);
                    }}
                    placeholder="Digite sua senha numérica de administrador"
                    className="w-full bg-orange-50 border border-orange-200 px-4 py-3 rounded-2xl text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>

                {deleteAdminPasswordError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold px-4 py-2.5 rounded-2xl">
                    {deleteAdminPasswordError}
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={deletingUsersLoading}
                    onClick={() => {
                      setUserDeleteTarget(null);
                      setDeleteAdminPasswordInput('');
                      setDeleteAdminPasswordError(null);
                    }}
                    className="flex-1 py-3 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={deletingUsersLoading}
                    className="flex-1 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-200 transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                  >
                    {deletingUsersLoading ? 'Apagando...' : 'Confirmar Exclusão'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}

        {/* Modal: Adicionar Cifra à Playlist */}
        {playlistPickerSong && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm z-[9998] flex items-center justify-center p-4"
            onClick={() => setPlaylistPickerSong(null)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 12 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-orange-100 overflow-hidden flex flex-col max-h-[85vh]"
            >
              {/* Header */}
              <div className="px-5 py-4 bg-gradient-to-r from-orange-600 to-orange-500 text-white flex items-start justify-between gap-3">
                <div className="min-w-0 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                    <ListPlus className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-black text-base tracking-tight leading-tight">
                      Adicionar à Playlist
                    </h3>
                    <p className="text-xs text-orange-100 font-medium truncate mt-0.5">
                      {playlistPickerSong.title}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPlaylistPickerSong(null)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search & Feedback */}
              <div className="p-4 pb-2 space-y-2.5 border-b border-orange-50">
                {editablePlaylists.length > 0 && (
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={playlistPickerSearch}
                      onChange={e => setPlaylistPickerSearch(e.target.value)}
                      placeholder="Buscar playlist..."
                      className="w-full pl-9 pr-4 py-2 bg-orange-50/70 border border-orange-100 rounded-xl text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>
                )}

                {playlistPickerFeedback && (
                  <div className="bg-green-50 border border-green-200 text-green-700 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-2">
                    <Check className="w-4 h-4 shrink-0" />
                    <span className="truncate">{playlistPickerFeedback}</span>
                  </div>
                )}
              </div>

              {/* Playlists List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {(() => {
                  const matchingPlaylists = editablePlaylists.filter(p =>
                    (p.title || '').toLowerCase().includes(playlistPickerSearch.trim().toLowerCase())
                  );

                  if (editablePlaylists.length === 0) {
                    return (
                      <div className="py-8 text-center text-gray-400">
                        <ListMusic className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p className="text-sm font-bold text-gray-600">Nenhuma playlist criada ainda</p>
                        <p className="text-xs text-gray-400 mt-1">
                          Crie uma nova playlist abaixo para adicionar esta cifra.
                        </p>
                      </div>
                    );
                  }

                  if (matchingPlaylists.length === 0) {
                    return (
                      <div className="py-8 text-center text-gray-400">
                        <p className="text-sm font-medium">Nenhuma playlist encontrada</p>
                      </div>
                    );
                  }

                  return matchingPlaylists.map(playlist => {
                    const isIncluded = (playlist.songIds || []).includes(playlistPickerSong.id);
                    const isSavingThis = playlistPickerSavingId === playlist.id;
                    return (
                      <button
                        key={playlist.id}
                        type="button"
                        disabled={Boolean(playlistPickerSavingId)}
                        onClick={() => handleToggleSongInPlaylist(playlist, playlistPickerSong)}
                        className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer disabled:opacity-60 ${
                          isIncluded
                            ? 'bg-green-50/70 border-green-200 hover:bg-green-50'
                            : 'bg-white border-orange-100 hover:border-orange-300 hover:bg-orange-50/40'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isIncluded
                                ? 'bg-green-100 text-green-700'
                                : 'bg-orange-100/80 text-orange-600'
                            }`}
                          >
                            <ListMusic className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-gray-800 truncate">
                              {playlist.title}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-gray-500 font-medium">
                              <span>{(playlist.songIds || []).length} músicas</span>
                              {playlist.date && (
                                <>
                                  <span>•</span>
                                  <span>{playlist.date}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {isSavingThis ? (
                            <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                          ) : isIncluded ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-600 text-white text-[11px] font-bold">
                              <Check className="w-3.5 h-3.5" />
                              Na playlist
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-100 text-orange-700 text-[11px] font-bold">
                              <Plus className="w-3.5 h-3.5" />
                              Adicionar
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  });
                })()}
              </div>

              {/* Quick Create New Playlist */}
              <form
                onSubmit={handleQuickCreatePlaylistWithSong}
                className="p-4 pt-3 bg-orange-50/50 border-t border-orange-100 space-y-2"
              >
                <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest">
                  Ou criar nova playlist com esta cifra
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newQuickPlaylistTitle}
                    onChange={e => setNewQuickPlaylistTitle(e.target.value)}
                    placeholder="Nome da nova playlist..."
                    className="flex-1 px-3.5 py-2 bg-white border border-orange-200 rounded-xl text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                  <button
                    type="submit"
                    disabled={creatingQuickPlaylist || !newQuickPlaylistTitle.trim()}
                    className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                  >
                    {creatingQuickPlaylist ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    Criar
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}

      </AnimatePresence>

      <AutoMissaModal
        isOpen={autoMissaOpen}
        onClose={() => setAutoMissaOpen(false)}
        songs={accessibleSongs}
        onCreatePlaylist={handleCreateAutoMissaPlaylist}
        getCategoryIcon={getCategoryIcon}
      />
    </div>
  );
}

