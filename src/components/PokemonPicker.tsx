import React, { useState } from 'react';
import { Search, Shuffle } from 'lucide-react';
import { Pokemon } from '../types/pokemon';
import { ServiceContainer } from '../services/PokemonService';
import { useLanguage } from '../context/LanguageContext';

interface PokemonPickerProps {
  onPick: (pokemon: Pokemon) => void;
  placeholder?: string;
  allowRandom?: boolean;
  compact?: boolean;
  submitLabel?: string;
}

/** Text field that finds a Pokémon by name or number. */
export const PokemonPicker: React.FC<PokemonPickerProps> = ({ onPick, placeholder, allowRandom = false, compact = false, submitLabel }) => {
  const { tr } = useLanguage();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const find = async (value: string | number) => {
    setLoading(true);
    setError('');
    try {
      const pokemon = await ServiceContainer.getInstance().getPokemonService()
        .getPokemon(typeof value === 'string' ? value.trim().toLowerCase().replace(/\s+/g, '-') : value);
      onPick(pokemon);
      setQuery('');
    } catch {
      setError(tr('Pokémon não encontrado', 'Pokémon not found'));
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) find(query);
  };

  return (
    <form onSubmit={submit} className="w-full">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={placeholder ?? tr('Nome ou número (ex.: pikachu, 25)', 'Name or number (e.g. pikachu, 25)')}
            className={`w-full pl-9 pr-3 ${compact ? 'py-1.5 text-sm' : 'py-2'} border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-300`}
            aria-label={tr('Buscar Pokémon', 'Search Pokémon')}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className={`${compact ? 'px-3 py-1.5 text-sm' : 'px-4 py-2'} rounded-full bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-50`}
        >
          {loading ? '...' : submitLabel ?? tr('Adicionar', 'Add')}
        </button>
        {allowRandom && (
          <button
            type="button"
            onClick={() => find(1 + Math.floor(Math.random() * 1025))}
            disabled={loading}
            title={tr('Pokémon aleatório', 'Random Pokémon')}
            className="px-3 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <Shuffle size={16} />
          </button>
        )}
      </div>
      {error && <p className="text-red-500 text-xs mt-1 ml-3">{error}</p>}
    </form>
  );
};
