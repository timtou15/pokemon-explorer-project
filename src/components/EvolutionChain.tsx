import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, GitBranch } from 'lucide-react';
import { ServiceContainer } from '../services/PokemonService';
import { EvolutionDetail, EvolutionNode, officialArtworkUrl } from '../types/pokemon';
import { useLanguage } from '../context/LanguageContext';
import { capitalizeFirstLetter, extractPokemonId, formatPokemonId, prettifyName } from '../utils/helpers';

interface EvolutionChainProps {
  chainUrl: string;
  currentSpeciesName: string;
}

/** Splits the evolution tree into stages: [[base], [stage 1...], [stage 2...]]. */
const toStages = (root: EvolutionNode): EvolutionNode[][] => {
  const stages: EvolutionNode[][] = [];
  let level: EvolutionNode[] = [root];
  while (level.length > 0) {
    stages.push(level);
    level = level.flatMap(node => node.evolves_to);
  }
  return stages;
};

export const EvolutionChain: React.FC<EvolutionChainProps> = ({ chainUrl, currentSpeciesName }) => {
  const navigate = useNavigate();
  const { tr } = useLanguage();
  const [stages, setStages] = useState<EvolutionNode[][] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setStages(null);
    setFailed(false);
    if (!chainUrl) {
      setFailed(true);
      return;
    }
    ServiceContainer.getInstance().getPokemonService().getEvolutionChain(chainUrl)
      .then(data => active && setStages(toStages(data.chain)))
      .catch(() => active && setFailed(true));
    return () => { active = false; };
  }, [chainUrl]);

  const describe = (details: EvolutionDetail[]): string => {
    const d = details[0];
    if (!d) return '';
    const parts: string[] = [];
    switch (d.trigger?.name) {
      case 'level-up':
        parts.push(d.min_level ? tr(`Nível ${d.min_level}`, `Level ${d.min_level}`) : tr('Subir de nível', 'Level up'));
        break;
      case 'trade':
        parts.push(tr('Troca', 'Trade'));
        break;
      case 'use-item':
        if (d.item) parts.push(prettifyName(d.item.name));
        break;
      case 'shed':
        parts.push(tr('Nível 20 com espaço livre', 'Level 20 with a free slot'));
        break;
      default:
        if (d.trigger) parts.push(prettifyName(d.trigger.name));
    }
    if (d.held_item) parts.push(tr(`segurando ${prettifyName(d.held_item.name)}`, `holding ${prettifyName(d.held_item.name)}`));
    if (d.min_happiness) parts.push(tr('amizade alta', 'high friendship'));
    if (d.min_affection) parts.push(tr('afeição alta', 'high affection'));
    if (d.time_of_day === 'day') parts.push(tr('de dia', 'during the day'));
    if (d.time_of_day === 'night') parts.push(tr('à noite', 'at night'));
    if (d.known_move) parts.push(tr(`conhecendo ${prettifyName(d.known_move.name)}`, `knowing ${prettifyName(d.known_move.name)}`));
    if (d.known_move_type) parts.push(tr(`com golpe tipo ${prettifyName(d.known_move_type.name)}`, `with a ${prettifyName(d.known_move_type.name)} move`));
    if (d.location) parts.push(tr(`em ${prettifyName(d.location.name)}`, `at ${prettifyName(d.location.name)}`));
    if (d.needs_overworld_rain) parts.push(tr('com chuva', 'while raining'));
    if (d.trade_species) parts.push(tr(`por ${prettifyName(d.trade_species.name)}`, `for ${prettifyName(d.trade_species.name)}`));
    return parts.join(' · ');
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <GitBranch className="text-indigo-500" size={22} />
        {tr('Cadeia Evolutiva', 'Evolution Chain')}
      </h2>

      {!stages && !failed && (
        <div className="flex justify-center py-6">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
        </div>
      )}
      {failed && (
        <p className="text-gray-500 italic">{tr('Cadeia evolutiva indisponível.', 'Evolution chain unavailable.')}</p>
      )}
      {stages && stages.length === 1 && (
        <p className="text-gray-500 italic mb-3">{tr('Este Pokémon não evolui.', 'This Pokémon does not evolve.')}</p>
      )}

      {stages && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {stages.map((stage, stageIndex) => (
            <React.Fragment key={stageIndex}>
              {stageIndex > 0 && <ChevronRight className="text-gray-300 hidden sm:block" size={28} />}
              <div className={`flex ${stage.length > 3 ? 'flex-wrap max-w-md' : 'flex-col'} items-center justify-center gap-2`}>
                {stage.map(node => {
                  const id = extractPokemonId(node.species.url);
                  const current = node.species.name === currentSpeciesName;
                  return (
                    <button
                      key={node.species.name}
                      onClick={() => navigate(`/pokemon/${id}`)}
                      className={`flex flex-col items-center p-3 rounded-xl border-2 transition-all hover:shadow-md hover:-translate-y-0.5 w-32 ${
                        current ? 'border-indigo-400 bg-indigo-50' : 'border-gray-100 bg-gray-50 hover:border-indigo-200'
                      }`}
                    >
                      <img
                        src={officialArtworkUrl(id)}
                        alt={node.species.name}
                        className="w-20 h-20 object-contain"
                        loading="lazy"
                      />
                      <span className="text-xs text-gray-500">{formatPokemonId(id)}</span>
                      <span className="font-semibold text-sm text-gray-800">{capitalizeFirstLetter(node.species.name)}</span>
                      {stageIndex > 0 && (
                        <span className="mt-1 text-[11px] leading-tight text-indigo-700 bg-indigo-100 rounded-md px-1.5 py-0.5 text-center">
                          {describe(node.evolution_details) || tr('Condição especial', 'Special condition')}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};
