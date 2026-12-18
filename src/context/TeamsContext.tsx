import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export const MAX_TEAM_SIZE = 6;
const STORAGE_KEY = 'pokemon-teams';

export interface Team {
  id: string;
  name: string;
  members: number[]; // Pokémon ids
  createdAt: number;
}

export type AddMemberResult = 'added' | 'full' | 'duplicate';

interface TeamsContextType {
  teams: Team[];
  createTeam: (name: string) => string;
  renameTeam: (teamId: string, name: string) => void;
  deleteTeam: (teamId: string) => void;
  addMember: (teamId: string, pokemonId: number) => AddMemberResult;
  removeMember: (teamId: string, index: number) => void;
}

const TeamsContext = createContext<TeamsContextType | undefined>(undefined);

const loadTeams = (): Team[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const TeamsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [teams, setTeams] = useState<Team[]>(loadTeams);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
  }, [teams]);

  const createTeam = (name: string) => {
    const id = newId();
    setTeams(prev => [...prev, { id, name: name.trim() || `Time ${prev.length + 1}`, members: [], createdAt: Date.now() }]);
    return id;
  };

  const renameTeam = (teamId: string, name: string) =>
    setTeams(prev => prev.map(team => (team.id === teamId && name.trim() ? { ...team, name: name.trim() } : team)));

  const deleteTeam = (teamId: string) => setTeams(prev => prev.filter(team => team.id !== teamId));

  const addMember = (teamId: string, pokemonId: number): AddMemberResult => {
    const team = teams.find(t => t.id === teamId);
    if (team && team.members.length >= MAX_TEAM_SIZE) return 'full';
    if (team && team.members.includes(pokemonId)) return 'duplicate';
    setTeams(prev => prev.map(t =>
      t.id === teamId && t.members.length < MAX_TEAM_SIZE && !t.members.includes(pokemonId)
        ? { ...t, members: [...t.members, pokemonId] }
        : t));
    return 'added';
  };

  const removeMember = (teamId: string, index: number) =>
    setTeams(prev => prev.map(team =>
      team.id === teamId ? { ...team, members: team.members.filter((_, i) => i !== index) } : team));

  return (
    <TeamsContext.Provider value={{ teams, createTeam, renameTeam, deleteTeam, addMember, removeMember }}>
      {children}
    </TeamsContext.Provider>
  );
};

export const useTeams = () => {
  const context = useContext(TeamsContext);
  if (!context) throw new Error('useTeams must be used within a TeamsProvider');
  return context;
};
