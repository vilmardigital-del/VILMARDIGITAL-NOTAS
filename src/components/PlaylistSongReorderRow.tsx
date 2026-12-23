import React from 'react';
import { Reorder, useDragControls } from 'motion/react';
import { ChevronUp, ChevronDown, GripVertical, Trash2 } from 'lucide-react';
import { Song } from '../types';

export interface ReorderablePlaylistEntry {
  uid: string;
  songId: string;
  song: Song;
}

interface PlaylistSongReorderRowProps {
  entry: ReorderablePlaylistEntry;
  index: number;
  total: number;
  transposition?: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove?: () => void;
  getCategoryIcon?: (category: Song['category'], className?: string) => React.ReactNode;
}

export const PlaylistSongReorderRow: React.FC<PlaylistSongReorderRowProps> = ({
  entry,
  index,
  total,
  transposition,
  onMoveUp,
  onMoveDown,
  onRemove,
  getCategoryIcon,
}) => {
  const dragControls = useDragControls();
  const { song } = entry;

  return (
    <Reorder.Item
      value={entry}
      dragListener={false}
      dragControls={dragControls}
      className="bg-white px-3 py-2.5 rounded-xl border-2 border-orange-200 flex items-center gap-2.5 shadow-2xs select-none"
    >
      <button
        type="button"
        onPointerDown={(e) => dragControls.start(e)}
        className="p-1 text-gray-400 hover:text-orange-600 cursor-grab active:cursor-grabbing touch-none shrink-0"
        aria-label={`Arrastar ${song.title}`}
        title="Arrastar para mudar posição"
      >
        <GripVertical className="w-5 h-5" />
      </button>

      <div className="w-7 h-7 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-extrabold text-xs shrink-0">
        {index + 1}
      </div>

      <div className="flex-1 min-w-0 flex items-center gap-2.5">
        {getCategoryIcon && (
          <div className="text-orange-600 shrink-0">
            {getCategoryIcon(song.category, 'w-4 h-4')}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="font-bold text-gray-900 truncate text-[13px] sm:text-[14px] leading-tight">
            {song.title}
          </h3>
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">
              {song.category}
            </p>
            {transposition !== undefined && transposition !== 0 && (
              <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-bold">
                {transposition > 0 ? `+${transposition}` : transposition}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0}
          className="p-1.5 rounded-lg text-orange-700 bg-orange-50 hover:bg-orange-100 disabled:opacity-25 cursor-pointer disabled:cursor-default transition-colors"
          title="Subir posição"
          aria-label={`Subir ${song.title}`}
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === total - 1}
          className="p-1.5 rounded-lg text-orange-700 bg-orange-50 hover:bg-orange-100 disabled:opacity-25 cursor-pointer disabled:cursor-default transition-colors"
          title="Descer posição"
          aria-label={`Descer ${song.title}`}
        >
          <ChevronDown className="w-4 h-4" />
        </button>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition-colors ml-0.5"
            title="Remover da playlist"
            aria-label={`Remover ${song.title}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </Reorder.Item>
  );
};
