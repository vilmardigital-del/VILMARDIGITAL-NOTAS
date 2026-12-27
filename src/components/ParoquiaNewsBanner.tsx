import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  X,
  Instagram,
  Phone,
  Mail,
  MapPin,
  Clock,
  Church,
  Calendar,
  ExternalLink,
  MessageCircle,
  Users,
} from 'lucide-react';
import { MassaPhoto, MuralEvent } from '../types';
import {
  buildParoquiaNewsItems,
  PAROQUIA_INFO,
  PAROQUIA_INSTAGRAM_HANDLE,
  PAROQUIA_INSTAGRAM_URL,
  PAROQUIA_MASS_SCHEDULE,
  PAROQUIA_WHATSAPP_URL,
} from '../lib/paroquiaNewsData';

interface ParoquiaNewsBannerProps {
  events: MuralEvent[];
  massaPhotos: MassaPhoto[];
  onMinimizedChange?: (minimized: boolean) => void;
}

const STORAGE_MINIMIZED_KEY = 'cifras_paroquia_banner_minimized_v1';
const ROTATE_INTERVAL_MS = 5500;

export const ParoquiaNewsBanner: React.FC<ParoquiaNewsBannerProps> = ({
  events,
  massaPhotos,
  onMinimizedChange,
}) => {
  const items = useMemo(
    () => buildParoquiaNewsItems(events, massaPhotos),
    [events, massaPhotos]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_MINIMIZED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'noticias' | 'missas' | 'contato'>('noticias');

  useEffect(() => {
    onMinimizedChange?.(isMinimized);
    try {
      localStorage.setItem(STORAGE_MINIMIZED_KEY, String(isMinimized));
    } catch {
      // Ignore storage errors
    }
  }, [isMinimized, onMinimizedChange]);

  useEffect(() => {
    if (activeIndex >= items.length) {
      setActiveIndex(0);
    }
  }, [items.length, activeIndex]);

  useEffect(() => {
    if (isPaused || isHovered || isMinimized || modalOpen || items.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, ROTATE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, isHovered, isMinimized, modalOpen, items.length]);

  const currentItem = items[activeIndex] || items[0];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev + 1) % items.length);
  };

  const handleOpenDetails = () => {
    if (currentItem?.category === 'missa') {
      setModalTab('missas');
    } else if (currentItem?.category === 'contato') {
      setModalTab('contato');
    } else {
      setModalTab('noticias');
    }
    setModalOpen(true);
  };

  if (!currentItem) return null;

  return (
    <>
      {/* Fixed broadcast lower-third docked directly above bottom nav on Home only */}
      <div
        className="fixed left-0 right-0 bottom-[calc(3.15rem+env(safe-area-inset-bottom))] z-30 pointer-events-none px-1.5 sm:px-3 pb-1"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isMinimized ? (
            <motion.div
              key="minimized"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.18 }}
              className="flex justify-end max-w-4xl mx-auto"
            >
              <button
                type="button"
                onClick={() => setIsMinimized(false)}
                className="pointer-events-auto flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-sm -skew-x-[18deg] shadow-lg border border-white/70 cursor-pointer transition-colors"
                title="Mostrar notícias da Paróquia Nossa Senhora da Luz"
                aria-label="Expandir banner de notícias da paróquia"
              >
                <span className="skew-x-[18deg] flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  <span>{PAROQUIA_INSTAGRAM_HANDLE}</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="expanded"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2 }}
              className="max-w-4xl mx-auto pointer-events-auto drop-shadow-[0_4px_12px_rgba(0,0,0,0.22)]"
            >
              {/* Top-right decorative red slanted flourish (inspired by reference image) */}
              <div className="flex justify-end items-end pr-2 h-[6px] overflow-hidden">
                <div className="flex items-center gap-[2px]">
                  <span className="w-[3px] h-[6px] bg-red-600 -skew-x-[24deg] inline-block" />
                  <span className="w-[3px] h-[6px] bg-red-600 -skew-x-[24deg] inline-block" />
                  <span className="w-14 sm:w-24 h-[6px] bg-red-600 -skew-x-[24deg] inline-block" />
                </div>
              </div>

              {/* Main row: double stripes + slanted red badge + slanted light-gray ticker bar */}
              <div className="relative flex items-stretch h-[34px] sm:h-[38px] pr-1">
                {/* Far-left double slanted red accent stripes */}
                <div className="flex items-stretch gap-[3px] mr-[3px] shrink-0 pl-1">
                  <span className="w-[4px] sm:w-[6px] bg-red-600 -skew-x-[24deg] border-y border-white/60" />
                  <span className="w-[4px] sm:w-[6px] bg-red-600 -skew-x-[24deg] border-y border-white/60" />
                </div>

                {/* Red slanted BREAKING NEWS style label */}
                <button
                  type="button"
                  onClick={handleOpenDetails}
                  className="bg-red-600 hover:bg-red-700 text-white px-2.5 sm:px-4 -skew-x-[24deg] flex items-center justify-center shrink-0 z-10 border-r-2 border-white shadow-sm cursor-pointer transition-colors"
                  title="Abrir notícias e informações da Paróquia"
                >
                  <span className="skew-x-[24deg] flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap">
                    {currentItem.isLive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                    )}
                    <span>{currentItem.badge}</span>
                  </span>
                </button>

                {/* Light-gray slanted rotating news bar */}
                <button
                  type="button"
                  onClick={handleOpenDetails}
                  className="flex-1 min-w-0 bg-zinc-200/95 hover:bg-zinc-100 -ml-2 pl-4 sm:pl-5 pr-3 -skew-x-[24deg] flex items-center overflow-hidden border-y border-white/80 cursor-pointer transition-colors text-left"
                  title="Toque para ver todas as notícias e horários da Paróquia"
                >
                  <div className="skew-x-[24deg] w-full min-w-0 overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={currentItem.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.28 }}
                        className="w-full min-w-0"
                      >
                        <p className="text-[11px] sm:text-xs font-extrabold text-zinc-900 truncate leading-tight">
                          {currentItem.title}
                        </p>
                        {currentItem.subtitle && (
                          <p className="text-[9px] sm:text-[10px] font-semibold text-zinc-600 truncate leading-tight hidden sm:block">
                            {currentItem.subtitle}
                          </p>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </button>
              </div>

              {/* Secondary bottom slanted gray bar (inspired by 24/7 strip in reference image) */}
              <div className="flex items-stretch h-[18px] mt-[2px] pl-4 sm:pl-6 pr-2.5">
                {/* Dark-gray slanted @paroquia_nsluz badge */}
                <a
                  href={PAROQUIA_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="bg-zinc-600 hover:bg-zinc-700 text-white px-2 sm:px-2.5 -skew-x-[24deg] flex items-center gap-1 shrink-0 z-10 border-r border-white/80 transition-colors"
                  title={`Abrir ${PAROQUIA_INSTAGRAM_HANDLE} no Instagram`}
                >
                  <span className="skew-x-[24deg] flex items-center gap-1 text-[9px] font-black tracking-wide whitespace-nowrap">
                    <Instagram className="w-2.5 h-2.5 shrink-0" />
                    <span>{PAROQUIA_INSTAGRAM_HANDLE}</span>
                  </span>
                </a>

                {/* Thin light-gray bar with interactive micro-controls */}
                <div className="flex-1 min-w-0 bg-zinc-300/95 -ml-1.5 pl-3 pr-1.5 -skew-x-[24deg] flex items-center justify-between gap-2 border-b border-white/70">
                  <div className="skew-x-[24deg] flex items-center gap-1 min-w-0 overflow-hidden">
                    <span className="text-[8.5px] font-extrabold text-zinc-700 uppercase tracking-tight truncate hidden sm:inline">
                      NS da Luz • {activeIndex + 1}/{items.length}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {items.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveIndex(idx);
                          }}
                          className={`h-1 rounded-full transition-all cursor-pointer ${
                            idx === activeIndex
                              ? 'w-2.5 bg-red-600'
                              : 'w-1 bg-zinc-500/50 hover:bg-zinc-700'
                          }`}
                          aria-label={`Notícia ${idx + 1}`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Controls: Prev / Pause / Next / Minimize */}
                  <div className="skew-x-[24deg] flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="p-0.5 text-zinc-700 hover:text-red-600 cursor-pointer"
                      aria-label="Notícia anterior"
                      title="Anterior"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsPaused((prev) => !prev);
                      }}
                      className="p-0.5 text-zinc-700 hover:text-red-600 cursor-pointer"
                      aria-label={isPaused ? 'Retomar rotação' : 'Pausar rotação'}
                      title={isPaused ? 'Retomar rotação' : 'Pausar rotação'}
                    >
                      {isPaused ? (
                        <Play className="w-2.5 h-2.5 fill-current" />
                      ) : (
                        <Pause className="w-2.5 h-2.5 fill-current" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="p-0.5 text-zinc-700 hover:text-red-600 cursor-pointer"
                      aria-label="Próxima notícia"
                      title="Próxima"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-px h-2.5 bg-zinc-500/40 mx-0.5" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsMinimized(true);
                      }}
                      className="p-0.5 text-zinc-700 hover:text-red-600 cursor-pointer"
                      aria-label="Ocultar banner"
                      title="Minimizar banner"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Interactive Modal: Parish News, Mass Schedule & Official Info */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full sm:max-w-lg max-h-[88vh] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-zinc-200"
            >
              {/* Broadcast-styled Modal Header */}
              <div className="bg-gradient-to-r from-red-700 via-red-600 to-zinc-800 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Church className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                      {PAROQUIA_INFO.name}
                    </h2>
                    <p className="text-[11px] text-red-100 font-semibold truncate flex items-center gap-1">
                      <Instagram className="w-3 h-3 shrink-0" />
                      {PAROQUIA_INSTAGRAM_HANDLE} • {PAROQUIA_INFO.city}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-2 rounded-xl hover:bg-white/15 text-white cursor-pointer shrink-0"
                  aria-label="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Tabs */}
              <div className="flex border-b border-zinc-200 bg-zinc-50 px-3 pt-2 gap-1.5 shrink-0">
                {[
                  { id: 'noticias' as const, label: 'Notícias & Avisos' },
                  { id: 'missas' as const, label: 'Horários de Missa' },
                  { id: 'contato' as const, label: 'Paróquia & Contato' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setModalTab(tab.id)}
                    className={`flex-1 py-2 px-2 rounded-t-xl text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer ${
                      modalTab === tab.id
                        ? 'bg-white text-red-700 border-t-2 border-x border-red-600 border-x-zinc-200 -mb-px'
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                {modalTab === 'noticias' && (
                  <>
                    <a
                      href={PAROQUIA_INSTAGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm hover:opacity-95 transition-opacity"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Instagram className="w-5 h-5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">
                            Últimas postagens em {PAROQUIA_INSTAGRAM_HANDLE}
                          </p>
                          <p className="text-[10px] text-red-100 truncate">
                            Toque para abrir o Instagram oficial da Paróquia
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 shrink-0" />
                    </a>

                    <div className="flex flex-col gap-2">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="p-3 rounded-2xl bg-zinc-50 border border-zinc-200 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-sm -skew-x-[12deg] inline-flex items-center gap-1 ${
                                item.isLive
                                  ? 'bg-red-600 text-white'
                                  : 'bg-zinc-700 text-white'
                              }`}
                            >
                              <span className="skew-x-[12deg] flex items-center gap-1">
                                {item.isLive && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                )}
                                {item.badge}
                              </span>
                            </span>
                            {item.category === 'evento' && (
                              <Calendar className="w-3.5 h-3.5 text-red-600 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs sm:text-sm font-extrabold text-zinc-900 leading-snug">
                            {item.title}
                          </p>
                          {item.subtitle && (
                            <p className="text-[11px] text-zinc-600 font-medium">
                              {item.subtitle}
                            </p>
                          )}
                          {item.linkUrl && (
                            <a
                              href={item.linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 self-start text-[11px] font-extrabold text-red-700 hover:underline flex items-center gap-1"
                            >
                              {item.linkLabel || 'Abrir link'}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {modalTab === 'missas' && (
                  <div className="flex flex-col gap-2.5">
                    <p className="text-[11px] text-zinc-500 font-medium bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      Programação regular divulgada pela {PAROQUIA_INFO.diocese}. Confirme eventuais alterações em festividades pelo WhatsApp da secretaria.
                    </p>
                    {PAROQUIA_MASS_SCHEDULE.map((group) => (
                      <div
                        key={group.day}
                        className="rounded-2xl border border-zinc-200 overflow-hidden"
                      >
                        <div className="bg-zinc-100 px-3 py-1.5 border-b border-zinc-200 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-red-600" />
                          <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-800">
                            {group.day}
                          </span>
                        </div>
                        <div className="divide-y divide-zinc-100">
                          {group.entries.map((entry, idx) => (
                            <div
                              key={`${group.day}_${idx}`}
                              className="px-3 py-2 flex items-start justify-between gap-2 bg-white"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-zinc-900">
                                  {entry.place}
                                </p>
                                {entry.note && (
                                  <p className="text-[10px] text-zinc-500 font-medium">
                                    {entry.note}
                                  </p>
                                )}
                              </div>
                              <span className="text-xs font-black text-red-700 bg-red-50 px-2 py-0.5 rounded-lg shrink-0">
                                {entry.time}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {modalTab === 'contato' && (
                  <div className="flex flex-col gap-3">
                    <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 flex flex-col gap-2.5 text-xs">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-extrabold text-zinc-900">{PAROQUIA_INFO.address}</p>
                          <p className="text-zinc-600">
                            CEP {PAROQUIA_INFO.cep} • {PAROQUIA_INFO.city}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div className="w-full">
                          <p className="font-extrabold text-zinc-900 mb-1">Secretaria Paroquial</p>
                          {PAROQUIA_INFO.secretaria.map((s) => (
                            <div
                              key={s.days}
                              className="flex items-center justify-between gap-2 text-[11px] text-zinc-700"
                            >
                              <span className="font-semibold">{s.days}:</span>
                              <span>{s.hours}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Users className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-extrabold text-zinc-900">Clero</p>
                          <p className="text-[11px] text-zinc-700">Pároco: {PAROQUIA_INFO.paroco}</p>
                          <p className="text-[11px] text-zinc-700">Diácono: {PAROQUIA_INFO.diacono}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <a
                        href={PAROQUIA_WHATSAPP_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        WhatsApp {PAROQUIA_INFO.whatsapp}
                      </a>
                      <a
                        href={`tel:${PAROQUIA_INFO.phone.replace(/\D/g, '')}`}
                        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-900 text-white text-xs font-extrabold transition-colors"
                      >
                        <Phone className="w-4 h-4" />
                        {PAROQUIA_INFO.phone}
                      </a>
                      <a
                        href={`mailto:${PAROQUIA_INFO.email}`}
                        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-extrabold border border-zinc-200 transition-colors sm:col-span-2"
                      >
                        <Mail className="w-4 h-4 text-red-600" />
                        {PAROQUIA_INFO.email}
                      </a>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-700 mb-2">
                        Capelas Vinculadas
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {PAROQUIA_INFO.capelas.map((capela) => (
                          <span
                            key={capela}
                            className="text-[11px] font-semibold bg-white border border-zinc-200 text-zinc-700 px-2.5 py-1 rounded-lg"
                          >
                            {capela}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between gap-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <a
                  href={PAROQUIA_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-extrabold text-red-700 hover:underline flex items-center gap-1.5"
                >
                  <Instagram className="w-4 h-4" />
                  {PAROQUIA_INSTAGRAM_HANDLE}
                </a>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-900 text-white text-xs font-extrabold cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
