import { SeedSongDefinition } from './atoPenitenciaSongs';
import { COMUNHAO_SONGS_PART1 } from './comunhaoPart1';
import { COMUNHAO_SONGS_PART2 } from './comunhaoPart2';

export const COMUNHAO_SONGS: SeedSongDefinition[] = [
  ...COMUNHAO_SONGS_PART1,
  ...COMUNHAO_SONGS_PART2
];
