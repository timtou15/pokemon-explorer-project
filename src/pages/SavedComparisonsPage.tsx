import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Bookmark, Trash2 } from 'lucide-react';
import { SavedComparison, useComparison } from '../context/ComparisonContext';
import { useLanguage } from '../context/LanguageContext';
import { officialArtworkUrl } from '../types/pokemon';
import { formatPokemonId } from '../utils/helpers';

export const SavedComparisonsPage: React.FC = () => {
  const { savedComparisons, deleteSavedComparison, loadSavedComparison } = useComparison();
  const { language, tr } = useLanguage();
  const navigate = useNavigate();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const open = async (saved: SavedComparison) => {
    setLoadingId(saved.id);
    try {
      await loadSavedComparison(saved);
      navigate('/');
    } finally {
      setLoadingId(null);
    }
  };

  const formatDate = (timestamp: number) =>
    new Date(timestamp).toLocaleString(language === 'pt' ? 'pt-BR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
            <Bookmark className="text-blue-500" size={34} /> {tr('Comparações Salvas', 'Saved Comparisons')}
          </h1>
          <p className="text-gray-600">
            {tr('Abra uma comparação salva para ver o radar e os stats lado a lado. Para salvar, use "Analisar" no painel de comparação.',
              'Open a saved comparison to see the radar chart and stats side by side. To save one, use "Analyze" in the comparison panel.')}
          </p>
        </div>

        {savedComparisons.length === 0 ? (
          <div className="text-center bg-white rounded-2xl shadow p-10 text-gray-500">
            {tr('Nenhuma comparação salva ainda. Adicione Pokémon à comparação pelo ícone de gráfico nos cards.',
              'No saved comparisons yet. Add Pokémon to the comparison with the chart icon on the cards.')}
          </div>
        ) : (
          <ul className="space-y-4">
            {savedComparisons.map(saved => (
              <li key={saved.id} className="bg-white rounded-2xl shadow-lg p-5 flex flex-wrap items-center gap-4">
                <div className="flex -space-x-3">
                  {saved.pokemonIds.map(id => (
                    <img
                      key={id}
                      src={officialArtworkUrl(id)}
                      alt={formatPokemonId(id)}
                      className="w-14 h-14 rounded-full bg-gray-50 border-2 border-white object-contain"
                      loading="lazy"
                    />
                  ))}
                </div>
                <div className="flex-1 min-w-40">
                  <p className="font-bold text-gray-800 capitalize">{saved.name}</p>
                  <p className="text-xs text-gray-500">{formatDate(saved.savedAt)} · {saved.pokemonIds.length} Pokémon</p>
                </div>
                <button
                  onClick={() => open(saved)}
                  disabled={loadingId === saved.id}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
                >
                  <BarChart3 size={16} /> {loadingId === saved.id ? tr('Abrindo...', 'Opening...') : tr('Abrir', 'Open')}
                </button>
                <button
                  onClick={() => deleteSavedComparison(saved.id)}
                  className="p-2 text-red-400 hover:text-red-600"
                  title={tr('Excluir', 'Delete')}
                >
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
