import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/componentes.css';
import './styles/paginas.css';
import './styles/paneles.css';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { PreferenciasProvider } from './context/PreferenciasContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';

// HashRouter (/#/ruta) para que funcione en GitHub Pages sin configurar el servidor.
// Orden: la sesión primero (las preferencias se guardan en la cuenta del usuario).
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <PreferenciasProvider>
          <ToastProvider>
            <CartProvider>
              <App />
            </CartProvider>
          </ToastProvider>
        </PreferenciasProvider>
      </AuthProvider>
    </HashRouter>
  </React.StrictMode>
);
