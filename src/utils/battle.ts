// Simple turn-based battle engine. Pure functions, so the UI only keeps state.
import { MoveDetail, Pokemon } from '../types/pokemon';
import { typeEffectiveness } from './typeChart';

export const BATTLE_LEVEL = 50;

export interface BattleMove {
  name: string;
  type: string;
  power: number;
  accuracy: number; // 1-100
  damageClass: 'physical' | 'special';
  priority: number;
}

export interface Battler {
  id: number;
  name: string;
  types: string[];
  image: string;
  maxHp: number;
  hp: number;
  attack: number;
  defense: number;
  spAttack: number;
  spDefense: number;
  speed: number;
  moves: BattleMove[];
}

export interface AttackResult {
  damage: number;
  missed: boolean;
  critical: boolean;
  effectiveness: number;
}

export type Random = () => number;

export const FALLBACK_MOVE: BattleMove = {
  name: 'tackle', type: 'normal', power: 40, accuracy: 100, damageClass: 'physical', priority: 0,
};

const baseStat = (pokemon: Pokemon, name: string) =>
  pokemon.stats.find(stat => stat.stat.name === name)?.base_stat ?? 50;

/** Stats at level 50 with perfect IVs and no EVs or nature. */
export const calcStat = (base: number, isHp: boolean, level = BATTLE_LEVEL): number => {
  const core = Math.floor(((2 * base + 31) * level) / 100);
  return isHp ? core + level + 10 : core + 5;
};

export const toBattleMove = (move: MoveDetail): BattleMove | null => {
  const damageClass = move.damage_class?.name;
  if (!move.power || (damageClass !== 'physical' && damageClass !== 'special')) return null;
  return {
    name: move.name,
    type: move.type.name,
    power: move.power,
    accuracy: move.accuracy ?? 100,
    damageClass,
    priority: move.priority ?? 0,
  };
};

/** Picks up to four strong attacking moves, preferring one per type for coverage. */
export const chooseMoveset = (candidates: BattleMove[], ownTypes: string[]): BattleMove[] => {
  const score = (move: BattleMove) =>
    move.power * (move.accuracy / 100) * (ownTypes.includes(move.type) ? 1.5 : 1);
  const sorted = [...candidates].sort((a, b) => score(b) - score(a));
  const picked: BattleMove[] = [];
  for (const move of sorted) {
    if (picked.length === 4) break;
    if (!picked.some(p => p.type === move.type)) picked.push(move);
  }
  for (const move of sorted) {
    if (picked.length === 4) break;
    if (!picked.includes(move)) picked.push(move);
  }
  return picked.length > 0 ? picked : [FALLBACK_MOVE];
};

export const createBattler = (pokemon: Pokemon, moves: BattleMove[]): Battler => {
  const maxHp = calcStat(baseStat(pokemon, 'hp'), true);
  return {
    id: pokemon.id,
    name: pokemon.name,
    types: pokemon.types.map(t => t.type.name),
    image: pokemon.sprites.other?.['official-artwork']?.front_default || pokemon.sprites.front_default,
    maxHp,
    hp: maxHp,
    attack: calcStat(baseStat(pokemon, 'attack'), false),
    defense: calcStat(baseStat(pokemon, 'defense'), false),
    spAttack: calcStat(baseStat(pokemon, 'special-attack'), false),
    spDefense: calcStat(baseStat(pokemon, 'special-defense'), false),
    speed: calcStat(baseStat(pokemon, 'speed'), false),
    moves: moves.length > 0 ? moves : [FALLBACK_MOVE],
  };
};

/** Damage formula from the main series games (simplified: no abilities, items or weather). */
export const attack = (attacker: Battler, defender: Battler, move: BattleMove, random: Random = Math.random): AttackResult => {
  const effectiveness = typeEffectiveness(move.type, defender.types);
  if (random() * 100 >= move.accuracy) {
    return { damage: 0, missed: true, critical: false, effectiveness };
  }
  if (effectiveness === 0) {
    return { damage: 0, missed: false, critical: false, effectiveness };
  }
  const physical = move.damageClass === 'physical';
  const a = physical ? attacker.attack : attacker.spAttack;
  const d = physical ? defender.defense : defender.spDefense;
  const critical = random() < 1 / 24;
  const stab = attacker.types.includes(move.type) ? 1.5 : 1;
  const roll = 0.85 + random() * 0.15;
  const base = Math.floor(Math.floor((Math.floor((2 * BATTLE_LEVEL) / 5 + 2) * move.power * a) / d) / 50) + 2;
  const damage = Math.max(1, Math.floor(base * stab * effectiveness * (critical ? 1.5 : 1) * roll));
  return { damage, missed: false, critical, effectiveness };
};

/** Expected damage, used by the computer to pick its move. */
export const expectedDamage = (attacker: Battler, defender: Battler, move: BattleMove): number => {
  const physical = move.damageClass === 'physical';
  const a = physical ? attacker.attack : attacker.spAttack;
  const d = physical ? defender.defense : defender.spDefense;
  const stab = attacker.types.includes(move.type) ? 1.5 : 1;
  const base = ((2 * BATTLE_LEVEL) / 5 + 2) * move.power * (a / d) / 50 + 2;
  return base * stab * typeEffectiveness(move.type, defender.types) * (move.accuracy / 100);
};

export const bestMove = (attacker: Battler, defender: Battler): BattleMove =>
  attacker.moves.reduce((best, move) =>
    expectedDamage(attacker, defender, move) > expectedDamage(attacker, defender, best) ? move : best);

/** True when `a` acts before `b` this turn (priority, then speed, then a coin flip). */
export const movesFirst = (a: Battler, aMove: BattleMove, b: Battler, bMove: BattleMove, random: Random = Math.random) => {
  if (aMove.priority !== bMove.priority) return aMove.priority > bMove.priority;
  if (a.speed !== b.speed) return a.speed > b.speed;
  return random() < 0.5;
};

/** Damage range (lowest and highest random roll, no critical hit) shown to the player. */
export const damageRange = (attacker: Battler, defender: Battler, move: BattleMove): [number, number] => {
  const effectiveness = typeEffectiveness(move.type, defender.types);
  if (effectiveness === 0) return [0, 0];
  const physical = move.damageClass === 'physical';
  const a = physical ? attacker.attack : attacker.spAttack;
  const d = physical ? defender.defense : defender.spDefense;
  const stab = attacker.types.includes(move.type) ? 1.5 : 1;
  const base = Math.floor(Math.floor((Math.floor((2 * BATTLE_LEVEL) / 5 + 2) * move.power * a) / d) / 50) + 2;
  const calc = (roll: number) => Math.max(1, Math.floor(base * stab * effectiveness * roll));
  return [calc(0.85), calc(1)];
};

/** About how many hits of its best move `attacker` needs to knock out `defender` from full HP. */
export const hitsToKnockOut = (attacker: Battler, defender: Battler): number => {
  const damage = expectedDamage(attacker, defender, bestMove(attacker, defender));
  return damage > 0 ? Math.ceil(defender.maxHp / damage) : Infinity;
};
