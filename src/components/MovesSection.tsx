import React, { useEffect, useMemo, useState } from 'react';
import { Swords } from 'lucide-react';
import { ServiceContainer } from '../services/PokemonService';
import { MoveDetail, Pokemon } from '../types/pokemon';
import { useLanguage } from '../context/LanguageContext';
import { extractPokemonId, getPokemonTypeColor, prettifyName, translatePokemonType } from '../utils/helpers';

interface MovesSectionProps {
  pokemon: Pokemon;
}

interface LearnedMove {
  name: string;
  url: string;
  level: number;
}

const METHOD_ORDER = ['level-up', 'machine', 'egg', 'tutor'];

export const MovesSection: React.FC<MovesSectionProps> = ({ pokemon }) => {
  const { language, tr } = useLanguage();
  const [versionGroup, setVersionGroup] = useState('');
  const [method, setMethod] = useState('level-up');
  const [details, setDetails] = useState<Record<string, MoveDetail>>({});

  // Version groups this Pokémon has moves in, newest first (by PokéAPI id)
  const versionGroups = useMemo(() => {
    const groups = new Map<string, number>();
    pokemon.moves?.forEach(entry =>
      entry.version_group_details.forEach(d => groups.set(d.version_group.name, extractPokemonId(d.version_group.url))));
    return [...groups.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [pokemon]);

  useEffect(() => {
    setVersionGroup(versionGroups[0] ?? '');
  }, [versionGroups]);

  // Moves learned in the selected version group, by learn method
  const byMethod = useMemo(() => {
    const result: Record<string, LearnedMove[]> = {};
    pokemon.moves?.forEach(entry => {
      entry.version_group_details
        .filter(d => d.version_group.name === versionGroup)
        .forEach(d => {
          const list = (result[d.move_learn_method.name] ??= []);
          if (!list.some(m => m.name === entry.move.name && m.level === d.level_learned_at)) {
            list.push({ name: entry.move.name, url: entry.move.url, level: d.level_learned_at });
          }
        });
    });
    Object.values(result).forEach(list =>
      list.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)));
    return result;
  }, [pokemon, versionGroup]);

  const methods = useMemo(() =>
    Object.keys(byMethod).sort((a, b) =>
      (METHOD_ORDER.indexOf(a) + 1 || 99) - (METHOD_ORDER.indexOf(b) + 1 || 99)), [byMethod]);

  useEffect(() => {
    if (methods.length > 0 && !methods.includes(method)) setMethod(methods[0]);
  }, [methods, method]);

  const visible = byMethod[method] ?? [];

  // Load move details (type, power...) only for the visible list
  useEffect(() => {
    let active = true;
    const service = ServiceContainer.getInstance().getPokemonService();
    visible
      .filter(move => !details[move.name])
      .forEach(move => {
        service.getMove(move.url)
          .then(detail => active && setDetails(prev => ({ ...prev, [move.name]: detail })))
          .catch(() => undefined);
      });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const methodLabel = (name: string) => ({
    'level-up': tr('Por nível', 'Level up'),
    machine: tr('TM/HM', 'TM/HM'),
    egg: tr('Ovo', 'Egg'),
    tutor: tr('Tutor', 'Tutor'),
  }[name] ?? prettifyName(name));

  const classLabel = (name?: string) => ({
    physical: tr('Físico', 'Physical'),
    special: tr('Especial', 'Special'),
    status: tr('Status', 'Status'),
  }[name ?? ''] ?? '—');

  if (!pokemon.moves || pokemon.moves.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Swords className="text-orange-500" size={22} />
          {tr('Movimentos', 'Moves')}
        </h2>
        {versionGroups.length > 1 && (
          <label className="text-sm text-gray-600 flex items-center gap-2">
            {tr('Jogo', 'Game')}
            <select
              value={versionGroup}
              onChange={e => setVersionGroup(e.target.value)}
              className="border border-gray-200 rounded-lg px-2 py-1 text-sm bg-white"
            >
              {versionGroups.map(group => (
                <option key={group} value={group}>{prettifyName(group)}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-4" role="tablist">
        {methods.map(name => (
          <button
            key={name}
            role="tab"
            aria-selected={method === name}
            onClick={() => setMethod(name)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              method === name ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {methodLabel(name)} ({byMethod[name].length})
          </button>
        ))}
      </div>

      <div className="max-h-96 overflow-y-auto rounded-lg border border-gray-100">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase sticky top-0">
            <tr>
              {method === 'level-up' && <th className="px-3 py-2 text-left">{tr('Nv.', 'Lv.')}</th>}
              <th className="px-3 py-2 text-left">{tr('Movimento', 'Move')}</th>
              <th className="px-3 py-2 text-left">{tr('Tipo', 'Type')}</th>
              <th className="px-3 py-2 text-left hidden sm:table-cell">{tr('Categoria', 'Category')}</th>
              <th className="px-3 py-2 text-right">{tr('Poder', 'Power')}</th>
              <th className="px-3 py-2 text-right">{tr('Prec.', 'Acc.')}</th>
              <th className="px-3 py-2 text-right hidden sm:table-cell">PP</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(move => {
              const d = details[move.name];
              return (
                <tr key={`${move.name}-${move.level}`} className="border-t border-gray-100">
                  {method === 'level-up' && <td className="px-3 py-2 text-gray-500">{move.level || '—'}</td>}
                  <td className="px-3 py-2 font-medium text-gray-800">{prettifyName(move.name)}</td>
                  <td className="px-3 py-2">
                    {d ? (
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-semibold text-white"
                        style={{ backgroundColor: getPokemonTypeColor(d.type.name) }}
                      >
                        {translatePokemonType(d.type.name, language)}
                      </span>
                    ) : (
                      <span className="inline-block w-14 h-4 bg-gray-100 rounded-full animate-pulse" />
                    )}
                  </td>
                  <td className="px-3 py-2 text-gray-600 hidden sm:table-cell">{classLabel(d?.damage_class?.name)}</td>
                  <td className="px-3 py-2 text-right text-gray-800">{d?.power ?? '—'}</td>
                  <td className="px-3 py-2 text-right text-gray-800">{d?.accuracy != null ? `${d.accuracy}%` : '—'}</td>
                  <td className="px-3 py-2 text-right text-gray-800 hidden sm:table-cell">{d?.pp ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
