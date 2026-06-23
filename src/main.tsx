import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@shopify/polaris/build/esm/styles.css';
import { AppProvider } from '@shopify/polaris';
import enTranslations from '@shopify/polaris/locales/en.json';
import './index.css';
import App from './App';
import { AppStoreProvider } from './store/store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider i18n={enTranslations}>
      <AppStoreProvider>
        <App />
      </AppStoreProvider>
    </AppProvider>
  </StrictMode>,
);
