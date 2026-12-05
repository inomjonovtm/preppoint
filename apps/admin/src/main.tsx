import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/dm-sans';
import 'katex/dist/katex.min.css';
import './styles.css';
import { AuthProvider } from './auth';
import { ConfirmHost } from './controls';
import { ToastHost } from './ui';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename="/admin">
      <AuthProvider>
        <App />
        <ToastHost />
        <ConfirmHost />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
