import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

/** Tells the user when there is no connection and that saved data is being shown. */
export const OfflineBanner: React.FC = () => {
  const { tr } = useLanguage();
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (online) return null;

  return (
    <div role="status" className="bg-amber-500 text-white text-sm text-center px-4 py-2 flex items-center justify-center gap-2">
      <WifiOff size={16} />
      {tr('Você está offline. Mostrando os Pokémon e páginas que já foram carregados.',
        "You're offline. Showing the Pokémon and pages that were already loaded.")}
    </div>
  );
};
