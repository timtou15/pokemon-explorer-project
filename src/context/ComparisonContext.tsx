import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { ServiceContainer } from '../services/PokemonService';
import { Pokemon } from '../types/pokemon';

interface ComparisonContextType {
  comparisonList: Pokemon[];
  addToComparison: (pokemon: Pokemon) => void;
  removeFromComparison: (pokemonId: number) => void;
  clearComparison: () => void;
  isInComparison: (pokemonId: number) => boolean;
  maxComparisons: number;
  savedComparisons: SavedComparison[];
  saveCurrentComparison: (name: string) => void;
  deleteSavedComparison: (id: string) => void;
  loadSavedComparison: (saved: SavedComparison) => Promise<void>;
}

export interface SavedComparison {
  id: string;
  name: string;
  pokemonIds: number[];
  savedAt: number;
}

const SAVED_KEY = 'pokemon-saved-comparisons';

const loadSaved = (): SavedComparison[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const ComparisonContext = createContext<ComparisonContextType | undefined>(undefined);

interface ComparisonProviderProps {
  children: ReactNode;
}

export const ComparisonProvider: React.FC<ComparisonProviderProps> = ({ children }) => {
  const [comparisonList, setComparisonList] = useState<Pokemon[]>([]);
  const maxComparisons = 4; // Máximo de 4 Pokémon para comparação
  const [savedComparisons, setSavedComparisons] = useState<SavedComparison[]>(loadSaved);

  useEffect(() => {
    localStorage.setItem(SAVED_KEY, JSON.stringify(savedComparisons));
  }, [savedComparisons]);

  const saveCurrentComparison = (name: string) => {
    if (comparisonList.length === 0) return;
    const fallback = comparisonList.map(p => p.name).join(' vs ');
    setSavedComparisons(prev => [
      { id: `${Date.now().toString(36)}`, name: name.trim() || fallback, pokemonIds: comparisonList.map(p => p.id), savedAt: Date.now() },
      ...prev,
    ]);
  };

  const deleteSavedComparison = (id: string) =>
    setSavedComparisons(prev => prev.filter(saved => saved.id !== id));

  const loadSavedComparison = async (saved: SavedComparison) => {
    const service = ServiceContainer.getInstance().getPokemonService();
    const pokemons = await service.getPokemonBatch(saved.pokemonIds);
    setComparisonList(pokemons.slice(0, maxComparisons));
  };

  const addToComparison = (pokemon: Pokemon) => {
    setComparisonList(prev => {
      if (prev.length >= maxComparisons) {
        // Remove o primeiro e adiciona o novo
        return [...prev.slice(1), pokemon];
      }
      if (!prev.find(p => p.id === pokemon.id)) {
        return [...prev, pokemon];
      }
      return prev;
    });
  };

  const removeFromComparison = (pokemonId: number) => {
    setComparisonList(prev => prev.filter(pokemon => pokemon.id !== pokemonId));
  };

  const clearComparison = () => {
    setComparisonList([]);
  };

  const isInComparison = (pokemonId: number) => {
    return comparisonList.some(pokemon => pokemon.id === pokemonId);
  };

  return (
    <ComparisonContext.Provider value={{
      comparisonList,
      addToComparison,
      removeFromComparison,
      clearComparison,
      isInComparison,
      maxComparisons,
      savedComparisons,
      saveCurrentComparison,
      deleteSavedComparison,
      loadSavedComparison
    }}>
      {children}
    </ComparisonContext.Provider>
  );
};

export const useComparison = () => {
  const context = useContext(ComparisonContext);
  if (context === undefined) {
    throw new Error('useComparison must be used within a ComparisonProvider');
  }
  return context;
};