import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import { Home } from './Home.tsx';
import { Ops } from './ops/Ops.tsx';
import { Play } from './play/Play.tsx';
import { Stage } from './stage/Stage.tsx';
import { teamLinkTarget } from './ui/useStaffAccess.ts';

// Three surfaces, one page: no router library for three fixed paths. /equipe is the
// team link, which sends each device to its own surface.
function Surface() {
  const path = location.pathname.replace(/\/+$/, '');
  if (path === '/stage') return <Stage />;
  if (path === '/play') return <Play />;
  if (path === '/ops') return <Ops />;
  if (path === '/equipe') {
    location.replace(teamLinkTarget());
    return null;
  }
  return <Home />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Surface />
  </StrictMode>,
);
