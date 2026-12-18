import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { FavoritesProvider } from './context/FavoritesContext';
import { LanguageProvider } from './context/LanguageContext';
import { NavigationProvider } from './context/NavigationContext';
import { ComparisonProvider } from './context/ComparisonContext';
import { TeamsProvider } from './context/TeamsContext';
import { PokemonList } from './pages/PokemonList';
import { PokemonDetail } from './pages/PokemonDetail';
import { TeamsPage } from './pages/TeamsPage';
import { BattlePage } from './pages/BattlePage';
import { SavedComparisonsPage } from './pages/SavedComparisonsPage';
import { LanguageToggle } from './components/LanguageToggle';
import { ComparisonPanel } from './components/ComparisonPanel';
import { AppNav } from './components/AppNav';
import { OfflineBanner } from './components/OfflineBanner';

// GitHub Pages serves the app under /pokemon-explorer-project/, so the router needs that base
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <LanguageProvider>
      <FavoritesProvider>
        <ComparisonProvider>
          <TeamsProvider>
            <NavigationProvider>
              <Router basename={basename}>
                <div className="relative">
                  <OfflineBanner />
                  <AppNav />
                  <Routes>
                    <Route path="/" element={<PokemonList />} />
                    <Route path="/pokemon/:id" element={<PokemonDetail />} />
                    <Route path="/teams" element={<TeamsPage />} />
                    <Route path="/battle" element={<BattlePage />} />
                    <Route path="/comparisons" element={<SavedComparisonsPage />} />
                  </Routes>
                  <LanguageToggle />
                  <ComparisonPanel />
                </div>
              </Router>
            </NavigationProvider>
          </TeamsProvider>
        </ComparisonProvider>
      </FavoritesProvider>
    </LanguageProvider>
  );
}

export default App;
