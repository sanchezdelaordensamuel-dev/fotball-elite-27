// Punto de entrada del cliente de FOOTBALL ELITE 27.
import { createRoot } from 'react-dom/client';
import { App } from './ui/UIManager';
import './styles.css';

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
