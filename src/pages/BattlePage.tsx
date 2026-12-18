import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Play, RotateCcw, Swords, Trophy } from 'lucide-react';
import { Pokemon } from '../types/pokemon';
import { ServiceContainer } from '../services/PokemonService';
import { useLanguage } from '../context/LanguageContext';
import { useTeams } from '../context/TeamsContext';
import { PokemonPicker } from '../components/PokemonPicker';
import {
  attack, BATTLE_LEVEL, BattleMove, Battler, bestMove, chooseMoveset, createBattler, movesFirst, toBattleMove,
} from '../utils/battle';
import { typeEffectiveness } from '../utils/typeChart';
import { capitalizeFirstLetter, getPokemonTypeColor, prettifyName, translatePokemonType } from '../utils/helpers';

const MOVE_CANDIDATES = 40;

/** Builds a battler with a sensible moveset from the moves the Pokémon learns by level. */
const buildBattler = async (pokemon: Pokemon): Promise<Battler> => {
  const service = ServiceContainer.getInstance().getPokemonService();
  const levelUp = (pokemon.moves ?? [])
    .filter(entry => entry.version_group_details.some(d => d.move_learn_method.name === 'level-up'))
    .slice(-MOVE_CANDIDATES);
  const details = await Promise.all(levelUp.map(entry => service.getMove(entry.move.url).catch(() => null)));
  const candidates = details
    .map(detail => (detail ? toBattleMove(detail) : null))
    .filter((move): move is BattleMove => move !== null);
  return createBattler(pokemon, chooseMoveset(candidates, pokemon.types.map(t => t.type.name)));
};

interface LogEntry {
  text: string;
  tone: 'normal' | 'good' | 'bad' | 'info';
}

const HpBar: React.FC<{ battler: Battler }> = ({ battler }) => {
  const pct = Math.max(0, (battler.hp / battler.maxHp) * 100);
  const color = pct > 50 ? 'bg-green-500' : pct > 20 ? 'bg-yellow-400' : 'bg-red-500';
  return (
    <div>
      <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-gray-600 mt-1 text-right">{battler.hp} / {battler.maxHp} HP</p>
    </div>
  );
};

export const BattlePage: React.FC = () => {
  const { language, tr } = useLanguage();
  const { teams } = useTeams();
  const [params] = useSearchParams();
  const [battlers, setBattlers] = useState<[Battler | null, Battler | null]>([null, null]);
  const [loadingSide, setLoadingSide] = useState<number | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [winner, setWinner] = useState<Battler | null>(null);
  const [turn, setTurn] = useState(1);
  const logRef = useRef<HTMLDivElement>(null);

  const setSide = async (side: 0 | 1, pokemon: Pokemon) => {
    setLoadingSide(side);
    try {
      const battler = await buildBattler(pokemon);
      setBattlers(prev => (side === 0 ? [battler, prev[1]] : [prev[0], battler]));
      setLog([]);
      setWinner(null);
      setTurn(1);
    } finally {
      setLoadingSide(null);
    }
  };

  const loadById = async (side: 0 | 1, id: string | null) => {
    if (!id) return;
    try {
      setSide(side, await ServiceContainer.getInstance().getPokemonService().getPokemon(id));
    } catch {
      /* invalid id in the URL: ignore */
    }
  };

  useEffect(() => {
    loadById(0, params.get('p1'));
    loadById(1, params.get('p2'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [log]);

  const name = (b: Battler) => capitalizeFirstLetter(b.name);

  const effectivenessText = (multiplier: number) => {
    if (multiplier === 0) return tr('Não teve efeito...', 'It had no effect...');
    if (multiplier > 1) return tr('É super eficaz!', "It's super effective!");
    if (multiplier < 1) return tr('Não é muito eficaz...', "It's not very effective...");
    return '';
  };

  /** Runs one turn. The player (left) uses `playerMove`; the computer picks its best move. */
  const playTurn = (playerMove: BattleMove, state: [Battler, Battler], entries: LogEntry[]): [Battler, Battler, Battler | null] => {
    let [player, enemy] = state.map(b => ({ ...b })) as [Battler, Battler];
    const enemyMove = bestMove(enemy, player);
    const order: Array<[Battler, Battler, BattleMove, boolean]> = movesFirst(player, playerMove, enemy, enemyMove)
      ? [[player, enemy, playerMove, true], [enemy, player, enemyMove, false]]
      : [[enemy, player, enemyMove, false], [player, enemy, playerMove, true]];

    for (const [attacker, defender, move, isPlayer] of order) {
      if (attacker.hp <= 0) break;
      const result = attack(attacker, defender, move);
      const moveName = prettifyName(move.name);
      entries.push({ text: tr(`${name(attacker)} usou ${moveName}!`, `${name(attacker)} used ${moveName}!`), tone: 'info' });
      if (result.missed) {
        entries.push({ text: tr('Mas errou!', 'But it missed!'), tone: 'normal' });
        continue;
      }
      defender.hp = Math.max(0, defender.hp - result.damage);
      const extra = [result.critical ? tr('Golpe crítico!', 'A critical hit!') : '', effectivenessText(result.effectiveness)]
        .filter(Boolean).join(' ');
      if (result.damage > 0) {
        entries.push({
          text: tr(`${name(defender)} perdeu ${result.damage} HP. ${extra}`, `${name(defender)} lost ${result.damage} HP. ${extra}`),
          tone: isPlayer ? 'good' : 'bad',
        });
      } else if (extra) {
        entries.push({ text: extra, tone: 'normal' });
      }
      if (defender.hp === 0) {
        entries.push({ text: tr(`${name(defender)} desmaiou!`, `${name(defender)} fainted!`), tone: isPlayer ? 'good' : 'bad' });
        return [player, enemy, attacker];
      }
    }
    return [player, enemy, null];
  };

  const chooseMove = (move: BattleMove) => {
    const [p, e] = battlers;
    if (!p || !e || winner) return;
    const entries: LogEntry[] = [{ text: tr(`— Turno ${turn} —`, `— Turn ${turn} —`), tone: 'normal' }];
    const [player, enemy, won] = playTurn(move, [p, e], entries);
    setBattlers([player, enemy]);
    setLog(prev => [...prev, ...entries]);
    setTurn(t => t + 1);
    if (won) setWinner(won);
  };

  const autoBattle = () => {
    let [p, e] = battlers;
    if (!p || !e || winner) return;
    const entries: LogEntry[] = [];
    let current = turn;
    let won: Battler | null = null;
    while (!won && current < turn + 100) {
      entries.push({ text: tr(`— Turno ${current} —`, `— Turn ${current} —`), tone: 'normal' });
      [p, e, won] = playTurn(bestMove(p, e), [p, e], entries);
      current++;
    }
    setBattlers([p, e]);
    setLog(prev => [...prev, ...entries]);
    setTurn(current);
    setWinner(won);
  };

  const reset = () => {
    setBattlers(([p, e]) => [p && { ...p, hp: p.maxHp }, e && { ...e, hp: e.maxHp }]);
    setLog([]);
    setWinner(null);
    setTurn(1);
  };

  const teamMembers = teams.flatMap(t => t.members.map(id => ({ id, team: t.name })));
  const [player, enemy] = battlers;
  const ready = player && enemy;

  // Rendered as a function (not a component) so the pickers keep their state between renders
  const renderSide = (side: 0 | 1) => {
    const battler = battlers[side];
    return (
      <div className={`bg-white rounded-2xl shadow-lg p-5 ${winner && battler && winner.id === battler.id && winner.name === battler.name ? 'ring-4 ring-yellow-400' : ''}`}>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
          {side === 0 ? tr('Você', 'You') : tr('Oponente (computador)', 'Opponent (computer)')}
        </p>
        {battler ? (
          <>
            <div className="flex items-center gap-4">
              <img src={battler.image} alt={battler.name} className={`w-24 h-24 object-contain ${battler.hp === 0 ? 'grayscale opacity-50' : ''} ${side === 0 ? '-scale-x-100' : ''}`} />
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-800">{name(battler)} <span className="text-sm text-gray-400">Nv. {BATTLE_LEVEL}</span></h3>
                <div className="flex gap-1 my-1">
                  {battler.types.map(type => (
                    <span key={type} className="px-2 py-0.5 rounded-full text-xs font-semibold text-white" style={{ backgroundColor: getPokemonTypeColor(type) }}>
                      {translatePokemonType(type, language)}
                    </span>
                  ))}
                </div>
                <HpBar battler={battler} />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {tr('Ataque', 'Atk')} {battler.attack} · {tr('Defesa', 'Def')} {battler.defense} · {tr('At. Esp.', 'Sp. Atk')} {battler.spAttack} · {tr('Def. Esp.', 'Sp. Def')} {battler.spDefense} · {tr('Velocidade', 'Speed')} {battler.speed}
            </p>
          </>
        ) : (
          <p className="text-gray-400 text-sm py-6 text-center">{tr('Escolha um Pokémon', 'Choose a Pokémon')}</p>
        )}
        <div className="mt-4">
          {loadingSide === side ? (
            <p className="text-sm text-indigo-600">{tr('Preparando golpes...', 'Preparing moves...')}</p>
          ) : (
            <PokemonPicker onPick={p => setSide(side, p)} compact allowRandom />
          )}
          {teamMembers.length > 0 && (
            <select
              className="mt-2 w-full border border-gray-200 rounded-full px-3 py-1.5 text-sm text-gray-600 bg-white"
              value=""
              onChange={e => loadById(side, e.target.value)}
              aria-label={tr('Escolher dos meus times', 'Pick from my teams')}
            >
              <option value="">{tr('Ou escolha dos seus times...', 'Or pick from your teams...')}</option>
              {teamMembers.map(({ id, team }, i) => (
                <option key={`${team}-${id}-${i}`} value={id}>{team} · #{id}</option>
              ))}
            </select>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
            <Swords className="text-orange-500" size={36} /> {tr('Simulador de Batalha', 'Battle Simulator')}
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            {tr('Batalha 1 contra 1 no nível 50, com dano, tipo, STAB, críticos e precisão calculados como nos jogos (sem habilidades, itens ou clima).',
              '1-on-1 battle at level 50, with damage, type, STAB, critical hits and accuracy calculated as in the games (no abilities, items or weather).')}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {renderSide(0)}
          {renderSide(1)}
        </div>

        {ready && (
          <div className="bg-white rounded-2xl shadow-lg p-5 mb-6">
            {winner ? (
              <div className="text-center py-2">
                <p className="text-2xl font-bold text-gray-800 flex items-center justify-center gap-2">
                  <Trophy className="text-yellow-500" /> {tr(`${name(winner)} venceu!`, `${name(winner)} wins!`)}
                </p>
                <button onClick={reset} className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-600 text-white hover:bg-indigo-700">
                  <RotateCcw size={16} /> {tr('Revanche', 'Rematch')}
                </button>
              </div>
            ) : (
              <>
                <p className="text-sm font-medium text-gray-700 mb-3">{tr(`Turno ${turn}: escolha um golpe`, `Turn ${turn}: choose a move`)}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {player!.moves.map(move => {
                    const eff = typeEffectiveness(move.type, enemy!.types);
                    return (
                      <button
                        key={move.name}
                        onClick={() => chooseMove(move)}
                        className="p-3 rounded-xl text-white text-left shadow hover:brightness-110 active:scale-95 transition"
                        style={{ backgroundColor: getPokemonTypeColor(move.type) }}
                      >
                        <span className="block font-bold">{prettifyName(move.name)}</span>
                        <span className="block text-xs opacity-90">
                          {translatePokemonType(move.type, language)} · {tr('Poder', 'Power')} {move.power} · {move.accuracy}%
                        </span>
                        {eff !== 1 && (
                          <span className="inline-block mt-1 text-[11px] bg-black/25 rounded px-1.5">
                            {eff === 0 ? tr('sem efeito', 'no effect') : eff > 1 ? `×${eff} ${tr('eficaz', 'effective')}` : `×${eff}`}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 mt-4">
                  <button onClick={autoBattle} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500 text-white hover:bg-orange-600">
                    <Play size={16} /> {tr('Batalha automática', 'Auto battle')}
                  </button>
                  {log.length > 0 && (
                    <button onClick={reset} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50">
                      <RotateCcw size={16} /> {tr('Reiniciar', 'Restart')}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {log.length > 0 && (
          <div ref={logRef} className="bg-gray-900 text-gray-100 rounded-2xl p-4 max-h-72 overflow-y-auto font-mono text-sm space-y-1" aria-live="polite">
            {log.map((entry, i) => (
              <p
                key={i}
                className={{
                  normal: 'text-gray-400',
                  info: 'text-white',
                  good: 'text-green-400',
                  bad: 'text-red-400',
                }[entry.tone]}
              >
                {entry.text}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
