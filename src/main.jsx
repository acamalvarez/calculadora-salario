import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { initHelpPopovers } from './lib/helpPopovers.js';
import App from './App.jsx';

initHelpPopovers();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
