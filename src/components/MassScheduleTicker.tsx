import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Church,
  Clock,
  ExternalLink,
  Instagram,
  MapPin,
  Pause,
  Phone,
  Play,
  X
} from 'lucide-react';

interface MassScheduleEntry {
  day: string;
  time: string;
  location: string;
  note?: string;
}

interface MassScheduleGroup {
  dayLabel: string;
  entries: { time: string; location: string; note?: string }[];
}

// Horários oficiais da Paróquia Nossa Senhora da Luz (Vila "C" Nova, Foz do Iguaçu - PR / Diocese de Foz do Iguaçu)
// Perfil oficial no Instagram: @paroquia_nsluz
const MASS_TICKER_ITEMS: MassScheduleEntry[] = [
  { day: 'QUARTA', time: '19h30', location: 'Matriz N. Sra. da Luz' },
  { day: '2ª QUINTA', time: '19h30', location: 'Capela N. Sra. da Saúde' },
  { day: '4ª QUINTA', time: '19h30', location: 'Capela Santa Luzia' },
  { day: '1ª SEXTA', time: '19h30', location: 'Matriz N. Sra. da Luz' },
  { day: '2ª SEXTA', time: '19h30', location: 'Capela N. Sra. da Paz' },
  { day: '3ª SEXTA', time: '19h30', location: 'Capela N. Sra. Aparecida' },
  { day: '4ª SEXTA', time: '19h30', location: 'Capela Santa Edwiges' },
  { day: '1º SÁBADO', time: '19h30', location: 'Matriz N. Sra. da Luz' },
  { day: '2º SÁBADO', time: '18h00', location: 'Capela Santa Luzia' },
  { day: '4º SÁBADO', time: '18h00', location: 'Capela N. Sra. Aparecida' },
  { day: '1º DOMINGO', time: '08h00', location: 'Capela São Luís Gonzaga' },
  { day: '2º DOMINGO', time: '09h30', location: 'Capela Santa Edwiges' },
  { day: '3º DOMINGO', time: '09h30', location: 'Capela Santa Luzia' },
  { day: '4º DOMINGO', time: '09h30', location: 'Capela N. Sra. da Saúde' },
  { day: '4º DOMINGO', time: '10h45', location: 'Capela N. Sra. da Paz' },
  { day: 'DOMINGO', time: '19h30', location: 'Matriz N. Sra. da Luz' }
];

const MASS_SCHEDULE_GROUPS: MassScheduleGroup[] = [
  {
    dayLabel: 'Quarta-feira',
    entries: [{ time: '19h30', location: 'Igreja Matriz Nossa Senhora da Luz' }]
  },
  {
    dayLabel: 'Quintas-feiras',
    entries: [
      { time: '19h30', location: 'Capela Nossa Senhora da Saúde', note: '2ª quinta do mês' },
      { time: '19h30', location: 'Capela Santa Luzia', note: '4ª quinta do mês' }
    ]
  },
  {
    dayLabel: 'Sextas-feiras',
    entries: [
      { time: '19h30', location: 'Igreja Matriz Nossa Senhora da Luz', note: '1ª sexta do mês' },
      { time: '19h30', location: 'Capela Nossa Senhora da Paz', note: '2ª sexta do mês' },
      { time: '19h30', location: 'Capela Nossa Senhora Aparecida', note: '3ª sexta do mês' },
      { time: '19h30', location: 'Capela Santa Edwiges', note: '4ª sexta do mês' }
    ]
  },
  {
    dayLabel: 'Sábados',
    entries: [
      { time: '19h30', location: 'Igreja Matriz Nossa Senhora da Luz', note: '1º sábado do mês' },
      { time: '18h00', location: 'Capela Santa Luzia', note: '2º sábado do mês' },
      { time: '18h00', location: 'Capela Nossa Senhora Aparecida', note: '4º sábado do mês' }
    ]
  },
  {
    dayLabel: 'Domingos',
    entries: [
      { time: '08h00', location: 'Capela São Luís Gonzaga', note: '1º domingo do mês' },
      { time: '09h30', location: 'Capela Santa Edwiges', note: '2º domingo do mês' },
      { time: '09h30', location: 'Capela Santa Luzia', note: '3º domingo do mês' },
      { time: '09h30', location: 'Capela Nossa Senhora da Saúde', note: '4º domingo do mês' },
      { time: '10h45', location: 'Capela Nossa Senhora da Paz', note: '4º domingo do mês' },
      { time: '19h30', location: 'Igreja Matriz Nossa Senhora da Luz', note: 'Comunidade paroquial' }
    ]
  }
];

const INSTAGRAM_URL = 'https://www.instagram.com/paroquia_nsluz/';
const WHATSAPP_URL = 'https://wa.me/5545991333460';

export const MassScheduleTicker: React.FC = () => {
  const [isPaused, setIsPaused] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const renderTickerTrack = (keyPrefix: string) => (
    <div className="flex items-center shrink-0">
      {MASS_TICKER_ITEMS.map((item, idx) => (
        <span
          key={`${keyPrefix}-${idx}`}
          className="inline-flex items-center gap-1.5 pr-5 whitespace-nowrap"
        >
          <span className="font-black text-orange-700 text-[10px] sm:text-[11px] uppercase tracking-wide">
            {item.day}
          </span>
          <span className="font-black text-orange-950 text-[10px] sm:text-[11px] tabular-nums">
            {item.time}
          </span>
          <span className="text-orange-900 font-semibold text-[10px] sm:text-[11px]">
            • {item.location}
          </span>
          <span
            aria-hidden="true"
            className="inline-block w-1.5 h-1.5 rotate-45 bg-orange-600/80 ml-2.5 shrink-0"
          />
        </span>
      ))}
    </div>
  );

  return (
    <>
      {/* Rodapé Lower-Third Rotativo no estilo telejornal, nas cores do aplicativo */}
      <div className="w-full bg-white/95 backdrop-blur-sm border-t border-orange-200 shadow-[0_-4px_16px_rgba(6,78,59,0.12)] select-none">
        <div className="relative pt-1.5 pb-1 px-2 sm:px-3 overflow-hidden">
          {/* Detalhe superior inclinado à direita (referência gráfica) */}
          <div
            aria-hidden="true"
            className="hidden sm:flex items-center gap-0.5 absolute top-0 right-3 pointer-events-none"
          >
            <span className="block w-1.5 h-1.5 bg-orange-600 -skew-x-[18deg]" />
            <span className="block w-1 h-1.5 bg-orange-500 -skew-x-[18deg]" />
            <span className="block w-14 h-1.5 bg-orange-600 -skew-x-[18deg]" />
          </div>

          {/* Linha principal (Badge inclinado + faixa rotativa) */}
          <div className="flex items-stretch gap-0 min-h-[26px]">
            {/* Listras inclinadas à esquerda */}
            <div
              aria-hidden="true"
              className="flex items-stretch gap-1 mr-1 shrink-0 py-[1px]"
            >
              <span className="block w-1.5 bg-orange-600 -skew-x-[16deg] rounded-[1px]" />
              <span className="block w-1 bg-orange-500 -skew-x-[16deg] rounded-[1px]" />
            </div>

            {/* Badge principal "MISSAS" */}
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="relative z-10 bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white px-2.5 sm:px-3.5 -skew-x-[16deg] flex items-center justify-center shrink-0 transition-colors cursor-pointer shadow-xs"
              aria-label="Abrir grade completa de missas da Paróquia Nossa Senhora da Luz"
            >
              <span className="skew-x-[16deg] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shrink-0" />
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider leading-none whitespace-nowrap">
                  <span className="sm:hidden">Missas</span>
                  <span className="hidden sm:inline">Horários de Missas</span>
                </span>
              </span>
            </button>

            {/* Faixa horizontal rotativa */}
            <div
              onClick={() => setModalOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setModalOpen(true);
                }
              }}
              className="mass-ticker-track flex-1 min-w-0 bg-orange-100/90 border-y border-orange-200/90 -ml-1 pl-2.5 pr-1 flex items-center overflow-hidden cursor-pointer"
              title="Toque para ver a grade completa de missas"
            >
              <div
                className={`animate-mass-ticker ${isPaused ? 'animate-mass-ticker-paused' : ''}`}
              >
                {renderTickerTrack('a')}
                {renderTickerTrack('b')}
              </div>
            </div>

            {/* Controle Pausar / Retomar */}
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              className="bg-orange-600/10 hover:bg-orange-600/20 border-y border-r border-orange-200/90 text-orange-800 px-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              title={isPaused ? 'Retomar faixa rotativa' : 'Pausar faixa rotativa'}
              aria-label={isPaused ? 'Retomar faixa rotativa' : 'Pausar faixa rotativa'}
            >
              {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            </button>
          </div>

          {/* Linha inferior secundária (sub-tag @paroquia_nsluz + endereço e atalho) */}
          <div className="flex items-stretch mt-[2px] min-h-[16px]">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="relative z-10 bg-orange-950 hover:bg-orange-900 text-white px-2 sm:px-2.5 ml-3 -skew-x-[16deg] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              aria-label="Ver informações de @paroquia_nsluz"
            >
              <span className="skew-x-[16deg] flex items-center gap-1 text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider leading-none whitespace-nowrap">
                <Instagram className="w-2.5 h-2.5 text-orange-200 shrink-0" />
                @paroquia_nsluz
              </span>
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex-1 min-w-0 bg-orange-50 border-b border-orange-200/80 -ml-1 pl-2.5 pr-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-orange-100/70 transition-colors"
            >
              <span className="text-[8.5px] sm:text-[9.5px] font-bold text-orange-900 truncate">
                Matriz: Rua Aracaju, 42 • Vila C Nova, Foz do Iguaçu - PR
              </span>
              <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-orange-700 shrink-0 whitespace-nowrap">
                Ver grade
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal com grade completa de missas */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-lg max-h-[85vh] bg-white rounded-t-3xl sm:rounded-3xl border border-orange-200 shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Cabeçalho */}
              <div className="bg-orange-600 text-white px-5 py-4 flex items-start justify-between gap-3 shrink-0">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2 bg-white/15 rounded-xl shrink-0">
                    <Church className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-black uppercase tracking-wide leading-tight">
                      Horários de Missas
                    </h2>
                    <p className="text-[11px] font-bold text-orange-100 mt-0.5 truncate">
                      Paróquia Nossa Senhora da Luz • @paroquia_nsluz
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0 cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Lista organizada por dia */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-3 bg-orange-50/40">
                {MASS_SCHEDULE_GROUPS.map((group) => (
                  <div
                    key={group.dayLabel}
                    className="bg-white border border-orange-200 rounded-2xl p-3.5 shadow-xs"
                  >
                    <div className="flex items-center gap-1.5 mb-2 pb-1.5 border-b border-orange-100">
                      <Clock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                      <h3 className="text-xs font-black uppercase tracking-wider text-orange-950">
                        {group.dayLabel}
                      </h3>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {group.entries.map((entry, idx) => (
                        <div
                          key={`${group.dayLabel}-${idx}`}
                          className="flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-zinc-800 leading-snug">
                              {entry.location}
                            </p>
                            {entry.note && (
                              <p className="text-[10px] font-semibold text-orange-700">
                                {entry.note}
                              </p>
                            )}
                          </div>
                          <span className="font-black text-orange-700 bg-orange-100 border border-orange-200 px-2 py-0.5 rounded-lg tabular-nums shrink-0 text-[11px]">
                            {entry.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Secretaria & Endereço */}
                <div className="bg-orange-100/70 border border-orange-200 rounded-2xl p-3.5 flex flex-col gap-2 text-xs text-orange-950">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-orange-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold">Rua Aracaju, 42 — Vila “C” Nova</p>
                      <p className="text-[11px] font-medium text-orange-900">
                        Foz do Iguaçu - PR • Diocese de Foz do Iguaçu
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-orange-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold">Secretaria Paroquial</p>
                      <p className="text-[11px] font-medium text-orange-900">
                        Terça a sexta: 08h às 11h30 e 14h às 17h30 • Sábado: 08h às 11h30
                      </p>
                    </div>
                  </div>
                  <p className="text-[10px] font-semibold text-orange-800/90 leading-snug pt-1 border-t border-orange-200/80">
                    Horários sujeitos a alterações em solenidades, feriados e festas de capela. Confirme avisos semanais no Instagram @paroquia_nsluz.
                  </p>
                </div>
              </div>

              {/* Ações no rodapé do modal */}
              <div className="p-3.5 bg-white border-t border-orange-200 flex items-center gap-2 shrink-0">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-xl py-2.5 px-3 text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Instagram className="w-4 h-4 shrink-0" />
                  <span>Abrir @paroquia_nsluz</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-800 rounded-xl py-2.5 px-3 text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-colors shrink-0"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
