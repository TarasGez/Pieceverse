export const LEVELS = [
  { name: 'Легкий', cols: 4, rows: 3 },
  { name: 'Звичайний', cols: 8, rows: 6 },
  { name: 'Складний', cols: 12, rows: 9 },
  { name: 'Експерт', cols: 16, rows: 12 },
] as const;
export const WORLDS = [
  'Альпійське озеро', 'Кіберпанк', 'Космічна станція', 'Затоплене місто',
  'Стародавній Єгипет', 'Шлях самурая', 'Долина драконів', 'Середньовічний замок',
  'Дикі джунглі', 'Підводний світ', 'Мотоцикли в пустелі', 'Ретрофутуризм',
  'Полярне сяйво', 'Японський сад', 'Вулканічний острів', 'Корабель у штормі',
  'Саванна', 'Осінній ліс', 'Місто на хмарах', 'Зимова обсерваторія',
] as const;
export interface Game { order: number[]; placed: number[] }
export interface Save { world: number; level: number; games: Record<string, Game>; unlocked: number[] }
export const keyFor = (world: number, level: number) => `${world}:${level}`;
export const countFor = (level: number) => LEVELS[level].cols * LEVELS[level].rows;
export function shuffle<T>(values: readonly T[], random = Math.random): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function newGame(count: number, random = Math.random): Game {
  return { order: shuffle(Array.from({ length: count }, (_, i) => i), random), placed: [] };
}
export function place(game: Game, piece: number, slot: number): Game {
  if (piece !== slot || !game.order.includes(piece) || game.placed.includes(piece)) return game;
  return { ...game, placed: [...game.placed, piece] };
}
export const remaining = (game: Game) => game.order.filter(id => !game.placed.includes(id));
export const complete = (game: Game) => game.order.length === game.placed.length;
export function crop(id: number, cols: number, rows: number) {
  return { size: `${cols * 100}% ${rows * 100}%`, position: `${(id % cols) / (cols - 1) * 100}% ${Math.floor(id / cols) / (rows - 1) * 100}%` };
}
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const validIndex = (value: unknown, length: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < length;
function validIds(value: unknown, count: number): value is number[] {
  return Array.isArray(value) && value.every(id => validIndex(id, count)) && new Set(value).size === value.length;
}
export function parseSave(raw: string | null): Save {
  const fallback: Save = { world: 0, level: 0, games: {}, unlocked: [] };
  if (!raw) return fallback;
  try {
    const value: unknown = JSON.parse(raw);
    if (!record(value)) return fallback;
    if (validIndex(value.world, WORLDS.length)) fallback.world = value.world;
    if (validIndex(value.level, LEVELS.length)) fallback.level = value.level;
    if (validIds(value.unlocked, WORLDS.length)) fallback.unlocked = value.unlocked;
    if (!record(value.games)) return fallback;
    for (let w = 0; w < WORLDS.length; w++) for (let l = 0; l < LEVELS.length; l++) {
      const key = keyFor(w, l), game = value.games[key], count = countFor(l);
      if (record(game) && validIds(game.order, count) && game.order.length === count && validIds(game.placed, count)) {
        fallback.games[key] = { order: game.order, placed: game.placed };
        if (game.placed.length === count && !fallback.unlocked.includes(w)) fallback.unlocked.push(w);
      }
    }
  } catch { /* Corrupt or unavailable storage starts a fresh session. */ }
  return fallback;
}
