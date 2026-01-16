/**
 * App Entry Point - Single Page Architecture
 * Handles hash-based routing between debugger and builder views
 * NO FUNCTIONAL CHANGES - Only eliminates page reload flash
 */

import { initDebugger } from './ui/debugger.js';
import { initBuilder } from './ui/builder.js';
import './styles/main.css';

// View containers
const viewDebugger = document.getElementById('view-debugger');
const viewBuilder = document.getElementById('view-builder');

// Navigation links
const navDebugger = document.getElementById('nav-debugger');
const navBuilder = document.getElementById('nav-builder');

// Current view state
let currentView = null;
let debuggerInitialized = false;
let builderInitialized = false;

/**
 * Show a specific view and hide others
 * @param {string} viewName - 'debugger' or 'builder'
 */
function showView(viewName) {
    if (currentView === viewName) {
        return; // Already on this view
    }

    // Hide all views
    viewDebugger.hidden = true;
    viewBuilder.hidden = true;

    // Remove active class from nav links
    navDebugger.classList.remove('active');
    navBuilder.classList.remove('active');

    // Show requested view
    if (viewName === 'debugger') {
        viewDebugger.hidden = false;
        navDebugger.classList.add('active');

        // Initialize debugger on first view
        if (!debuggerInitialized) {
            initDebugger();
            debuggerInitialized = true;
        }
    } else if (viewName === 'builder') {
        viewBuilder.hidden = false;
        navBuilder.classList.add('active');

        // Initialize builder on first view
        if (!builderInitialized) {
            initBuilder();
            builderInitialized = true;
        }
    }

    currentView = viewName;

    // Update document title
    document.title = viewName === 'debugger'
        ? 'Cronify - Cron Debugger'
        : 'Cronify - Visual Builder';
}

/**
 * Handle hash change events
 */
function handleHashChange() {
    const hash = window.location.hash;

    if (hash === '#/builder' || hash === '#/human-to-cron') {
        showView('builder');
    } else {
        // Default to debugger (including #/debugger or no hash)
        showView('debugger');
    }
}

/**
 * Initialize app
 */
function initApp() {
    // Listen for hash changes
    window.addEventListener('hashchange', handleHashChange);

    // Handle initial route
    handleHashChange();
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
