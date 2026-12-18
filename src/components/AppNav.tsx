import React from 'react';
import { NavLink } from 'react-router-dom';
import { Bookmark, Compass, Swords, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTeams } from '../context/TeamsContext';
import { useComparison } from '../context/ComparisonContext';

export const AppNav: React.FC = () => {
  const { tr } = useLanguage();
  const { teams } = useTeams();
  const { savedComparisons } = useComparison();

  const links = [
    { to: '/', end: true, icon: <Compass size={16} />, label: tr('Explorar', 'Explore') },
    { to: '/teams', icon: <Users size={16} />, label: tr('Times', 'Teams'), count: teams.length },
    { to: '/battle', icon: <Swords size={16} />, label: tr('Batalha', 'Battle') },
    { to: '/comparisons', icon: <Bookmark size={16} />, label: tr('Comparações', 'Comparisons'), count: savedComparisons.length },
  ];

  return (
    <nav className="sticky top-0 z-40 bg-white border-b border-gray-100" aria-label={tr('Navegação principal', 'Main navigation')}>
      <div className="container mx-auto px-4 py-2 flex items-center gap-1 overflow-x-auto pr-28">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            aria-label={link.label}
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                isActive ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            {({ isActive }) => (
              <>
                {link.icon}
                {/* On phones only the current page shows its name, so the menu fits beside the language button */}
                <span className={isActive ? '' : 'hidden sm:inline'}>{link.label}</span>
                {link.count ? <span className="text-xs opacity-75">({link.count})</span> : null}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
