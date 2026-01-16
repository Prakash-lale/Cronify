/**
 * Main Entry Point for Cronify Debugger
 * Initializes the debugger page
 */

import './styles/main.css';
import { initDebugger } from './ui/debugger.js';

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    initDebugger();
});
