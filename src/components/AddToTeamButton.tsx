import React, { useEffect, useRef, useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { MAX_TEAM_SIZE, useTeams } from '../context/TeamsContext';
import { useLanguage } from '../context/LanguageContext';

interface AddToTeamButtonProps {
  pokemonId: number;
}

export const AddToTeamButton: React.FC<AddToTeamButtonProps> = ({ pokemonId }) => {
  const { teams, createTeam, addMember } = useTeams();
  const { tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(''), 2500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const add = (teamId: string, teamName: string) => {
    const result = addMember(teamId, pokemonId);
    setFeedback({
      added: tr(`Adicionado a ${teamName}`, `Added to ${teamName}`),
      full: tr(`${teamName} já tem ${MAX_TEAM_SIZE} Pokémon`, `${teamName} already has ${MAX_TEAM_SIZE} Pokémon`),
      duplicate: tr(`Já está em ${teamName}`, `Already in ${teamName}`),
    }[result]);
    setOpen(false);
  };

  const addToNewTeam = () => {
    const name = tr(`Time ${teams.length + 1}`, `Team ${teams.length + 1}`);
    const id = createTeam(name);
    // The new team is created in the same render cycle, so add directly by id
    setTimeout(() => add(id, name), 0);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 rounded-full font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 hover:text-indigo-600 transition-all"
        aria-expanded={open}
      >
        <Users size={18} />
        {tr('Adicionar ao Time', 'Add to Team')}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-gray-100 z-30 py-2">
          {teams.map(team => (
            <button
              key={team.id}
              onClick={() => add(team.id, team.name)}
              disabled={team.members.length >= MAX_TEAM_SIZE}
              className="w-full text-left px-4 py-2 text-sm hover:bg-indigo-50 disabled:opacity-40 disabled:cursor-not-allowed flex justify-between"
            >
              <span className="truncate">{team.name}</span>
              <span className="text-gray-400">{team.members.length}/{MAX_TEAM_SIZE}</span>
            </button>
          ))}
          <button
            onClick={addToNewTeam}
            className="w-full text-left px-4 py-2 text-sm text-indigo-600 font-medium hover:bg-indigo-50 flex items-center gap-2 border-t border-gray-100 mt-1"
          >
            <Plus size={16} /> {tr('Criar novo time', 'Create new team')}
          </button>
        </div>
      )}
      {feedback && (
        <div role="status" className="absolute right-0 mt-2 whitespace-nowrap bg-gray-800 text-white text-xs rounded-lg px-3 py-2 shadow-lg z-30">
          {feedback}
        </div>
      )}
    </div>
  );
};
