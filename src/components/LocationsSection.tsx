import React, { useEffect, useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { ServiceContainer } from '../services/PokemonService';
import { EncounterResponseItem } from '../types/pokemon';
import { useLanguage } from '../context/LanguageContext';
import { prettifyName } from '../utils/helpers';

interface LocationsSectionProps {
  pokemonId: number;
}

interface AreaEncounter {
  area: string;
  minLevel: number;
  maxLevel: number;
  chance: number;
  methods: string[];
}

export const LocationsSection: React.FC<LocationsSectionProps> = ({ pokemonId }) => {
  const { tr } = useLanguage();
  const [encounters, setEncounters] = useState<EncounterResponseItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState('');

  useEffect(() => {
    let active = true;
    setEncounters(null);
    setFailed(false);
    ServiceContainer.getInstance().getPokemonService().getEncounters(pokemonId)
      .then(data => active && setEncounters(data))
      .catch(() => active && setFailed(true));
    return () => { active = false; };
  }, [pokemonId]);

  // version -> list of areas where the Pokémon appears in that game
  const byVersion = useMemo(() => {
    const map = new Map<string, AreaEncounter[]>();
    encounters?.forEach(item => {
      item.version_details.forEach(vd => {
        const levels = vd.encounter_details.flatMap(e => [e.min_level, e.max_level]);
        const list = map.get(vd.version.name) ?? [];
        list.push({
          area: item.location_area.name,
          minLevel: Math.min(...levels),
          maxLevel: Math.max(...levels),
          chance: vd.max_chance,
          methods: [...new Set(vd.encounter_details.map(e => e.method.name))],
        });
        map.set(vd.version.name, list);
      });
    });
    return map;
  }, [encounters]);

  const versions = [...byVersion.keys()];

  useEffect(() => {
    if (versions.length > 0 && !versions.includes(version)) setVersion(versions[versions.length - 1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byVersion]);

  const methodLabel = (name: string) => ({
    walk: tr('Grama', 'Grass'),
    surf: tr('Surfando', 'Surfing'),
    'old-rod': tr('Vara velha', 'Old Rod'),
    'good-rod': tr('Vara boa', 'Good Rod'),
    'super-rod': tr('Super vara', 'Super Rod'),
    'rock-smash': tr('Quebrando rochas', 'Rock Smash'),
    headbutt: tr('Cabeçada em árvores', 'Headbutt'),
    gift: tr('Presente', 'Gift'),
    'only-one': tr('Encontro único', 'Only one'),
  }[name] ?? prettifyName(name));

  const areas = (byVersion.get(version) ?? []).sort((a, b) => a.area.localeCompare(b.area));

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <MapPin className="text-green-600" size={22} />
        {tr('Onde Encontrar', 'Where to Find')}
      </h2>

      {!encounters && !failed && (
        <div className="flex justify-center py-6">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500" />
        </div>
      )}
      {failed && <p className="text-gray-500 italic">{tr('Localizações indisponíveis.', 'Locations unavailable.')}</p>}
      {encounters && versions.length === 0 && (
        <p className="text-gray-500 italic">
          {tr(
            'Não aparece na natureza: é obtido por evolução, presente, troca ou evento.',
            'Not found in the wild: obtained through evolution, gifts, trades or events.'
          )}
        </p>
      )}

      {versions.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2 mb-4">
            {versions.map(name => (
              <button
                key={name}
                onClick={() => setVersion(name)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  version === name ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {prettifyName(name)}
              </button>
            ))}
          </div>
          <ul className="space-y-2 max-h-72 overflow-y-auto">
            {areas.map(area => (
              <li key={area.area} className="flex flex-wrap items-center justify-between gap-2 p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-800">{prettifyName(area.area)}</p>
                  <p className="text-xs text-gray-500">{area.methods.map(methodLabel).join(' · ')}</p>
                </div>
                <div className="text-right text-xs text-gray-600">
                  <p>
                    {tr('Nível', 'Level')} {area.minLevel === area.maxLevel ? area.minLevel : `${area.minLevel}–${area.maxLevel}`}
                  </p>
                  <p>{area.chance}% {tr('de chance', 'chance')}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};
