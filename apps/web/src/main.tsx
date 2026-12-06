import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/dm-sans';
import 'katex/dist/katex.min.css';
import './styles.css';
import { setupTelegram } from './telegram';
import { ErrorBoundary, installErrorReporting } from './errors';
import { App } from './App';

installErrorReporting();
setupTelegram();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
