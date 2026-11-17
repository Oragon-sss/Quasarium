import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Root } from '@app/Root';
import '@styles/global.css';
import { useEngineStore } from '@core/engine/engineStore';

useEngineStore.getState().setContinuousPrototype(true);

const container = document.getElementById('root');

if (!container) {
  throw new Error('Root container #root is missing from index.html');
}

createRoot(container).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
