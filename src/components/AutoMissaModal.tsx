import React, { useMemo, useState, useEffect } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import {
  Sparkles,
  X,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Search,
  Check,
  Music,
  Calendar,
  Trash2,
  RotateCcw,
  Loader2,
  ListChecks,
} from 'lucide-react';
import { Song } from '../types';
import {
  MassAutoSlotItem,
  generateAutoMissaItems,
  pickSongForSlot,
  moveArrayItem,
  getDefaultMassTitle,
  getTodayIsoLocal,
  getCategoryCandidatesCount,
  saveAutoMissaHistory,
} from '../lib/autoMissaUtils';

interface AutoMissaModalProps {
  isOpen: boolean;
  onClose: () => void;
  songs: Song[];
  onCreatePlaylist: (payload: {
    title: string;
    date: string;
    songIds: string[];
  }) => Promise<void>;
  getCategoryIcon?: (category: Song['category'], className?: string) => React.ReactNode;
}

interface SlotReorderRowProps {
  item: MassAutoSlotItem;
  index: number;
  total: number;
  song: Song | null;
  isActive: boolean;
  candidatesCount: number;
  onSelect: () => void;
  onShuffle: () => void;
  onOpenPicker: () => void;
  onToggleSkip: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  getCategoryIcon?: (category: Song['category'], className?: string) => React.ReactNode;
}

const SlotReorderRow: React.FC<SlotReorderRowProps> = ({
  item,
  index,
  total,
  song,
  isActive,
  candidatesCount,
  onSelect,
  onShuffle,
  onOpenPicker,
  onToggleSkip,
  onMoveUp,
  onMoveDown,
  getCategoryIcon,
}) => {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={dragControls}
      className={`rounded-2xl border transition-all select-none ${
        isActive
          ? 'bg-orange-50 border-orange-400 shadow-sm ring-1 ring-orange-300/60'
          : song
          ? 'bg-white border-orange-200/80'
          : 'bg-gray-50 border-dashed border-gray-300 opacity-75'
      }`}
    >
      <div className="flex items-center gap-2 px-2.5 py-2.5">
        {/* Drag handle */}
        <button
          type="button"
          onPointerDown={(e) => dragControls.start(e)}
          className="p-1 text-gray-400 hover:text-orange-600 cursor-grab active:cursor-grabbing touch-none shrink-0"
          aria-label={`Arrastar ${item.label}`}
          title="Arrastar para mudar posição"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        {/* Position badge */}
        <button
          type="button"
          onClick={onSelect}
          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 transition-colors cursor-pointer ${
            isActive
              ? 'bg-orange-600 text-white'
              : song
              ? 'bg-orange-100 text-orange-700'
              : 'bg-gray-200 text-gray-500'
          }`}
        >
          {index + 1}
        </button>

        {/* Slot label & song info */}
        <button
          type="button"
          onClick={onSelect}
          className="flex-1 min-w-0 text-left cursor-pointer"
        >
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-700">
              {item.label}
            </span>
            {song && getCategoryIcon && (
              <span className="text-orange-500 shrink-0">
                {getCategoryIcon(song.category, 'w-3 h-3')}
              </span>
            )}
          </div>
          {song ? (
            <p className="text-xs sm:text-sm font-bold text-gray-900 truncate leading-tight">
              {song.title}
            </p>
          ) : (
            <p className="text-xs font-semibold text-gray-400 italic truncate">
              {candidatesCount === 0
                ? 'Sem cifra nesta categoria'
                : 'Não selecionada (pulada)'}
            </p>
          )}
        </button>

        {/* Quick actions */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            className="p-1 rounded-lg text-gray-400 hover:text-orange-600 hover:bg-orange-100/70 disabled:opacity-25 cursor-pointer disabled:cursor-default"
            title="Subir posição"
            aria-label={`Subir ${item.label}`}
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === total - 1}
            className="p-1 rounded-lg text-gray-400 hover:text-orange-600 hover:bg-orange-100/70 disabled:opacity-25 cursor-pointer disabled:cursor-default"
            title="Descer posição"
            aria-label={`Descer ${item.label}`}
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onShuffle}
            disabled={candidatesCount === 0}
            className="p-1.5 rounded-lg text-orange-600 hover:bg-orange-100 disabled:opacity-25 cursor-pointer disabled:cursor-default"
            title="Sortear outra música"
            aria-label={`Sortear outra para ${item.label}`}
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenPicker}
            className="p-1.5 rounded-lg text-gray-500 hover:text-orange-600 hover:bg-orange-100 cursor-pointer"
            title="Escolher manualmente"
            aria-label={`Escolher música para ${item.label}`}
          >
            <Search className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleSkip}
            className={`p-1.5 rounded-lg cursor-pointer ${
              song
                ? 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                : 'text-emerald-600 hover:bg-emerald-50'
            }`}
            title={song ? 'Remover da missa' : 'Sortear e incluir'}
            aria-label={song ? `Remover ${item.label}` : `Incluir ${item.label}`}
          >
            {song ? <Trash2 className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </Reorder.Item>
  );
};

export const AutoMissaModal: React.FC<AutoMissaModalProps> = ({
  isOpen,
  onClose,
  songs,
  onCreatePlaylist,
  getCategoryIcon,
}) => {
  const [date, setDate] = useState<string>(() => getTodayIsoLocal());
  const [title, setTitle] = useState<string>(() => getDefaultMassTitle(getTodayIsoLocal()));
  const [titleManuallyEdited, setTitleManuallyEdited] = useState(false);
  const [items, setItems] = useState<MassAutoSlotItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerOnlyCategory, setPickerOnlyCategory] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const songsById = useMemo(() => {
    const map = new Map<string, Song>();
    for (const s of songs) map.set(s.id, s);
    return map;
  }, [songs]);

  // Generate fresh suggestions every time modal opens
  useEffect(() => {
    if (!isOpen) return;
    const today = getTodayIsoLocal();
    setDate(today);
    setTitle(getDefaultMassTitle(today));
    setTitleManuallyEdited(false);
    setItems(generateAutoMissaItems(songs));
    setActiveIndex(0);
    setPickerSlotId(null);
    setPickerSearch('');
    setPickerOnlyCategory(true);
    setErrorMsg(null);
  }, [isOpen]);

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    if (!titleManuallyEdited) {
      setTitle(getDefaultMassTitle(nextDate));
    }
  };

  const handleShuffleAll = () => {
    setItems(generateAutoMissaItems(songs));
    setActiveIndex(0);
    setErrorMsg(null);
  };

  const handleShuffleSlot = (slotId: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.slotId === slotId);
      if (!target) return prev;
      const excludeIds = new Set<string>();
      for (const i of prev) {
        if (i.songId && i.slotId !== slotId) {
          excludeIds.add(i.songId);
        }
      }
      // Exclude current song too when there's more than 1 option so the user sees a new pick
      const recentIds = target.songId ? [target.songId] : [];
      const chosen = pickSongForSlot(target.categories, songs, excludeIds, recentIds);
      if (!chosen) return prev;
      return prev.map((i) =>
        i.slotId === slotId ? { ...i, songId: chosen.id } : i
      );
    });
  };

  const handleToggleSkipSlot = (slotId: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.slotId === slotId);
      if (!target) return prev;
      if (target.songId) {
        return prev.map((i) => (i.slotId === slotId ? { ...i, songId: null } : i));
      }
      const excludeIds = new Set<string>(
        prev.filter((i) => i.songId && i.slotId !== slotId).map((i) => i.songId as string)
      );
      const chosen = pickSongForSlot(target.categories, songs, excludeIds, []);
      if (!chosen) {
        setPickerSlotId(slotId);
        setPickerOnlyCategory(false);
        return prev;
      }
      return prev.map((i) => (i.slotId === slotId ? { ...i, songId: chosen.id } : i));
    });
  };

  const handlePickManualSong = (slotId: string, songId: string) => {
    setItems((prev) => prev.map((i) => (i.slotId === slotId ? { ...i, songId } : i)));
    setPickerSlotId(null);
    setPickerSearch('');
  };

  const handleMoveSlot = (fromIndex: number, toIndex: number) => {
    setItems((prev) => moveArrayItem(prev, fromIndex, toIndex));
    if (activeIndex === fromIndex) {
      setActiveIndex(toIndex);
    } else if (fromIndex < activeIndex && toIndex >= activeIndex) {
      setActiveIndex(activeIndex - 1);
    } else if (fromIndex > activeIndex && toIndex <= activeIndex) {
      setActiveIndex(activeIndex + 1);
    }
  };

  const activeItem = items[activeIndex] || null;
  const activeSong = activeItem?.songId ? songsById.get(activeItem.songId) || null : null;
  const activeCandidatesCount = activeItem
    ? getCategoryCandidatesCount(activeItem.categories, songs)
    : 0;

  const pickerSlot = pickerSlotId
    ? items.find((i) => i.slotId === pickerSlotId) || null
    : null;

  const pickerSongs = useMemo(() => {
    if (!pickerSlot) return [];
    const term = pickerSearch.trim().toLowerCase();
    return songs
      .filter((s) =>
        pickerOnlyCategory ? pickerSlot.categories.includes(s.category) : true
      )
      .filter((s) => {
        if (!term) return true;
        return (
          (s.title || '').toLowerCase().includes(term) ||
          (s.artist || '').toLowerCase().includes(term) ||
          (s.category || '').toLowerCase().includes(term)
        );
      })
      .sort((a, b) =>
        (a.title || '').localeCompare(b.title || '', 'pt-BR', { sensitivity: 'base' })
      );
  }, [pickerSlot, songs, pickerSearch, pickerOnlyCategory]);

  const selectedCount = items.filter((i) => i.songId && songsById.has(i.songId)).length;

  const handleSave = async () => {
    const finalSongIds = items
      .map((i) => i.songId)
      .filter((id): id is string => Boolean(id && songsById.has(id)));

    if (finalSongIds.length === 0) {
      setErrorMsg('Selecione pelo menos uma música para criar a playlist da Missa.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      await onCreatePlaylist({
        title: title.trim() || getDefaultMassTitle(date),
        date: date || getTodayIsoLocal(),
        songIds: finalSongIds,
      });
      saveAutoMissaHistory(items);
      onClose();
    } catch (err) {
      console.error('Erro ao criar Missa automática:', err);
      setErrorMsg('Não foi possível salvar a playlist agora. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-2xl max-h-[94vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-orange-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-orange-600 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold leading-tight truncate">
                Nova Missa — Auto Escala
              </h2>
              <p className="text-xs text-orange-100 truncate">
                10 momentos escolhidos automaticamente • reordene como quiser
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/15 text-white cursor-pointer shrink-0"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4 bg-gradient-to-b from-orange-50/60 to-white">
          {/* Title & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-gray-600 mb-1">
                Nome da Missa
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitleManuallyEdited(true);
                  setTitle(e.target.value);
                }}
                placeholder="Ex: Missa de Domingo (19h)"
                className="w-full h-10 bg-white border border-orange-200 rounded-xl px-3 text-sm font-semibold text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-gray-600 mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-orange-600" />
                Data
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full h-10 bg-white border border-orange-200 rounded-xl px-3 text-sm font-semibold text-gray-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none"
              />
            </div>
          </div>

          {/* Step-by-step (Uma a Uma) Spotlight Card */}
          {activeItem && !pickerSlot && (
            <div className="bg-white rounded-2xl border-2 border-orange-300 p-3.5 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-lg bg-orange-600 text-white text-[10px] font-black uppercase tracking-wider shrink-0">
                    {activeIndex + 1} / {items.length}
                  </span>
                  <span className="text-sm font-extrabold text-gray-900 truncate">
                    {activeItem.label}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                    disabled={activeIndex === 0}
                    className="p-1.5 rounded-lg border border-orange-200 text-orange-700 hover:bg-orange-50 disabled:opacity-30 cursor-pointer disabled:cursor-default"
                    title="Momento anterior"
                    aria-label="Momento anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => Math.min(items.length - 1, prev + 1))
                    }
                    disabled={activeIndex === items.length - 1}
                    className="p-1.5 rounded-lg border border-orange-200 text-orange-700 hover:bg-orange-50 disabled:opacity-30 cursor-pointer disabled:cursor-default"
                    title="Próximo momento"
                    aria-label="Próximo momento"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-orange-50/70 rounded-xl p-3 border border-orange-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-orange-600/10 text-orange-600 flex items-center justify-center shrink-0">
                  {activeSong && getCategoryIcon ? (
                    getCategoryIcon(activeSong.category, 'w-4 h-4')
                  ) : (
                    <Music className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  {activeSong ? (
                    <>
                      <p className="text-sm font-extrabold text-gray-900 truncate">
                        {activeSong.title}
                      </p>
                      <p className="text-[11px] text-gray-500 font-medium truncate">
                        {activeSong.category}
                        {activeSong.artist ? ` • ${activeSong.artist}` : ''}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-semibold text-gray-500 italic">
                      {activeCandidatesCount === 0
                        ? `Nenhuma música cadastrada em "${activeItem.categories[0]}". Toque em Escolher outra.`
                        : 'Momento removido da Missa. Toque em Incluir ou Escolher outra.'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleShuffleSlot(activeItem.slotId)}
                  disabled={activeCandidatesCount === 0}
                  className="flex-1 min-w-[120px] h-9 px-3 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-800 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Trocar sugestão
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPickerSlotId(activeItem.slotId);
                    setPickerSearch('');
                    setPickerOnlyCategory(activeCandidatesCount > 0);
                  }}
                  className="flex-1 min-w-[120px] h-9 px-3 rounded-xl bg-white hover:bg-gray-50 border border-orange-200 text-gray-800 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-orange-600" />
                  Escolher outra
                </button>
                {activeIndex < items.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => prev + 1)}
                    className="h-9 px-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    Próxima
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Manual Song Picker Panel */}
          {pickerSlot && (
            <div className="bg-white rounded-2xl border-2 border-orange-400 p-3.5 shadow-md flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-orange-600">
                    Trocar música de
                  </p>
                  <h3 className="text-sm font-extrabold text-gray-900 truncate">
                    {pickerSlot.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPickerSlotId(null);
                    setPickerSearch('');
                  }}
                  className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 cursor-pointer"
                  aria-label="Fechar busca"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Buscar música ou artista..."
                  autoFocus
                  className="w-full h-9 bg-orange-50/50 border border-orange-200 rounded-xl pl-9 pr-3 text-xs sm:text-sm focus:border-orange-500 outline-none"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPickerOnlyCategory(true)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                    pickerOnlyCategory
                      ? 'bg-orange-600 text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  Só {pickerSlot.categories[0]}
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOnlyCategory(false)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                    !pickerOnlyCategory
                      ? 'bg-orange-600 text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  Todas as cifras
                </button>
              </div>

              <div className="max-h-52 overflow-y-auto flex flex-col gap-1.5 pr-1">
                {pickerSongs.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-6">
                    Nenhuma cifra encontrada.
                  </p>
                ) : (
                  pickerSongs.map((s) => {
                    const isSelected = pickerSlot.songId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handlePickManualSong(pickerSlot.slotId, s.id)}
                        className={`w-full text-left px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-orange-50 border-orange-400'
                            : 'bg-white border-gray-200 hover:border-orange-300 hover:bg-orange-50/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                            {s.title}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">
                            {s.category}
                            {s.artist ? ` • ${s.artist}` : ''}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-orange-600 shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Full 10-part ordered list */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-orange-600" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-gray-700">
                  Ordem da Missa ({selectedCount}/{items.length})
                </span>
              </div>
              <button
                type="button"
                onClick={handleShuffleAll}
                className="px-2.5 py-1.5 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-800 text-[11px] font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Sortear todas
              </button>
            </div>
            <p className="text-[11px] text-gray-500 -mt-1">
              Toque para revisar uma a uma, arraste pelo ícone ou use as setas para mudar de posição.
            </p>

            <Reorder.Group
              axis="y"
              values={items}
              onReorder={(nextOrder) => {
                const currentActiveSlotId = items[activeIndex]?.slotId;
                setItems(nextOrder);
                if (currentActiveSlotId) {
                  const newIdx = nextOrder.findIndex(
                    (i) => i.slotId === currentActiveSlotId
                  );
                  if (newIdx !== -1) setActiveIndex(newIdx);
                }
              }}
              className="flex flex-col gap-2"
            >
              {items.map((item, idx) => {
                const song = item.songId ? songsById.get(item.songId) || null : null;
                return (
                  <SlotReorderRow
                    key={item.slotId}
                    item={item}
                    index={idx}
                    total={items.length}
                    song={song}
                    isActive={idx === activeIndex}
                    candidatesCount={getCategoryCandidatesCount(item.categories, songs)}
                    onSelect={() => {
                      setActiveIndex(idx);
                      setPickerSlotId(null);
                    }}
                    onShuffle={() => handleShuffleSlot(item.slotId)}
                    onOpenPicker={() => {
                      setActiveIndex(idx);
                      setPickerSlotId(item.slotId);
                      setPickerSearch('');
                      setPickerOnlyCategory(
                        getCategoryCandidatesCount(item.categories, songs) > 0
                      );
                    }}
                    onToggleSkip={() => handleToggleSkipSlot(item.slotId)}
                    onMoveUp={() => handleMoveSlot(idx, idx - 1)}
                    onMoveDown={() => handleMoveSlot(idx, idx + 1)}
                    getCategoryIcon={getCategoryIcon}
                  />
                );
              })}
            </Reorder.Group>
          </div>

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-xl px-3 py-2">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-white border-t border-orange-200 flex items-center gap-2.5 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 h-11 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-bold transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || selectedCount === 0}
            className="flex-1 h-11 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold shadow-lg shadow-orange-200 flex items-center justify-center gap-2 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Salvando Missa...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Criar Playlist ({selectedCount} músicas)
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
