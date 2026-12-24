import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/base.css';
import './styles/home.css';
import './styles/viewer.css';
import './styles/map.css';
import './styles/sky.css';
import './styles/camera.css';
import './styles/motion.css';
import { startMotion } from './lib/motion.js';
import { startBackdrop } from './lib/backdrop.js';
import { startGlass } from './lib/glass.js';

startBackdrop();
startGlass();
startMotion();
createRoot(document.getElementById('root')).render(<App />);
