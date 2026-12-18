import { useEffect, useState } from 'react';
import { Pokemon } from '../types/pokemon';
import { ServiceContainer } from '../services/PokemonService';

/** Loads several Pokémon by id, keeping already loaded ones (results keyed by id). */
export const usePokemonsByIds = (ids: number[]) => {
  const [byId, setById] = useState<Record<number, Pokemon>>({});
  const key = [...new Set(ids)].sort((a, b) => a - b).join(',');

  useEffect(() => {
    let active = true;
    const service = ServiceContainer.getInstance().getPokemonService();
    key.split(',').filter(Boolean).map(Number).forEach(id => {
      service.getPokemon(id)
        .then((pokemon: Pokemon) => active && setById(prev => (prev[id] ? prev : { ...prev, [id]: pokemon })))
        .catch(() => undefined);
    });
    return () => { active = false; };
  }, [key]);

  return byId;
};
