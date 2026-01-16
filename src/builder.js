/**
 * Entry Point for Cronify Builder
 * Initializes the human-to-cron builder page
 */

import './styles/main.css';
import { initBuilder } from './ui/builder.js';

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    initBuilder();
});
