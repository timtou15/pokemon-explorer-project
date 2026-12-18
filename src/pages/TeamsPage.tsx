import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Plus, Shield, Swords, Trash2, Users, X } from 'lucide-react';
import { MAX_TEAM_SIZE, Team, useTeams } from '../context/TeamsContext';
import { useLanguage } from '../context/LanguageContext';
import { usePokemonsByIds } from '../hooks/usePokemonsByIds';
import { PokemonPicker } from '../components/PokemonPicker';
import { Pokemon } from '../types/pokemon';
import { summarizeTeamTypes } from '../utils/typeChart';
import { capitalizeFirstLetter, formatPokemonId, getPokemonTypeColor, translatePokemonType } from '../utils/helpers';

const TeamCard: React.FC<{ team: Team; pokemonById: Record<number, Pokemon> }> = ({ team, pokemonById }) => {
  const { renameTeam, deleteTeam, addMember, removeMember } = useTeams();
  const { language, tr } = useLanguage();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(team.name);
  const [message, setMessage] = useState('');

  const members = team.members.map(id => pokemonById[id]);
  const loaded = members.filter((p): p is Pokemon => Boolean(p));

  const summary = useMemo(
    () => summarizeTeamTypes(loaded.map(p => p.types.map(t => t.type.name))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loaded.map(p => p.id).join(',')]
  );
  const weaknesses = summary.filter(s => s.weak > s.resistant && s.weak >= 2).sort((a, b) => b.weak - a.weak);
  const strengths = summary.filter(s => s.resistant >= 2 && s.weak === 0).sort((a, b) => b.resistant - a.resistant);
  const totalStats = loaded.reduce((sum, p) => sum + p.stats.reduce((s, st) => s + st.base_stat, 0), 0);

  const add = (pokemon: Pokemon) => {
    const result = addMember(team.id, pokemon.id);
    setMessage(result === 'full'
      ? tr(`O time já tem ${MAX_TEAM_SIZE} Pokémon`, `The team already has ${MAX_TEAM_SIZE} Pokémon`)
      : result === 'duplicate' ? tr('Este Pokémon já está no time', 'This Pokémon is already on the team') : '');
  };

  const saveName = () => {
    renameTeam(team.id, name);
    setEditing(false);
  };

  return (
    <section className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        {editing ? (
          <form onSubmit={e => { e.preventDefault(); saveName(); }} className="flex gap-2">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
              maxLength={40}
              className="border border-gray-200 rounded-lg px-3 py-1 font-bold text-lg"
              aria-label={tr('Nome do time', 'Team name')}
            />
            <button type="submit" className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-sm">{tr('Salvar', 'Save')}</button>
          </form>
        ) : (
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            {team.name}
            <button onClick={() => setEditing(true)} className="text-gray-400 hover:text-indigo-600" title={tr('Renomear', 'Rename')}>
              <Pencil size={16} />
            </button>
          </h2>
        )}
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">{team.members.length}/{MAX_TEAM_SIZE}</span>
          {team.members.length >= 2 && (
            <button
              onClick={() => navigate(`/battle?p1=${team.members[0]}&p2=${team.members[1]}`)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm bg-orange-100 text-orange-700 hover:bg-orange-200"
            >
              <Swords size={14} /> {tr('Treinar batalha', 'Practice battle')}
            </button>
          )}
          <button
            onClick={() => { if (confirm(tr(`Excluir o time "${team.name}"?`, `Delete team "${team.name}"?`))) deleteTeam(team.id); }}
            className="p-2 text-red-400 hover:text-red-600"
            title={tr('Excluir time', 'Delete team')}
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-4">
        {Array.from({ length: MAX_TEAM_SIZE }, (_, i) => {
          const id = team.members[i];
          const pokemon = id ? pokemonById[id] : undefined;
          if (!id) {
            return (
              <div key={i} className="aspect-square rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-300">
                <Plus size={22} />
              </div>
            );
          }
          return (
            <div key={i} className="relative aspect-square rounded-xl bg-gray-50 border border-gray-100 flex flex-col items-center justify-center p-1 group">
              <button
                onClick={() => removeMember(team.id, i)}
                className="absolute top-1 right-1 p-0.5 rounded-full bg-red-100 text-red-600 opacity-70 hover:opacity-100"
                title={tr('Remover', 'Remove')}
              >
                <X size={12} />
              </button>
              {pokemon ? (
                <button onClick={() => navigate(`/pokemon/${id}`)} className="flex flex-col items-center">
                  <img src={pokemon.sprites.front_default || pokemon.sprites.other['official-artwork']?.front_default} alt={pokemon.name} className="w-16 h-16 object-contain" />
                  <span className="text-xs font-semibold text-gray-700 truncate max-w-full">{capitalizeFirstLetter(pokemon.name)}</span>
                  <span className="flex gap-0.5 mt-0.5">
                    {pokemon.types.map(t => (
                      <span key={t.type.name} className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: getPokemonTypeColor(t.type.name) }} title={translatePokemonType(t.type.name, language)} />
                    ))}
                  </span>
                </button>
              ) : (
                <span className="text-xs text-gray-400">{formatPokemonId(id)}</span>
              )}
            </div>
          );
        })}
      </div>

      {team.members.length < MAX_TEAM_SIZE && (
        <div className="mb-4">
          <PokemonPicker onPick={add} compact allowRandom />
          {message && <p className="text-xs text-orange-600 mt-1 ml-3">{message}</p>}
        </div>
      )}

      {loaded.length > 0 && (
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-gray-500">{tr('Total de stats do time', 'Team base stat total')}</p>
            <p className="text-2xl font-bold text-gray-800">{totalStats}</p>
          </div>
          <div className="p-3 bg-red-50 rounded-lg">
            <p className="text-red-700 font-medium mb-1">{tr('Fraquezas em comum', 'Shared weaknesses')}</p>
            <div className="flex flex-wrap gap-1">
              {weaknesses.length === 0 && <span className="text-gray-500">{tr('Nenhuma grave', 'None major')}</span>}
              {weaknesses.map(w => (
                <span key={w.type} className="px-2 py-0.5 rounded-full text-xs font-semibold text-white" style={{ backgroundColor: getPokemonTypeColor(w.type) }}>
                  {translatePokemonType(w.type, language)} ×{w.weak}
                </span>
              ))}
            </div>
          </div>
          <div className="p-3 bg-green-50 rounded-lg">
            <p className="text-green-700 font-medium mb-1 flex items-center gap-1"><Shield size={14} /> {tr('Bem coberto contra', 'Well covered against')}</p>
            <div className="flex flex-wrap gap-1">
              {strengths.length === 0 && <span className="text-gray-500">—</span>}
              {strengths.slice(0, 8).map(s => (
                <span key={s.type} className="px-2 py-0.5 rounded-full text-xs font-semibold text-white" style={{ backgroundColor: getPokemonTypeColor(s.type) }}>
                  {translatePokemonType(s.type, language)}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export const TeamsPage: React.FC = () => {
  const { teams, createTeam } = useTeams();
  const { tr } = useLanguage();
  const [newName, setNewName] = useState('');
  const pokemonById = usePokemonsByIds(teams.flatMap(t => t.members));

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    createTeam(newName || tr(`Time ${teams.length + 1}`, `Team ${teams.length + 1}`));
    setNewName('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
            <Users className="text-indigo-500" size={36} /> {tr('Meus Times', 'My Teams')}
          </h1>
          <p className="text-gray-600">
            {tr('Monte times de até 6 Pokémon e veja as fraquezas e coberturas de tipo. Tudo fica salvo neste navegador.',
              'Build teams of up to 6 Pokémon and check their type weaknesses and coverage. Everything is saved in this browser.')}
          </p>
        </div>

        <form onSubmit={create} className="flex gap-2 max-w-md mx-auto mb-8">
          <input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            maxLength={40}
            placeholder={tr('Nome do novo time', 'New team name')}
            className="flex-1 px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
          <button type="submit" className="flex items-center gap-1 px-4 py-2 rounded-full bg-indigo-600 text-white font-medium hover:bg-indigo-700">
            <Plus size={18} /> {tr('Criar time', 'Create team')}
          </button>
        </form>

        {teams.length === 0 ? (
          <div className="text-center bg-white rounded-2xl shadow p-10 text-gray-500">
            {tr('Nenhum time ainda. Crie o primeiro acima ou use "Adicionar ao Time" na página de um Pokémon.',
              'No teams yet. Create one above or use "Add to Team" on any Pokémon page.')}
          </div>
        ) : (
          <div className="space-y-6">
            {teams.map(team => <TeamCard key={team.id} team={team} pokemonById={pokemonById} />)}
          </div>
        )}
      </div>
    </div>
  );
};
