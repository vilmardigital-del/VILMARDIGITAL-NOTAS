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
      {/* Fixed standard app card banner docked directly above bottom nav on Home only */}
      <div
        className="fixed left-0 right-0 bottom-[calc(3.15rem+env(safe-area-inset-bottom))] z-30 pointer-events-none px-3 pb-1.5"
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
                className="pointer-events-auto flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white px-3 py-1.5 rounded-full shadow-lg border border-orange-500/40 cursor-pointer transition-colors"
                title="Mostrar notícias da Paróquia Nossa Senhora da Luz"
                aria-label="Expandir banner de notícias da paróquia"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span className="text-[10px] font-extrabold tracking-wide">
                  {PAROQUIA_INSTAGRAM_HANDLE}
                </span>
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="expanded"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2 }}
              className="max-w-4xl mx-auto pointer-events-auto bg-white border border-orange-200 rounded-2xl shadow-lg shadow-orange-950/10 overflow-hidden"
            >
              <div className="flex items-center gap-2.5 px-2.5 py-2">
                {/* Standard App Icon Badge */}
                <button
                  type="button"
                  onClick={handleOpenDetails}
                  className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0 hover:bg-orange-200/70 transition-colors cursor-pointer"
                  title="Abrir notícias e informações da Paróquia"
                  aria-label="Abrir notícias da Paróquia"
                >
                  <Church className="w-4.5 h-4.5" />
                </button>

                {/* Rotating Content */}
                <button
                  type="button"
                  onClick={handleOpenDetails}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                  title="Toque para ver todas as notícias e horários da Paróquia"
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider shrink-0 ${
                        currentItem.isLive
                          ? 'bg-orange-600 text-white'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {currentItem.isLive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      )}
                      {currentItem.badge}
                    </span>
                    <span className="text-[9.5px] font-bold text-gray-400 truncate">
                      {PAROQUIA_INSTAGRAM_HANDLE}
                    </span>
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={currentItem.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.25 }}
                      className="min-w-0"
                    >
                      <p className="text-xs font-extrabold text-gray-900 truncate leading-tight">
                        {currentItem.title}
                      </p>
                      {currentItem.subtitle && (
                        <p className="text-[10px] font-medium text-gray-500 truncate leading-tight hidden sm:block mt-0.5">
                          {currentItem.subtitle}
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </button>

                {/* Clean Rounded Controls */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="p-1 rounded-lg text-gray-500 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                    aria-label="Notícia anterior"
                    title="Anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsPaused((prev) => !prev);
                    }}
                    className="p-1 rounded-lg text-gray-500 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                    aria-label={isPaused ? 'Retomar rotação' : 'Pausar rotação'}
                    title={isPaused ? 'Retomar rotação' : 'Pausar rotação'}
                  >
                    {isPaused ? (
                      <Play className="w-3 h-3 fill-current" />
                    ) : (
                      <Pause className="w-3 h-3 fill-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="p-1 rounded-lg text-gray-500 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                    aria-label="Próxima notícia"
                    title="Próxima"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMinimized(true);
                    }}
                    className="p-1 rounded-lg text-gray-400 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                    aria-label="Ocultar banner"
                    title="Minimizar banner"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Subtle Bottom Bar: Instagram link + Slide dots */}
              <div className="flex items-center justify-between gap-2 px-3 py-1 bg-orange-50/70 border-t border-orange-100">
                <a
                  href={PAROQUIA_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 text-[9.5px] font-bold text-orange-700 hover:underline whitespace-nowrap"
                  title={`Abrir ${PAROQUIA_INSTAGRAM_HANDLE} no Instagram`}
                >
                  <Instagram className="w-2.5 h-2.5 shrink-0" />
                  <span>Paróquia NS da Luz</span>
                </a>

                <div className="flex items-center gap-1 shrink-0">
                  {items.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIndex(idx);
                      }}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeIndex
                          ? 'w-3.5 bg-orange-600'
                          : 'w-1.5 bg-orange-200 hover:bg-orange-400'
                      }`}
                      aria-label={`Notícia ${idx + 1}`}
                    />
                  ))}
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
              className="bg-white w-full sm:max-w-lg max-h-[88vh] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-orange-200"
            >
              {/* Broadcast-styled Modal Header */}
              <div className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Church className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                      {PAROQUIA_INFO.name}
                    </h2>
                    <p className="text-[11px] text-orange-100 font-semibold truncate flex items-center gap-1">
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
              <div className="flex border-b border-orange-200 bg-orange-50/70 px-3 pt-2 gap-1.5 shrink-0">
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
                        ? 'bg-white text-orange-700 border-t-2 border-x border-orange-600 border-x-orange-200 -mb-px'
                        : 'text-orange-900/60 hover:text-orange-900'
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
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 text-white shadow-sm hover:opacity-95 transition-opacity"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Instagram className="w-5 h-5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">
                            Últimas postagens em {PAROQUIA_INSTAGRAM_HANDLE}
                          </p>
                          <p className="text-[10px] text-orange-100 truncate">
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
                          className="p-3 rounded-2xl bg-orange-50/40 border border-orange-200/80 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg inline-flex items-center gap-1 ${
                                item.isLive
                                  ? 'bg-orange-600 text-white'
                                  : 'bg-orange-100 text-orange-700'
                              }`}
                            >
                              {item.isLive && (
                                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                              )}
                              {item.badge}
                            </span>
                            {item.category === 'evento' && (
                              <Calendar className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs sm:text-sm font-extrabold text-orange-950 leading-snug">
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
                              className="mt-1 self-start text-[11px] font-extrabold text-orange-700 hover:underline flex items-center gap-1"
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
                    <p className="text-[11px] text-orange-900 font-medium bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      Programação regular divulgada pela {PAROQUIA_INFO.diocese}. Confirme eventuais alterações em festividades pelo WhatsApp da secretaria.
                    </p>
                    {PAROQUIA_MASS_SCHEDULE.map((group) => (
                      <div
                        key={group.day}
                        className="rounded-2xl border border-orange-200 overflow-hidden"
                      >
                        <div className="bg-orange-50 px-3 py-1.5 border-b border-orange-200 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-orange-600" />
                          <span className="text-xs font-extrabold uppercase tracking-wider text-orange-950">
                            {group.day}
                          </span>
                        </div>
                        <div className="divide-y divide-orange-100">
                          {group.entries.map((entry, idx) => (
                            <div
                              key={`${group.day}_${idx}`}
                              className="px-3 py-2 flex items-start justify-between gap-2 bg-white"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-gray-900">
                                  {entry.place}
                                </p>
                                {entry.note && (
                                  <p className="text-[10px] text-gray-500 font-medium">
                                    {entry.note}
                                  </p>
                                )}
                              </div>
                              <span className="text-xs font-black text-orange-700 bg-orange-100 px-2 py-0.5 rounded-lg shrink-0">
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
                    <div className="p-3.5 rounded-2xl bg-orange-50/40 border border-orange-200 flex flex-col gap-2.5 text-xs">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-extrabold text-orange-950">{PAROQUIA_INFO.address}</p>
                          <p className="text-gray-600">
                            CEP {PAROQUIA_INFO.cep} • {PAROQUIA_INFO.city}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                        <div className="w-full">
                          <p className="font-extrabold text-orange-950 mb-1">Secretaria Paroquial</p>
                          {PAROQUIA_INFO.secretaria.map((s) => (
                            <div
                              key={s.days}
                              className="flex items-center justify-between gap-2 text-[11px] text-gray-700"
                            >
                              <span className="font-semibold">{s.days}:</span>
                              <span>{s.hours}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Users className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-extrabold text-orange-950">Clero</p>
                          <p className="text-[11px] text-gray-700">Pároco: {PAROQUIA_INFO.paroco}</p>
                          <p className="text-[11px] text-gray-700">Diácono: {PAROQUIA_INFO.diacono}</p>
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
                        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold transition-colors"
                      >
                        <Phone className="w-4 h-4" />
                        {PAROQUIA_INFO.phone}
                      </a>
                      <a
                        href={`mailto:${PAROQUIA_INFO.email}`}
                        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-950 text-xs font-extrabold border border-orange-200 transition-colors sm:col-span-2"
                      >
                        <Mail className="w-4 h-4 text-orange-600" />
                        {PAROQUIA_INFO.email}
                      </a>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-orange-50/40 border border-orange-200">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-orange-900 mb-2">
                        Capelas Vinculadas
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {PAROQUIA_INFO.capelas.map((capela) => (
                          <span
                            key={capela}
                            className="text-[11px] font-semibold bg-white border border-orange-200 text-orange-950 px-2.5 py-1 rounded-lg"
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
              <div className="px-4 py-3 bg-orange-50/70 border-t border-orange-200 flex items-center justify-between gap-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <a
                  href={PAROQUIA_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-extrabold text-orange-700 hover:underline flex items-center gap-1.5"
                >
                  <Instagram className="w-4 h-4" />
                  {PAROQUIA_INSTAGRAM_HANDLE}
                </a>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold cursor-pointer"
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
