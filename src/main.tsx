import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import { Home } from './Home.tsx';
import { Play } from './play/Play.tsx';
import { Stage } from './stage/Stage.tsx';

// Two surfaces, one page: no router library for two fixed paths.
function Surface() {
  const path = location.pathname.replace(/\/+$/, '');
  if (path === '/stage') return <Stage />;
  if (path === '/play') return <Play />;
  return <Home />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Surface />
  </StrictMode>,
);
