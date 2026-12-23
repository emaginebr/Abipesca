import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme/conecta.css';
// Side effect: captures `beforeinstallprompt` before the first render (it can fire very early)
import './hooks/useInstallPrompt';
import { App } from './App';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
