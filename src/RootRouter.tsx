import { useCallback, useEffect, useState } from 'react';
import App from './App';
import { ModelsTestPage } from './pages/ModelsTestPage';

function isModelsPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  return clean === '/modelos' || clean.endsWith('/modelos');
}

export function RootRouter() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    const sync = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
  }, []);

  if (isModelsPath(pathname)) {
    return <ModelsTestPage onNavigateHome={() => navigate('/')} />;
  }

  return <App onNavigateToModels={() => navigate('/modelos')} />;
}
