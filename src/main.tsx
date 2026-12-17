import { StrictMode, lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './base.css';

const Experience = lazy(() => import('./site/Experience'));
const Presenter = lazy(() => import('./site/Presenter'));

function App() {
  const [route, setRoute] = useState(location.hash);
  useEffect(() => {
    const on = () => setRoute(location.hash);
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const page = route.startsWith('#/presenter') ? <Presenter /> : <Experience />;
  return <Suspense fallback={<div style={{ minHeight: '100svh', background: '#0A0A0C' }} />}>{page}</Suspense>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
