import { MassaPhoto, MuralEvent } from '../types';

export interface ParoquiaNewsItem {
  id: string;
  badge: string;
  title: string;
  subtitle?: string;
  category: 'evento' | 'missa' | 'aviso' | 'contato' | 'instagram';
  isLive?: boolean;
  linkUrl?: string;
  linkLabel?: string;
}

export const PAROQUIA_INSTAGRAM_HANDLE = '@paroquia_nsluz';
export const PAROQUIA_INSTAGRAM_URL = 'https://www.instagram.com/paroquia_nsluz/';
export const PAROQUIA_WHATSAPP_URL = 'https://wa.me/5545984343372';

export const PAROQUIA_INFO = {
  name: 'Paróquia Nossa Senhora da Luz',
  city: 'Foz do Iguaçu / PR',
  diocese: 'Diocese de Foz do Iguaçu',
  address: 'Rua Aracaju, 42 – Vila "C" Nova',
  cep: '85.870-160',
  phone: '(45) 99133-3460',
  whatsapp: '(45) 98434-3372',
  email: 'paroquiadaluz@hotmail.com',
  paroco: 'Pe. Allysson Luiz Pereira Leitão (Obra de Maria)',
  diacono: 'Diác. Clacedir Roberto Kock',
  secretaria: [
    { days: 'Segunda-feira', hours: '14h às 17h30' },
    { days: 'Terça a Sexta', hours: '08h às 11h30 e 14h às 17h30' },
    { days: 'Sábado', hours: '08h às 11h30' },
  ],
  capelas: [
    'Capela São Luís Gonzaga',
    'Capela Santa Luzia',
    'Capela Santa Edwiges',
    'Capela Nossa Senhora da Saúde',
    'Capela Nossa Senhora da Paz',
    'Capela Nossa Senhora Aparecida',
  ],
};

export interface MassScheduleGroup {
  day: string;
  entries: Array<{ time: string; place: string; note?: string }>;
}

export const PAROQUIA_MASS_SCHEDULE: MassScheduleGroup[] = [
  {
    day: 'Quarta-feira',
    entries: [{ time: '19h30', place: 'Matriz Nossa Senhora da Luz' }],
  },
  {
    day: 'Quinta-feira',
    entries: [
      { time: '19h30', place: 'Capela Nossa Senhora da Saúde', note: '2ª quinta do mês' },
      { time: '19h30', place: 'Capela Santa Luzia', note: '4ª quinta do mês' },
    ],
  },
  {
    day: 'Sexta-feira',
    entries: [
      { time: '19h30', place: 'Matriz Nossa Senhora da Luz', note: '1ª sexta do mês' },
      { time: '19h30', place: 'Capela Nossa Senhora da Paz', note: '2ª sexta do mês' },
      { time: '19h30', place: 'Capela Nossa Senhora Aparecida', note: '3ª sexta do mês' },
      { time: '19h30', place: 'Capela Santa Edwiges', note: '4ª sexta do mês' },
    ],
  },
  {
    day: 'Sábado',
    entries: [
      { time: '19h30', place: 'Matriz Nossa Senhora da Luz', note: '1º sábado do mês' },
      { time: '18h00', place: 'Capela Santa Luzia', note: '2º sábado do mês' },
      { time: '18h00', place: 'Capela Nossa Senhora Aparecida', note: '4º sábado do mês' },
    ],
  },
  {
    day: 'Domingo',
    entries: [
      { time: '08h00', place: 'Capela São Luís Gonzaga', note: '1º domingo do mês' },
      { time: '09h30', place: 'Capela Santa Edwiges', note: '3º domingo do mês' },
      { time: '09h30', place: 'Capela Santa Luzia', note: '4º domingo do mês' },
      { time: '09h30', place: 'Capela Nossa Senhora da Saúde', note: '4º domingo do mês' },
      { time: '10h45', place: 'Capela Nossa Senhora da Paz' },
      { time: '19h30', place: 'Matriz Nossa Senhora da Luz', note: '2º domingo do mês' },
    ],
  },
];

export function buildParoquiaNewsItems(
  events: MuralEvent[],
  massaPhotos: MassaPhoto[]
): ParoquiaNewsItem[] {
  const items: ParoquiaNewsItem[] = [];

  // 1. Live events posted by parish admins in Firestore
  for (const event of events) {
    if (!event.name?.trim()) continue;
    items.push({
      id: `event_${event.id}`,
      badge: 'EVENTO',
      title: event.name.trim(),
      subtitle: event.date?.trim() || 'Confira na agenda paroquial',
      category: 'evento',
      isLive: true,
    });
  }

  // 2. Recent announcements/photos with descriptions
  const bannerPhotos = massaPhotos
    .filter((p) => Boolean(p.description && p.description.trim()))
    .slice(0, 3);
  for (const photo of bannerPhotos) {
    items.push({
      id: `photo_${photo.id}`,
      badge: 'AVISO',
      title: (photo.description || '').trim(),
      subtitle: photo.date?.trim() || 'Paróquia Nossa Senhora da Luz',
      category: 'aviso',
    });
  }

  // 3. Verified static parish highlights (Diocese de Foz do Iguaçu)
  items.push(
    {
      id: 'static_instagram',
      badge: 'NOTÍCIAS',
      title: `Acompanhe as novidades e avisos em ${PAROQUIA_INSTAGRAM_HANDLE}`,
      subtitle: 'Fotos, transmissões, horários e comunicados da Paróquia NS Luz',
      category: 'instagram',
      linkUrl: PAROQUIA_INSTAGRAM_URL,
      linkLabel: 'Abrir Instagram',
    },
    {
      id: 'static_missa_quarta',
      badge: 'MISSAS',
      title: 'Matriz NS Luz: Missa às quartas-feiras às 19h30',
      subtitle: 'Confira também os horários das 6 capelas da comunidade',
      category: 'missa',
    },
    {
      id: 'static_missa_domingo',
      badge: 'MISSAS',
      title: 'Domingos: celebrações na Matriz e nas Capelas da Vila "C"',
      subtitle: 'Toque aqui para ver a tabela completa de horários',
      category: 'missa',
    },
    {
      id: 'static_secretaria',
      badge: 'SECRETARIA',
      title: 'Secretaria: Ter a Sex 08h–11h30 e 14h–17h30 | Sáb 08h–11h30',
      subtitle: 'Segunda-feira das 14h às 17h30 • Rua Aracaju, 42 – Vila "C" Nova',
      category: 'contato',
    },
    {
      id: 'static_whatsapp',
      badge: 'CONTATO',
      title: 'WhatsApp da Paróquia: (45) 98434-3372',
      subtitle: 'Telefone: (45) 99133-3460 • paroquiadaluz@hotmail.com',
      category: 'contato',
      linkUrl: PAROQUIA_WHATSAPP_URL,
      linkLabel: 'Falar no WhatsApp',
    }
  );

  return items;
}
