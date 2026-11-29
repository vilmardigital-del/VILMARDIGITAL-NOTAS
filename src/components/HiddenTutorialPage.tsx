import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  BookOpen,
  PlayCircle,
  ListMusic,
  Clock,
  Search,
  Music,
  Smartphone,
  Youtube,
  Play,
  Pause,
  Plus,
  Save,
  Lock,
  Unlock,
  Camera,
  Video,
  Trash2,
  X,
  Check,
  Copy,
  ExternalLink,
  Church,
  Maximize2,
  CheckCircle2,
  ArrowRight,
  Hand,
  RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import heic2any from 'heic2any';
import { db } from '../lib/firebase';
import { AccessUser, TutorialMedia, TutorialMediaType, TutorialTopic } from '../types';

interface HiddenTutorialPageProps {
  onBackToLogin: () => void;
  tutorialMedia: TutorialMedia[];
  accessUsers: AccessUser[];
  initialAdminUnlocked?: boolean;
  initialAdminIdentifier?: string | null;
}

const TOPIC_OPTIONS: Array<{
  key: TutorialTopic;
  number: string;
  label: string;
  shortLabel: string;
  summary: string;
}> = [
  {
    key: 'geral',
    number: '01',
    label: 'Como utilizar o aplicativo',
    shortLabel: 'Usar o App',
    summary: 'Login, categorias de Missa e Grupo de Oração, leitura em tela cheia, troca de tom e uso off-line.',
  },
  {
    key: 'playlist',
    number: '02',
    label: 'Como criar a playlist',
    shortLabel: 'Criar Playlist',
    summary: 'Monte o roteiro completo da celebração, ajuste o tom individual de cada canto e navegue entre músicas.',
  },
  {
    key: 'sincronizar',
    number: '03',
    label: 'Como sincronizar a letra para dar Player',
    shortLabel: 'Sincronizar e Player',
    summary: 'Marque cada frase no ritmo da música, salve e controle o Play/Pause tocando no meio da tela.',
  },
  {
    key: 'sugestoes',
    number: '04',
    label: 'Como realizar busca de sugestão de músicas',
    shortLabel: 'Sugestão de Músicas',
    summary: 'Consulte sugestões por tempo litúrgico para os 7 momentos da Missa e busque melodias de Salmos no YouTube.',
  },
];

const extractYoutubeId = (url: string): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})(?:[?&#/].*)?$/i
  );
  return match ? match[1] : null;
};

const compressTutorialImage = async (file: File, maxSize = 960, quality = 0.72): Promise<string> => {
  let sourceFile: Blob = file;
  const isHeic =
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    /\.(heic|heif)$/i.test(file.name);

  if (isHeic) {
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.8 });
    sourceFile = Array.isArray(converted) ? converted[0] : converted;
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler a imagem'));
    reader.readAsDataURL(sourceFile);
  });

  return await new Promise<string>((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxSize || height > maxSize) {
        if (width >= height) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};

export const HiddenTutorialPage: React.FC<HiddenTutorialPageProps> = ({
  onBackToLogin,
  tutorialMedia,
  accessUsers,
  initialAdminUnlocked = false,
  initialAdminIdentifier = null,
}) => {
  const [activeFilter, setActiveFilter] = useState<'all' | TutorialTopic>('all');
  const [lightboxMedia, setLightboxMedia] = useState<TutorialMedia | null>(null);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Admin panel state (to add/remove photos or videos directly in this hidden page)
  const [showAdminAuth, setShowAdminAuth] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(initialAdminUnlocked);
  const [adminName, setAdminName] = useState(initialAdminIdentifier || '');
  const [adminPass, setAdminPass] = useState('');
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);

  // Upload/Add form state
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState<TutorialTopic>('geral');
  const [newMediaType, setNewMediaType] = useState<TutorialMediaType>('photo');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newPhotoDataUrl, setNewPhotoDataUrl] = useState('');
  const [newPhotoName, setNewPhotoName] = useState('');
  const [newVideoDataUrl, setNewVideoDataUrl] = useState('');
  const [newVideoFileName, setNewVideoFileName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [savingMedia, setSavingMedia] = useState(false);
  const [processingFile, setProcessingFile] = useState(false);
  const [formNotice, setFormNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visibleMedia = useMemo(() => {
    if (activeFilter === 'all') return tutorialMedia;
    return tutorialMedia.filter((item) => item.topic === activeFilter);
  }, [tutorialMedia, activeFilter]);

  const visibleTopics = useMemo(() => {
    if (activeFilter === 'all') return TOPIC_OPTIONS;
    return TOPIC_OPTIONS.filter((t) => t.key === activeFilter);
  }, [activeFilter]);

  const handleCopyHiddenUrl = async () => {
    const shareUrl = `${window.location.origin}/?guia=como-usar#como-usar`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleAdminUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = adminName.replace(/[^a-zA-ZÀ-ÿ]/g, '').trim().toLowerCase();
    const cleanPass = adminPass.replace(/\D/g, '').trim();

    const matchedAdmin = accessUsers.find(
      (u) =>
        (u.role === 'admin' || u.role === 'master') &&
        u.name.toLowerCase() === cleanUser &&
        u.password === cleanPass
    );

    if ((cleanUser === 'vilmardigital' && cleanPass === '4526') || matchedAdmin) {
      setAdminUnlocked(true);
      setShowAdminAuth(false);
      setAdminAuthError(null);
      setAdminPass('');
      if (matchedAdmin) {
        setAdminName(matchedAdmin.name);
      } else {
        setAdminName('Vilmardigital');
      }
    } else {
      setAdminAuthError('Login ou senha de administrador incorretos.');
    }
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingFile(true);
    setFormNotice(null);
    try {
      const compressed = await compressTutorialImage(file);
      if (compressed.length > 900000) {
        const smaller = await compressTutorialImage(file, 720, 0.52);
        setNewPhotoDataUrl(smaller);
      } else {
        setNewPhotoDataUrl(compressed);
      }
      setNewPhotoName(file.name);
    } catch (err: any) {
      setFormNotice({ type: 'error', text: err?.message || 'Não foi possível processar esta foto.' });
    } finally {
      setProcessingFile(false);
    }
  };

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormNotice(null);
    if (file.size > 650 * 1024) {
      setFormNotice({
        type: 'error',
        text: 'Vídeos enviados direto do aparelho precisam ter até 650 KB. Para vídeos maiores, publique no YouTube (pode ser Não Listado) e cole o link acima.',
      });
      return;
    }
    setProcessingFile(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Falha ao ler arquivo de vídeo.'));
        reader.readAsDataURL(file);
      });
      setNewVideoDataUrl(dataUrl);
      setNewVideoFileName(file.name);
      setNewVideoUrl('');
    } catch (err: any) {
      setFormNotice({ type: 'error', text: err?.message || 'Erro ao carregar vídeo.' });
    } finally {
      setProcessingFile(false);
    }
  };

  const handleSaveTutorialMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormNotice(null);

    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) {
      setFormNotice({ type: 'error', text: 'Informe um título para esta aula.' });
      return;
    }

    let finalUrl = '';
    let youtubeId: string | null = null;

    if (newMediaType === 'photo') {
      if (!newPhotoDataUrl) {
        setFormNotice({ type: 'error', text: 'Selecione uma foto ou captura de tela do aparelho.' });
        return;
      }
      finalUrl = newPhotoDataUrl;
    } else {
      const trimmedVideoUrl = newVideoUrl.trim();
      if (trimmedVideoUrl) {
        youtubeId = extractYoutubeId(trimmedVideoUrl);
        finalUrl = trimmedVideoUrl;
      } else if (newVideoDataUrl) {
        finalUrl = newVideoDataUrl;
      } else {
        setFormNotice({
          type: 'error',
          text: 'Cole o link de um vídeo do YouTube/MP4 ou selecione um vídeo curto do aparelho.',
        });
        return;
      }
    }

    setSavingMedia(true);
    try {
      await addDoc(collection(db, 'tutorial_media'), {
        title: trimmedTitle,
        topic: newTopic,
        mediaType: newMediaType,
        url: finalUrl,
        youtubeId: youtubeId || null,
        description: newDescription.trim() || null,
        ownerId: adminName || 'Vilmardigital',
        createdAt: serverTimestamp(),
      });

      setNewTitle('');
      setNewVideoUrl('');
      setNewPhotoDataUrl('');
      setNewPhotoName('');
      setNewVideoDataUrl('');
      setNewVideoFileName('');
      setNewDescription('');
      setFormNotice({ type: 'success', text: 'Aula salva e publicada na página oculta com sucesso!' });
    } catch (err: any) {
      setFormNotice({
        type: 'error',
        text: err?.message || 'Erro ao salvar a aula no banco de dados.',
      });
    } finally {
      setSavingMedia(false);
    }
  };

  const handleDeleteMedia = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tutorial_media', id));
    } catch (err) {
      console.error('Erro ao excluir mídia do tutorial:', err);
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const renderTopicVisualDiagram = (topicKey: TutorialTopic) => {
    if (topicKey === 'geral') {
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
            <span>Tela Principal e Leitura da Cifra</span>
            <span className="text-emerald-700 font-semibold">Visão Geral</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-white border border-orange-200 p-3 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center shrink-0">
                <Church className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-zinc-900 leading-tight">Cifras para Missa</p>
                <p className="text-[11px] text-zinc-500 leading-snug">Entrada, Ato penitência...</p>
              </div>
            </div>
            <div className="rounded-xl bg-white border border-orange-200 p-3 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center shrink-0">
                <Music className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-zinc-900 leading-tight">Grupo de Oração</p>
                <p className="text-[11px] text-zinc-500 leading-snug">Louvor, Adoração, Fé...</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-white border border-zinc-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-zinc-800">
              <span className="px-2 py-1 rounded bg-orange-50 border border-orange-200 text-orange-800">Tom: - / +</span>
              <span className="px-2 py-1 rounded bg-orange-50 border border-orange-200 text-orange-800">A- / A+</span>
              <span className="px-2 py-1 rounded bg-orange-600 text-white flex items-center gap-1">
                <Maximize2 className="w-3 h-3" /> Tela Cheia
              </span>
            </div>
            <span className="text-[11px] text-zinc-500 font-medium">Barra de controles ao abrir a cifra</span>
          </div>
        </div>
      );
    }

    if (topicKey === 'playlist') {
      return (
        <div className="rounded-xl border border-orange-200 bg-orange-50/30 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-bold text-orange-950">
            <span>Sequência para criar e tocar sua Playlist</span>
            <span className="text-orange-700 font-semibold">Aba Playlists</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-white border border-orange-100 p-3 flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-orange-600 text-white flex items-center justify-center shrink-0">
                <Plus className="w-4 h-4" />
              </span>
              <div>
                <p className="font-extrabold text-zinc-900">1. Toque no +</p>
                <p className="text-[11px] text-zinc-500">Dê nome e data</p>
              </div>
            </div>
            <div className="rounded-xl bg-white border border-orange-100 p-3 flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </span>
              <div>
                <p className="font-extrabold text-zinc-900">2. Marque as cifras</p>
                <p className="text-[11px] text-zinc-500">Na ordem da missa</p>
              </div>
            </div>
            <div className="rounded-xl bg-white border border-orange-100 p-3 flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-zinc-900 text-white flex items-center justify-center shrink-0 text-[11px] font-black">
                &lt; &gt;
              </span>
              <div>
                <p className="font-extrabold text-zinc-900">3. Avance fácil</p>
                <p className="text-[11px] text-zinc-500">Troque sem sair</p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (topicKey === 'sincronizar') {
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/35 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
            <span>Sincronização e Controle por Toque na Tela</span>
            <span className="text-emerald-700 font-semibold">Player Automático</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="px-2.5 py-1.5 rounded-lg bg-white border border-orange-200 text-orange-800 inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Sincronizar
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
            <span className="px-2.5 py-1.5 rounded-lg bg-orange-600 text-white inline-flex items-center gap-1.5">
              Marcar Próxima Frase
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
            <span className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white inline-flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Salvar
            </span>
          </div>
          <div className="rounded-xl bg-white border border-emerald-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-zinc-800 font-bold">
              <Hand className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Depois de salvo: toque em qualquer lugar no meio da tela para Play ou Pause</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-700 font-bold shrink-0">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Repete em ciclo</span>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-orange-200 bg-orange-50/30 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs font-bold text-orange-950">
          <span>Liturgia do Dia e Busca de Salmos</span>
          <span className="text-orange-700 font-semibold">Sugestões</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-white border border-orange-200 p-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 font-extrabold text-zinc-900">
              <ListMusic className="w-4 h-4 text-orange-600 shrink-0" />
              <span>Botão Sugestões de Músicas</span>
            </div>
            <p className="text-[11px] text-zinc-600 leading-relaxed">
              Na aba Liturgia sugestão de música, escolha a data e toque em Sugestões de Músicas para ver os 7 momentos da Missa.
            </p>
          </div>
          <div className="rounded-xl bg-white border border-red-200 p-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 font-extrabold text-zinc-900">
              <Youtube className="w-4 h-4 text-red-600 shrink-0" />
              <span>Localizar Salmos no YouTube</span>
            </div>
            <p className="text-[11px] text-zinc-600 leading-relaxed">
              Dentro da categoria Salmos, digite Ex: Melodia do Salmo 101 e toque em Localizar no YouTube.
            </p>
          </div>
        </div>
      </div>
    );
  };

  const renderTopicSteps = (topicKey: TutorialTopic) => {
    switch (topicKey) {
      case 'geral':
        return [
          'Na tela inicial, informe seu usuário (somente letras) e senha (somente números) e toque em Acessar Sistema.',
          'Na aba Cifras, escolha entre Cifras para Missa (Entrada, Ato penitência, Glória, Salmos, Ofertório, Comunhão, Final) ou Grupo de Oração, ou use a barra de pesquisa.',
          'Ao abrir uma música, use o cabeçalho para mudar o Tom (- / +) e abrir em Tela Cheia. No canto inferior direito você pode aumentar ou diminuir a fonte (A- / A+), copiar a letra ou abrir o vídeo do YouTube.',
          'O aplicativo funciona off-line após o primeiro acesso: cifras e playlists carregadas continuam disponíveis mesmo sem internet na igreja.',
        ];
      case 'playlist':
        return [
          'No menu inferior, toque em Playlists e depois no botão laranja + no canto inferior direito.',
          'Digite o título da celebração (ex: Missa Domingo 19h) e selecione a data.',
          'Use a busca para localizar e marcar as músicas desejadas na lista. Você também pode ajustar o tom salvo de cada música dentro da playlist.',
          'Toque em Salvar Playlist. Ao abrir uma música pela playlist, utilize os botões < e > na barra inferior para passar de uma música para a próxima sem voltar ao menu.',
        ];
      case 'sincronizar':
        return [
          'Abra a cifra desejada e toque no botão Sincronizar no cabeçalho superior (disponível para perfis autorizados).',
          'Inicie a música pelo player flutuante do YouTube (ou pelo cronômetro manual, se não houver vídeo). Caso queira, use Contar 1-4 antes de começar.',
          'Conforme a música avança, aperte Marcar Próxima Frase (ou toque diretamente sobre a frase da letra / tecla Espaço) no início de cada verso.',
          'Ao terminar todas as frases, toque em Salvar. Depois de salvo, basta tocar em qualquer lugar no meio da tela para dar Play ou Pause. Ao concluir a última frase, a leitura recomeça automaticamente do início até você pausar ou sair.',
        ];
      case 'sugestoes':
        return [
          'No menu inferior, acesse a aba Liturgia sugestão de música e selecione a data da Missa nas setas ou no calendário.',
          'Toque no botão Sugestões de Músicas abaixo da data para abrir a janela com recomendações para Entrada, Ato Penitencial, Glória, Salmo, Ofertório, Comunhão e Final.',
          'Dentro da janela, filtre pelo momento desejado, toque em Abrir Cifra para músicas já cadastradas no seu repertório, em Ouvir / Buscar no YouTube para escutar melodias ou em Copiar Roteiro.',
          'Para buscar somente a melodia do salmo do dia, entre em Cifras > Cifras para Missa > Salmos e pesquise no quadro Localizar Salmos no YouTube (ex: Melodia do Salmo 101).',
        ];
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-zinc-900 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200 px-4 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToLogin}
              className="px-3 py-2 rounded-xl bg-zinc-100 hover:bg-orange-50 text-zinc-800 hover:text-orange-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Voltar ao Login</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-outfit font-extrabold text-sm sm:text-base text-zinc-950 truncate">
                Central de Ajuda · catoliCifras
              </h1>
              <p className="text-[11px] text-zinc-500 font-medium truncate">
                Guia prático em fotos, vídeos e passo a passo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminUnlocked ? (
              <>
                <button
                  type="button"
                  onClick={handleCopyHiddenUrl}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                    copiedLink
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'
                  }`}
                  title="Copiar link direto desta página oculta"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{copiedLink ? 'Link copiado' : 'Copiar link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminUnlocked(false)}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Modo Admin</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowAdminAuth((prev) => !prev);
                  setAdminAuthError(null);
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Área do administrador para adicionar fotos ou vídeos de aula"
              >
                <Lock className="w-3.5 h-3.5 text-zinc-500" />
                <span className="hidden sm:inline">Gerenciar Aulas</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        {/* Hero Intro */}
        <section className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4 max-w-2xl">
            <img
              src="/assets/aistudio/IMG_3533_e60df95e.jpeg"
              alt="Paróquia Nossa Senhora da Luz"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-emerald-200 shrink-0"
            />
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-emerald-700">
                Página exclusiva de treinamento · Acesso pela tela inicial
              </span>
              <h2 className="font-outfit font-extrabold text-xl sm:text-2xl text-zinc-950 leading-tight text-balance">
                Aprenda a usar todos os recursos do catoliCifras
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Veja abaixo as aulas em foto e vídeo e o guia passo a passo para navegar nas cifras, montar playlists, sincronizar letras com o Player e buscar sugestões musicais para a Missa.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToLogin}
            className="px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-sm transition-colors cursor-pointer shrink-0 flex items-center justify-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>Ir para o Login</span>
          </button>
        </section>

        {/* Admin Auth Drawer */}
        <AnimatePresence>
          {showAdminAuth && !adminUnlocked && (
            <motion.section
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="bg-white rounded-2xl border border-orange-200 p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm text-zinc-900">Acesso Administrativo das Aulas</h3>
                  <p className="text-xs text-zinc-500">
                    Entre com seu login e senha de administrador para publicar ou remover fotos e vídeos nesta página oculta.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdminAuth(false)}
                  className="p-2 text-zinc-400 hover:text-zinc-700 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleAdminUnlock} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value.replace(/[^a-zA-ZÀ-ÿ]/g, ''))}
                  placeholder="Usuário admin (somente letras)"
                  className="bg-stone-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-xs font-bold outline-none focus:border-emerald-500"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value.replace(/\D/g, ''))}
                  placeholder="Senha (somente números)"
                  className="bg-stone-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-xs font-bold outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl px-4 py-2.5 cursor-pointer transition-colors"
                >
                  Desbloquear Edição
                </button>
              </form>
              {adminAuthError && (
                <p className="text-xs font-bold text-red-600">{adminAuthError}</p>
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {/* Admin Upload / Add Photo or Video Form */}
        {adminUnlocked && (
          <section className="bg-white rounded-2xl border border-emerald-200 p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h3 className="font-extrabold text-base text-zinc-950">Publicar Foto ou Vídeo de Aula</h3>
                <p className="text-xs text-zinc-500">
                  Todo conteúdo salvo aqui fica disponível imediatamente para quem abrir esta página pela tela de login.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setNewMediaType('photo')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    newMediaType === 'photo' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Foto / Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewMediaType('video')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    newMediaType === 'video' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Vídeo</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveTutorialMedia} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-zinc-700">Título da aula</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex: Como sincronizar frase por frase no Player"
                  className="bg-stone-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-zinc-700">Tema correspondente</label>
                <select
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value as TutorialTopic)}
                  className="bg-stone-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                >
                  {TOPIC_OPTIONS.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.number}. {t.label}
                    </option>
                  ))}
                </select>
              </div>

              {newMediaType === 'photo' ? (
                <div className="md:col-span-2 flex flex-col gap-2">
                  <label className="text-xs font-bold text-zinc-700">
                    Foto ou captura de tela do aplicativo
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="px-4 py-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 text-xs font-extrabold cursor-pointer inline-flex items-center gap-2 transition-colors">
                      <Camera className="w-4 h-4" />
                      <span>{processingFile ? 'Processando imagem...' : 'Escolher Foto do Aparelho'}</span>
                      <input
                        type="file"
                        accept="image/*,.heic,.heif"
                        onChange={handlePhotoFileChange}
                        className="hidden"
                      />
                    </label>
                    {newPhotoName && (
                      <span className="text-xs font-semibold text-emerald-700">{newPhotoName}</span>
                    )}
                  </div>
                  {newPhotoDataUrl && (
                    <img
                      src={newPhotoDataUrl}
                      alt="Prévia da foto de aula"
                      className="max-h-48 rounded-xl border border-zinc-200 object-contain bg-zinc-50 w-fit"
                    />
                  )}
                </div>
              ) : (
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-zinc-700">
                      Link do vídeo (YouTube ou MP4 direto)
                    </label>
                    <input
                      type="text"
                      value={newVideoUrl}
                      onChange={(e) => {
                        setNewVideoUrl(e.target.value);
                        if (e.target.value.trim()) {
                          setNewVideoDataUrl('');
                          setNewVideoFileName('');
                        }
                      }}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="bg-stone-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-zinc-700">
                      Ou enviar vídeo curto do aparelho (até 650 KB)
                    </label>
                    <label className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-zinc-800 border border-zinc-200 text-xs font-bold cursor-pointer inline-flex items-center gap-2 w-fit transition-colors">
                      <Video className="w-4 h-4" />
                      <span>{newVideoFileName || 'Selecionar Vídeo Curto'}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        onChange={handleVideoFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="md:col-span-2 flex flex-col gap-1">
                <label className="text-xs font-bold text-zinc-700">Explicação / legenda (opcional)</label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Descreva rapidamente o que o vídeo ou a imagem mostra..."
                  className="bg-stone-50 border border-zinc-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {formNotice && (
                <div
                  className={`md:col-span-2 px-4 py-2.5 rounded-xl text-xs font-bold border ${
                    formNotice.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {formNotice.text}
                </div>
              )}

              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingMedia || processingFile}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs uppercase tracking-wider cursor-pointer transition-colors"
                >
                  {savingMedia ? 'Publicando...' : 'Publicar na Página Oculta'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Filter Controls */}
        <nav aria-label="Filtrar aulas por assunto" className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
              activeFilter === 'all'
                ? 'bg-orange-600 text-white border-orange-600'
                : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
            }`}
          >
            Todos os Guias (4)
          </button>
          {TOPIC_OPTIONS.map((topic) => (
            <button
              key={topic.key}
              type="button"
              onClick={() => setActiveFilter(topic.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                activeFilter === topic.key
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
              }`}
            >
              {topic.number}. {topic.shortLabel}
            </button>
          ))}
        </nav>

        {/* Uploaded Photos & Videos Gallery (if any exist) */}
        {visibleMedia.length > 0 && (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-outfit font-extrabold text-lg text-zinc-950">
                Aulas em Fotos e Vídeos
              </h3>
              <span className="text-xs font-semibold text-zinc-500">
                {visibleMedia.length} {visibleMedia.length === 1 ? 'material disponível' : 'materiais disponíveis'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleMedia.map((item) => {
                const topicMeta = TOPIC_OPTIONS.find((t) => t.key === item.topic);
                const ytId = item.mediaType === 'video' ? item.youtubeId || extractYoutubeId(item.url) : null;
                const isPlaying = playingVideoId === item.id;

                return (
                  <article
                    key={item.id}
                    className="bg-white rounded-2xl border border-zinc-200 overflow-hidden flex flex-col"
                  >
                    {item.mediaType === 'photo' ? (
                      <button
                        type="button"
                        onClick={() => setLightboxMedia(item)}
                        className="relative aspect-video w-full bg-zinc-950 overflow-hidden group cursor-pointer"
                      >
                        <img
                          src={item.url}
                          alt={item.title}
                          className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-200"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end justify-between p-3 text-white text-xs font-bold">
                          <span>Toque para ampliar foto</span>
                          <Maximize2 className="w-4 h-4" />
                        </div>
                      </button>
                    ) : ytId ? (
                      isPlaying ? (
                        <div className="aspect-video w-full bg-black">
                          <iframe
                            src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                            title={item.title}
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPlayingVideoId(item.id)}
                          className="relative aspect-video w-full bg-zinc-950 overflow-hidden group cursor-pointer"
                        >
                          <img
                            src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                            <span className="w-14 h-14 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                              <Play className="w-6 h-6 fill-current ml-0.5" />
                            </span>
                          </div>
                        </button>
                      )
                    ) : (
                      <div className="aspect-video w-full bg-black">
                        <video
                          src={item.url}
                          controls
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}

                    <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium">
                          <span>{topicMeta ? `${topicMeta.number}. ${topicMeta.shortLabel}` : 'Tutorial'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.mediaType === 'photo' ? 'Foto' : 'Vídeo'}</span>
                        </div>
                        <h4 className="font-extrabold text-sm sm:text-base text-zinc-950 mt-0.5 leading-snug">
                          {item.title}
                        </h4>
                        {item.description && (
                          <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-zinc-100 text-xs">
                        {ytId ? (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-red-600 hover:underline font-bold inline-flex items-center gap-1"
                          >
                            <span>Abrir no YouTube</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-zinc-400 font-medium">Material do aplicativo</span>
                        )}

                        {adminUnlocked && (
                          confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteMedia(item.id)}
                                className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold text-[11px] cursor-pointer"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-700 font-bold text-[11px] cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="p-1.5 text-zinc-400 hover:text-red-600 rounded-lg cursor-pointer transition-colors"
                              title="Excluir material"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Step-by-Step Illustrated Guides */}
        <section className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h3 className="font-outfit font-extrabold text-lg text-zinc-950">
              Guia Visual Passo a Passo
            </h3>
            <span className="text-xs font-medium text-zinc-500">
              4 módulos completos
            </span>
          </div>

          <div className="flex flex-col gap-5">
            {visibleTopics.map((topic) => {
              const steps = renderTopicSteps(topic.key);
              const topicMediaCount = tutorialMedia.filter((m) => m.topic === topic.key).length;

              return (
                <article
                  key={topic.key}
                  className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-orange-700">
                        <span>Módulo {topic.number}</span>
                        {topicMediaCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {topicMediaCount} {topicMediaCount === 1 ? 'mídia anexada' : 'mídias anexadas'}
                            </span>
                          </>
                        )}
                      </div>
                      <h4 className="font-outfit font-extrabold text-lg text-zinc-950 mt-0.5">
                        {topic.label}
                      </h4>
                      <p className="text-sm text-zinc-600 mt-1 leading-relaxed">
                        {topic.summary}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Visual Map */}
                  {renderTopicVisualDiagram(topic.key)}

                  {/* Numbered Steps */}
                  <ol className="flex flex-col gap-3 pt-1">
                    {steps.map((stepText, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-full bg-orange-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <p className="text-sm text-zinc-800 leading-relaxed flex-1">
                          {stepText}
                        </p>
                      </li>
                    ))}
                  </ol>
                </article>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA */}
        <footer className="bg-white rounded-2xl border border-zinc-200 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-sm font-semibold text-zinc-700">
              Pronto para começar? Volte para a tela inicial e acesse com seu usuário e senha.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToLogin}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-xs uppercase tracking-wider cursor-pointer transition-colors shrink-0"
          >
            Voltar ao Login
          </button>
        </footer>
      </main>

      {/* Lightbox for Enlarged Tutorial Photos */}
      <AnimatePresence>
        {lightboxMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxMedia(null)}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex flex-col items-center justify-between p-4"
          >
            <div className="w-full max-w-4xl flex items-center justify-between text-white pb-3 border-b border-white/10">
              <div className="min-w-0 pr-3">
                <h4 className="font-bold text-sm truncate">{lightboxMedia.title}</h4>
                {lightboxMedia.description && (
                  <p className="text-xs text-zinc-300 truncate">{lightboxMedia.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxMedia(null)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 w-full max-w-4xl flex items-center justify-center py-4" onClick={(e) => e.stopPropagation()}>
              <img
                src={lightboxMedia.url}
                alt={lightboxMedia.title}
                className="max-h-[82dvh] max-w-full object-contain rounded-xl"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
