import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight, ChevronDown, FastForward, Flag, Gauge, HelpCircle, Loader2, RotateCcw, Sparkles, Swords, Trophy, Zap,
} from 'lucide-react';
import { Pokemon } from '../types/pokemon';
import { ServiceContainer } from '../services/PokemonService';
import { useLanguage } from '../context/LanguageContext';
import { useTeams } from '../context/TeamsContext';
import { PokemonPicker } from '../components/PokemonPicker';
import {
  attack, BATTLE_LEVEL, BattleMove, Battler, bestMove, chooseMoveset, createBattler, damageRange, hitsToKnockOut,
  movesFirst, toBattleMove,
} from '../utils/battle';
import { typeEffectiveness } from '../utils/typeChart';
import { capitalizeFirstLetter, getPokemonTypeColor, prettifyName, translatePokemonType } from '../utils/helpers';

const MOVE_CANDIDATES = 40;
const QUICK_PICKS = [25, 6, 9, 3, 94, 448, 149, 150];
const spriteUrl = (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

type SideIdx = 0 | 1;
const other = (side: SideIdx): SideIdx => (side === 0 ? 1 : 0);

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

/** One beat of the battle narration; the arena animates while it is shown. */
interface Step {
  text: string;
  tone: 'turn' | 'info' | 'good' | 'bad' | 'neutral';
  attacker?: SideIdx;
  target?: SideIdx;
  hp?: number;
  damage?: number;
  critical?: boolean;
  missed?: boolean;
  fainted?: boolean;
  turn?: number;
}

interface Anim {
  key: number;
  side: SideIdx;
  kind: 'attack' | 'hit' | 'miss';
  damage?: number;
  critical?: boolean;
}

const STAT_ROWS: Array<{ key: keyof Battler; pt: string; en: string }> = [
  { key: 'maxHp', pt: 'HP', en: 'HP' },
  { key: 'attack', pt: 'Ataque', en: 'Attack' },
  { key: 'defense', pt: 'Defesa', en: 'Defense' },
  { key: 'spAttack', pt: 'At. Esp.', en: 'Sp. Atk' },
  { key: 'spDefense', pt: 'Def. Esp.', en: 'Sp. Def' },
  { key: 'speed', pt: 'Velocidade', en: 'Speed' },
];

const TypeBadge: React.FC<{ type: string; label: string; small?: boolean }> = ({ type, label, small }) => (
  <span
    className={`inline-block rounded-full font-semibold text-white ${small ? 'px-1.5 py-0 text-[10px]' : 'px-2 py-0.5 text-xs'}`}
    style={{ backgroundColor: getPokemonTypeColor(type) }}
  >
    {label}
  </span>
);

const HpBar: React.FC<{ hp: number; maxHp: number }> = ({ hp, maxHp }) => {
  const pct = Math.max(0, (hp / maxHp) * 100);
  const color = pct > 50 ? 'bg-emerald-500' : pct > 20 ? 'bg-amber-400' : 'bg-red-500';
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] font-black text-amber-600">HP</span>
      <div className="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden" role="progressbar" aria-valuenow={hp} aria-valuemin={0} aria-valuemax={maxHp}>
        <div className={`h-full ${color} transition-all duration-700 ease-out`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export const BattlePage: React.FC = () => {
  const { language, tr } = useLanguage();
  const { teams } = useTeams();
  const [params] = useSearchParams();
  const [battlers, setBattlers] = useState<[Battler | null, Battler | null]>([null, null]);
  const [loadingSide, setLoadingSide] = useState<SideIdx | null>(null);
  const [phase, setPhase] = useState<'setup' | 'battle'>('setup');
  const [log, setLog] = useState<Step[]>([]);
  const [current, setCurrent] = useState<Step | null>(null);
  const [anim, setAnim] = useState<Anim | null>(null);
  const [busy, setBusy] = useState(false);
  const [winner, setWinner] = useState<SideIdx | null>(null);
  const [turn, setTurn] = useState(1);
  const runRef = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);

  const t = (pt: string, en: string) => tr(pt, en);
  const typeLabel = (type: string) => translatePokemonType(type, language);
  const pokeName = (b: Battler) => capitalizeFirstLetter(b.name);
  const sideName = (side: SideIdx, b: Battler) =>
    side === 0 ? t(`Seu ${pokeName(b)}`, `Your ${pokeName(b)}`) : t(`${pokeName(b)} do oponente`, `Foe ${pokeName(b)}`);

  // Stop any running animation when leaving the page
  useEffect(() => () => { runRef.current++; }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [log]);

  const resetBattleState = () => {
    runRef.current++;
    setLog([]);
    setCurrent(null);
    setAnim(null);
    setBusy(false);
    setWinner(null);
    setTurn(1);
  };

  const setSide = async (side: SideIdx, pokemon: Pokemon) => {
    setLoadingSide(side);
    try {
      const battler = await buildBattler(pokemon);
      setBattlers(prev => (side === 0 ? [battler, prev[1]] : [prev[0], battler]));
      resetBattleState();
      setPhase('setup');
    } finally {
      setLoadingSide(null);
    }
  };

  const loadById = async (side: SideIdx, id: string | number | null) => {
    if (!id) return;
    try {
      await setSide(side, await ServiceContainer.getInstance().getPokemonService().getPokemon(id));
    } catch {
      /* unknown id: ignore */
    }
  };

  useEffect(() => {
    loadById(0, params.get('p1'));
    loadById(1, params.get('p2'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const effectInfo = (eff: number) => {
    if (eff === 0) return { label: t('Sem efeito', 'No effect'), cls: 'bg-gray-200 text-gray-600' };
    if (eff >= 4) return { label: t('Super eficaz ×4', 'Super effective ×4'), cls: 'bg-green-600 text-white' };
    if (eff > 1) return { label: t('Super eficaz ×2', 'Super effective ×2'), cls: 'bg-green-500 text-white' };
    if (eff <= 0.25) return { label: t('Quase sem efeito ×¼', 'Barely effective ×¼'), cls: 'bg-orange-200 text-orange-800' };
    if (eff < 1) return { label: t('Pouco eficaz ×½', 'Not very effective ×½'), cls: 'bg-orange-100 text-orange-700' };
    return { label: t('Dano normal', 'Normal damage'), cls: 'bg-slate-100 text-slate-600' };
  };

  /** Resolves one turn on copies of the battlers and returns what happened, step by step. */
  const computeTurn = (playerMove: BattleMove, state: [Battler, Battler], turnNumber: number) => {
    const next: [Battler, Battler] = [{ ...state[0] }, { ...state[1] }];
    const enemyMove = bestMove(next[1], next[0]);
    const order: Array<[SideIdx, BattleMove]> = movesFirst(next[0], playerMove, next[1], enemyMove)
      ? [[0, playerMove], [1, enemyMove]]
      : [[1, enemyMove], [0, playerMove]];
    const steps: Step[] = [{ text: t(`Turno ${turnNumber}`, `Turn ${turnNumber}`), tone: 'turn', turn: turnNumber }];
    let won: SideIdx | null = null;

    for (const [side, move] of order) {
      const attacker = next[side];
      const target = other(side);
      const defender = next[target];
      const moveName = prettifyName(move.name);
      steps.push({ text: t(`${sideName(side, attacker)} usou ${moveName}!`, `${sideName(side, attacker)} used ${moveName}!`), tone: 'info', attacker: side });

      const result = attack(attacker, defender, move);
      if (result.missed) {
        steps.push({ text: t('Mas o golpe errou!', 'But it missed!'), tone: 'neutral', target, missed: true });
        continue;
      }
      if (result.effectiveness === 0) {
        steps.push({ text: t(`Não afeta ${pokeName(defender)}...`, `It doesn't affect ${pokeName(defender)}...`), tone: 'neutral', target, missed: true });
        continue;
      }
      const lost = Math.min(defender.hp, result.damage); // never report more than the HP that was left
      defender.hp -= lost;
      const pct = Math.round((lost / defender.maxHp) * 100);
      const notes = [
        result.critical ? t('Golpe crítico!', 'A critical hit!') : '',
        result.effectiveness > 1 ? t('É super eficaz!', "It's super effective!") : '',
        result.effectiveness < 1 ? t('Não é muito eficaz...', "It's not very effective...") : '',
      ].filter(Boolean).join(' ');
      steps.push({
        text: `${t(`${pokeName(defender)} perdeu ${lost} HP (${pct}%).`, `${pokeName(defender)} lost ${lost} HP (${pct}%).`)} ${notes}`.trim(),
        tone: side === 0 ? 'good' : 'bad',
        target,
        hp: defender.hp,
        damage: lost,
        critical: result.critical,
      });
      if (defender.hp === 0) {
        steps.push({ text: t(`${sideName(target, defender)} desmaiou!`, `${sideName(target, defender)} fainted!`), tone: side === 0 ? 'good' : 'bad', target, fainted: true });
        won = side;
        break;
      }
    }
    return { next, steps, won };
  };

  /** Plays the steps one by one so the player can follow each attack. */
  const play = async (steps: Step[], finalState: [Battler, Battler], won: SideIdx | null, delay: number) => {
    const run = ++runRef.current;
    setBusy(true);
    for (const step of steps) {
      if (runRef.current !== run) return;
      if (step.turn) setTurn(step.turn);
      setCurrent(step);
      setLog(prev => [...prev, step]);
      if (step.attacker !== undefined) {
        setAnim({ key: Date.now(), side: step.attacker, kind: 'attack' });
      } else if (step.target !== undefined && step.hp !== undefined) {
        const { target, hp } = step;
        setBattlers(prev => {
          const copy: [Battler | null, Battler | null] = [...prev];
          const b = copy[target];
          if (b) copy[target] = { ...b, hp };
          return copy;
        });
        setAnim({ key: Date.now(), side: target, kind: 'hit', damage: step.damage, critical: step.critical });
      } else if (step.missed && step.target !== undefined) {
        setAnim({ key: Date.now(), side: step.target, kind: 'miss' });
      }
      await sleep(step.tone === 'turn' ? delay / 2 : delay);
    }
    if (runRef.current !== run) return;
    setBattlers(finalState);
    setWinner(won);
    setTurn(prev => (won === null ? prev + 1 : prev));
    if (won === null) setCurrent(null);
    setBusy(false);
  };

  const chooseMove = (move: BattleMove) => {
    const [p, e] = battlers;
    if (!p || !e || busy || winner !== null) return;
    const { next, steps, won } = computeTurn(move, [p, e], turn);
    play(steps, next, won, 1000);
  };

  const autoBattle = () => {
    let [p, e] = battlers;
    if (!p || !e || busy || winner !== null) return;
    const steps: Step[] = [];
    let won: SideIdx | null = null;
    for (let n = turn; won === null && n < turn + 100; n++) {
      const result = computeTurn(bestMove(p, e), [p, e], n);
      steps.push(...result.steps);
      [p, e] = result.next;
      won = result.won;
    }
    play(steps, [p, e], won, 450);
  };

  const startBattle = () => {
    resetBattleState();
    setBattlers(([p, e]) => [p && { ...p, hp: p.maxHp }, e && { ...e, hp: e.maxHp }]);
    setPhase('battle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToSetup = () => {
    resetBattleState();
    setBattlers(([p, e]) => [p && { ...p, hp: p.maxHp }, e && { ...e, hp: e.maxHp }]);
    setPhase('setup');
  };

  const teamMembers = teams.flatMap(team => team.members.map(id => ({ id, team: team.name })));
  const [player, enemy] = battlers;

  // ---------------------------------------------------------------- setup

  const renderChooser = (side: SideIdx) => {
    const battler = battlers[side];
    return (
      <section className="bg-white rounded-2xl shadow-lg p-5 flex flex-col">
        <div className="flex items-center gap-2 mb-3">
          <span className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold text-white ${side === 0 ? 'bg-indigo-600' : 'bg-rose-500'}`}>
            {side + 1}
          </span>
          <h2 className="font-bold text-gray-800">
            {side === 0 ? t('Escolha o seu Pokémon', 'Choose your Pokémon') : t('Escolha o oponente', 'Choose the opponent')}
          </h2>
          {side === 1 && <span className="text-xs text-gray-400">{t('(o computador joga com ele)', '(played by the computer)')}</span>}
        </div>

        {loadingSide === side ? (
          <div className="flex-1 flex flex-col items-center justify-center py-10 text-indigo-600 gap-2">
            <Loader2 className="animate-spin" />
            <span className="text-sm">{t('Preparando os golpes...', 'Preparing moves...')}</span>
          </div>
        ) : battler ? (
          <div className="flex gap-4 items-start battle-pop">
            <img src={battler.image} alt={battler.name} className="w-28 h-28 object-contain shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xl font-bold text-gray-800">{pokeName(battler)}</p>
              <div className="flex gap-1 mb-2">{battler.types.map(type => <TypeBadge key={type} type={type} label={typeLabel(type)} />)}</div>
              <div className="space-y-1">
                {STAT_ROWS.map(row => {
                  const value = battler[row.key] as number;
                  const max = row.key === 'maxHp' ? 300 : 220;
                  return (
                    <div key={row.key} className="flex items-center gap-2 text-xs">
                      <span className="w-20 text-gray-500">{t(row.pt, row.en)}</span>
                      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${side === 0 ? 'bg-indigo-400' : 'bg-rose-400'}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
                      </div>
                      <span className="w-8 text-right font-semibold text-gray-700">{value}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center py-10 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 text-sm">
            {t('Nenhum Pokémon escolhido', 'No Pokémon chosen')}
          </div>
        )}

        {battler && loadingSide !== side && (
          <div className="mt-3">
            <p className="text-xs text-gray-500 mb-1">{t('Golpes que ele vai usar:', 'Moves it will use:')}</p>
            <div className="flex flex-wrap gap-1">
              {battler.moves.map(move => (
                <span key={move.name} className="text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: getPokemonTypeColor(move.type), color: getPokemonTypeColor(move.type) }}>
                  {prettifyName(move.name)}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
          <PokemonPicker onPick={p => setSide(side, p)} submitLabel={t('Escolher', 'Choose')} compact allowRandom />
          <div>
            <p className="text-xs text-gray-500 mb-1">{t('Escolha rápida:', 'Quick pick:')}</p>
            <div className="flex flex-wrap gap-1">
              {QUICK_PICKS.map(id => (
                <button
                  key={id}
                  onClick={() => loadById(side, id)}
                  disabled={loadingSide !== null}
                  className={`w-11 h-11 rounded-xl border transition hover:scale-110 disabled:opacity-40 ${battler?.id === id ? 'border-indigo-400 bg-indigo-50' : 'border-gray-100 bg-gray-50'}`}
                  title={`#${id}`}
                >
                  <img src={spriteUrl(id)} alt={`#${id}`} className="w-full h-full object-contain" loading="lazy" />
                </button>
              ))}
            </div>
          </div>
          {teamMembers.length > 0 && (
            <select
              className="w-full border border-gray-200 rounded-full px-3 py-1.5 text-sm text-gray-600 bg-white"
              value=""
              onChange={e => loadById(side, e.target.value)}
              aria-label={t('Escolher dos meus times', 'Pick from my teams')}
            >
              <option value="">{t('Ou escolha dos seus times...', 'Or pick from your teams...')}</option>
              {teamMembers.map(({ id, team }, i) => (
                <option key={`${team}-${id}-${i}`} value={id}>{team} · #{id}</option>
              ))}
            </select>
          )}
        </div>
      </section>
    );
  };

  const renderMatchup = (p: Battler, e: Battler) => {
    const pBest = bestMove(p, e);
    const eBest = bestMove(e, p);
    const pHits = hitsToKnockOut(p, e);
    const eHits = hitsToKnockOut(e, p);
    const pFaster = p.speed > e.speed;
    const tie = p.speed === e.speed;
    const playerFavored = pHits < eHits || (pHits === eHits && pFaster);
    const even = pHits === eHits && tie;
    const hitsText = (n: number) => (Number.isFinite(n) ? t(`~${n} golpe${n > 1 ? 's' : ''}`, `~${n} hit${n > 1 ? 's' : ''}`) : t('não consegue', "can't"));

    const rows = [
      {
        icon: <Gauge size={18} className="text-sky-500" />,
        title: t('Quem ataca primeiro', 'Who moves first'),
        text: tie
          ? t(`Mesma velocidade (${p.speed}): é sorteado a cada turno.`, `Same speed (${p.speed}): decided at random each turn.`)
          : t(`${pokeName(pFaster ? p : e)} é mais rápido (${Math.max(p.speed, e.speed)} contra ${Math.min(p.speed, e.speed)}) e ataca primeiro.`,
            `${pokeName(pFaster ? p : e)} is faster (${Math.max(p.speed, e.speed)} vs ${Math.min(p.speed, e.speed)}) and attacks first.`),
      },
      {
        icon: <Zap size={18} className="text-amber-500" />,
        title: t('Melhor golpe de cada um', 'Best move of each'),
        text: `${pokeName(p)}: ${prettifyName(pBest.name)} (${effectInfo(typeEffectiveness(pBest.type, e.types)).label.toLowerCase()}) · ${pokeName(e)}: ${prettifyName(eBest.name)} (${effectInfo(typeEffectiveness(eBest.type, p.types)).label.toLowerCase()})`,
      },
      {
        icon: <Swords size={18} className="text-rose-500" />,
        title: t('Golpes para vencer', 'Hits to win'),
        text: t(`${pokeName(p)} precisa de ${hitsText(pHits)}; ${pokeName(e)} precisa de ${hitsText(eHits)}.`,
          `${pokeName(p)} needs ${hitsText(pHits)}; ${pokeName(e)} needs ${hitsText(eHits)}.`),
      },
    ];

    return (
      <section className="bg-white rounded-2xl shadow-lg p-5 mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-bold text-gray-800 flex items-center gap-2"><Sparkles size={18} className="text-indigo-500" /> {t('Análise do confronto', 'Matchup analysis')}</h2>
          <span className={`text-sm font-semibold px-3 py-1 rounded-full ${even ? 'bg-gray-100 text-gray-600' : playerFavored ? 'bg-green-100 text-green-700' : 'bg-rose-100 text-rose-700'}`}>
            {even ? t('Confronto equilibrado', 'Even matchup') : t(`Favorito: ${pokeName(playerFavored ? p : e)}`, `Favorite: ${pokeName(playerFavored ? p : e)}`)}
          </span>
        </div>
        <ul className="grid md:grid-cols-3 gap-3">
          {rows.map(row => (
            <li key={row.title} className="bg-gray-50 rounded-xl p-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-1">{row.icon} {row.title}</p>
              <p className="text-sm text-gray-600">{row.text}</p>
            </li>
          ))}
        </ul>
        <div className="text-center mt-5">
          <button
            onClick={startBattle}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 text-white text-lg font-bold shadow-lg hover:brightness-110 active:scale-95 transition"
          >
            <Swords size={22} /> {t('Começar batalha!', 'Start battle!')}
          </button>
        </div>
      </section>
    );
  };

  // ---------------------------------------------------------------- battle

  const renderNameplate = (side: SideIdx, b: Battler) => (
    <div className={`absolute ${side === 1 ? 'left-3 top-3' : 'right-3 bottom-3'} w-[46%] max-w-[17rem] bg-white/90 backdrop-blur rounded-xl shadow-md px-3 py-2`}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-bold text-gray-800 truncate">{pokeName(b)}</p>
        <span className="text-xs text-gray-500 shrink-0">{t('Nv.', 'Lv.')} {BATTLE_LEVEL}</span>
      </div>
      <div className="flex gap-1 mb-1">{b.types.map(type => <TypeBadge key={type} type={type} label={typeLabel(type)} small />)}</div>
      <HpBar hp={b.hp} maxHp={b.maxHp} />
      <p className="text-[11px] text-gray-600 text-right mt-0.5 tabular-nums">{b.hp} / {b.maxHp}</p>
    </div>
  );

  const renderSprite = (side: SideIdx, b: Battler) => {
    const active = anim && anim.side === side ? anim : null;
    const motion = b.hp === 0 && (winner !== null || current?.fainted)
      ? 'battle-faint'
      : active?.kind === 'attack' ? (side === 0 ? 'battle-lunge-right' : 'battle-lunge-left')
        : active?.kind === 'hit' ? 'battle-hit' : 'battle-idle';
    const position = side === 1
      ? 'right-[8%] top-[6%] w-28 h-28 sm:w-40 sm:h-40'
      : 'left-[6%] bottom-[6%] w-32 h-32 sm:w-48 sm:h-48';
    return (
      <div className={`absolute ${position}`}>
        <div className={`absolute inset-x-0 bottom-0 h-1/4 rounded-[50%] ${side === 1 ? 'bg-lime-700/25' : 'bg-lime-800/30'} translate-y-1/3 scale-x-125`} />
        {/* The animation sits on the wrapper: its transform would undo the mirroring of the image */}
        <div key={active ? active.key : 'idle'} className={`relative w-full h-full ${motion}`}>
          <img
            src={b.image}
            alt={pokeName(b)}
            className={`w-full h-full object-contain drop-shadow-xl ${side === 0 ? '-scale-x-100' : ''}`}
          />
        </div>
        {active && active.kind === 'hit' && active.damage !== undefined && (
          <span key={`dmg-${active.key}`} className={`battle-float absolute left-1/2 top-0 font-black text-2xl sm:text-3xl drop-shadow ${active.critical ? 'text-amber-400' : 'text-red-500'}`} style={{ WebkitTextStroke: '1px white' }}>
            -{active.damage}{active.critical ? '!' : ''}
          </span>
        )}
        {active && active.kind === 'miss' && (
          <span key={`miss-${active.key}`} className="battle-float absolute left-1/2 top-0 font-black text-xl text-gray-600" style={{ WebkitTextStroke: '1px white' }}>
            {t('Errou', 'Miss')}
          </span>
        )}
      </div>
    );
  };

  const renderArena = (p: Battler, e: Battler) => (
    <div className="relative h-72 sm:h-96 rounded-3xl overflow-hidden shadow-xl bg-gradient-to-b from-sky-300 via-sky-100 to-lime-200">
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-lime-200/0 to-lime-300/70" />
      {renderSprite(1, e)}
      {renderSprite(0, p)}
      {renderNameplate(1, e)}
      {renderNameplate(0, p)}
      <span className="absolute left-3 bottom-3 sm:left-1/2 sm:bottom-auto sm:-translate-x-1/2 sm:top-3 text-xs font-semibold bg-black/40 text-white px-3 py-1 rounded-full">
        {t(`Turno ${turn}`, `Turn ${turn}`)}
      </span>

      {winner !== null && !busy && (
        <div className="absolute inset-0 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl px-8 py-6 text-center max-w-sm battle-pop">
            {winner === 0
              ? <Trophy className="mx-auto text-yellow-500 mb-2" size={44} />
              : <Flag className="mx-auto text-gray-400 mb-2" size={44} />}
            <p className="text-2xl font-black text-gray-800">{winner === 0 ? t('Você venceu!', 'You won!') : t('Você perdeu!', 'You lost!')}</p>
            <p className="text-sm text-gray-500 mt-1">
              {t(`${pokeName(winner === 0 ? p : e)} venceu em ${turn} turno${turn > 1 ? 's' : ''}, com ${(winner === 0 ? p : e).hp} HP sobrando.`,
                `${pokeName(winner === 0 ? p : e)} won in ${turn} turn${turn > 1 ? 's' : ''}, with ${(winner === 0 ? p : e).hp} HP left.`)}
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              <button onClick={startBattle} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-600 text-white font-medium hover:bg-indigo-700">
                <RotateCcw size={16} /> {t('Revanche', 'Rematch')}
              </button>
              <button onClick={backToSetup} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 text-gray-700 hover:bg-gray-50">
                <ArrowLeftRight size={16} /> {t('Trocar Pokémon', 'Change Pokémon')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const narrationText = (p: Battler) =>
    current?.text ?? (winner === null ? t(`O que ${pokeName(p)} vai fazer?`, `What will ${pokeName(p)} do?`) : '');

  const renderMoves = (p: Battler, e: Battler) => (
    <section className="bg-white rounded-2xl shadow-lg p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="font-bold text-gray-800">{t('Escolha um golpe', 'Choose a move')}</h2>
        <p className="text-xs text-gray-500">
          {p.speed === e.speed
            ? t('Mesma velocidade: quem ataca primeiro é sorteado', 'Same speed: who goes first is random')
            : p.speed > e.speed
              ? t(`Você ataca primeiro (Velocidade ${p.speed} contra ${e.speed})`, `You attack first (Speed ${p.speed} vs ${e.speed})`)
              : t(`O oponente ataca primeiro (Velocidade ${e.speed} contra ${p.speed})`, `The opponent attacks first (Speed ${e.speed} vs ${p.speed})`)}
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {p.moves.map(move => {
          const eff = typeEffectiveness(move.type, e.types);
          const info = effectInfo(eff);
          const [min, max] = damageRange(p, e, move);
          const pct = (n: number) => Math.min(100, Math.round((n / e.maxHp) * 100));
          const stab = p.types.includes(move.type);
          return (
            <button
              key={move.name}
              onClick={() => chooseMove(move)}
              disabled={busy || winner !== null}
              className="text-left rounded-xl border border-gray-100 bg-gray-50 hover:bg-white hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition p-3 border-l-[6px] disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
              style={{ borderLeftColor: getPokemonTypeColor(move.type) }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-gray-800">{prettifyName(move.name)}</span>
                <TypeBadge type={move.type} label={typeLabel(move.type)} />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {move.damageClass === 'physical' ? t('Físico', 'Physical') : t('Especial', 'Special')}
                {' · '}{t('Poder', 'Power')} {move.power}
                {' · '}{t('Precisão', 'Accuracy')} {move.accuracy}%
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${info.cls}`}>{info.label}</span>
                {stab && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">{t('Mesmo tipo +50%', 'Same type +50%')}</span>}
              </div>
              <p className="text-xs text-gray-600 mt-2">
                {eff === 0
                  ? t('Não causa dano neste oponente.', 'Deals no damage to this opponent.')
                  : t(`Dano estimado: ${pct(min)}–${pct(max)}% do HP do oponente`, `Estimated damage: ${pct(min)}–${pct(max)}% of the foe's HP`)}
              </p>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2 mt-4">
        <button onClick={autoBattle} disabled={busy || winner !== null} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50">
          <FastForward size={16} /> {t('Batalha automática', 'Auto battle')}
        </button>
        <button onClick={startBattle} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 text-gray-600 text-sm hover:bg-gray-50">
          <RotateCcw size={16} /> {t('Recomeçar', 'Restart')}
        </button>
        <button onClick={backToSetup} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 text-gray-600 text-sm hover:bg-gray-50">
          <ArrowLeftRight size={16} /> {t('Trocar Pokémon', 'Change Pokémon')}
        </button>
      </div>
    </section>
  );

  const toneClass: Record<Step['tone'], string> = {
    turn: 'text-gray-400 font-semibold uppercase tracking-wide text-[11px] pt-2',
    info: 'text-gray-800',
    good: 'text-green-700',
    bad: 'text-rose-700',
    neutral: 'text-gray-500',
  };

  const renderHelp = () => (
    <details className="bg-white/70 rounded-2xl shadow p-4 group">
      <summary className="cursor-pointer font-semibold text-gray-700 flex items-center gap-2 list-none">
        <HelpCircle size={18} className="text-indigo-500" /> {t('Como funciona a batalha?', 'How does the battle work?')}
        <ChevronDown size={16} className="ml-auto transition group-open:rotate-180" />
      </summary>
      <ul className="mt-3 space-y-1.5 text-sm text-gray-600 list-disc pl-5">
        <li>{t('Os dois Pokémon lutam no nível 50. Você escolhe um golpe por turno e o computador escolhe o golpe mais forte dele.', 'Both Pokémon fight at level 50. You pick one move per turn and the computer picks its strongest move.')}</li>
        <li>{t('Quem tem mais Velocidade ataca primeiro.', 'The one with higher Speed attacks first.')}</li>
        <li>{t('O dano depende do Poder do golpe e do Ataque de quem bate contra a Defesa de quem apanha. Golpes físicos usam Ataque e Defesa; golpes especiais usam At. Esp. e Def. Esp.', "Damage depends on the move's Power and the attacker's Attack against the target's Defense. Physical moves use Attack and Defense; special moves use Sp. Atk and Sp. Def.")}</li>
        <li>{t('Tipo importa: um golpe super eficaz causa o dobro de dano (ou 4×); um pouco eficaz, metade. Se o golpe for do mesmo tipo do Pokémon, ganha +50%.', 'Types matter: a super effective move deals double damage (or 4×); a not very effective one, half. A move of the same type as the Pokémon gets +50%.')}</li>
        <li>{t('Há sorte: o golpe pode errar (veja a Precisão), o dano varia um pouco e às vezes sai um golpe crítico (+50%).', 'There is luck: moves can miss (see Accuracy), damage varies a little and sometimes there is a critical hit (+50%).')}</li>
        <li>{t('Vence quem deixar o HP do outro em zero.', "Whoever brings the other's HP to zero wins.")}</li>
      </ul>
    </details>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-rose-50 to-indigo-50">
      <div className="container mx-auto px-4 py-6 sm:py-8 max-w-5xl">
        <header className="text-center mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 flex items-center justify-center gap-3">
            <Swords className="text-orange-500" size={34} /> {t('Simulador de Batalha', 'Battle Simulator')}
          </h1>
          <p className="text-gray-600 mt-1">
            {phase === 'setup'
              ? t('Escolha dois Pokémon, veja quem leva vantagem e comece a luta.', 'Pick two Pokémon, see who has the edge and start the fight.')
              : t('Escolha um golpe a cada turno. A dica em cada golpe mostra quanto dano ele deve causar.', 'Pick a move each turn. Each move shows how much damage it should deal.')}
          </p>
        </header>

        {phase === 'setup' || !player || !enemy ? (
          <>
            <div className="grid md:grid-cols-2 gap-6">
              {renderChooser(0)}
              {renderChooser(1)}
            </div>
            {player && enemy && loadingSide === null
              ? renderMatchup(player, enemy)
              : (
                <p className="text-center text-sm text-gray-500 mt-6">
                  {t('Escolha os dois Pokémon para ver a análise e começar.', 'Choose both Pokémon to see the analysis and start.')}
                </p>
              )}
            <div className="mt-6">{renderHelp()}</div>
          </>
        ) : (
          <div className="space-y-4">
            {renderArena(player, enemy)}

            <div
              className="bg-gray-900 text-white rounded-2xl px-5 py-4 min-h-[4rem] flex items-center text-base sm:text-lg font-medium shadow-lg border-4 border-gray-700"
              aria-live="polite"
            >
              <span key={log.length} className="battle-pop">{narrationText(player)}</span>
            </div>

            {renderMoves(player, enemy)}

            {log.length > 0 && (
              <details className="bg-white rounded-2xl shadow p-4 group">
                <summary className="cursor-pointer font-semibold text-gray-700 flex items-center gap-2 list-none">
                  {t(`Histórico da batalha (${log.filter(s => s.tone !== 'turn').length})`, `Battle history (${log.filter(s => s.tone !== 'turn').length})`)}
                  <ChevronDown size={16} className="ml-auto transition group-open:rotate-180" />
                </summary>
                <div ref={logRef} className="mt-2 max-h-64 overflow-y-auto text-sm space-y-0.5">
                  {log.map((step, i) => <p key={i} className={toneClass[step.tone]}>{step.text}</p>)}
                </div>
              </details>
            )}

            {renderHelp()}
          </div>
        )}
      </div>
    </div>
  );
};
