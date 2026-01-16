/**
 * Cron Debugger UI Module
 * DOM interaction only - NO cron logic
 * Consumes core modules for all cron operations
 */

import { CronValidator } from '../core/validate.js';
import { generateTimeline, getCountdown, formatCountdown } from '../core/timeline.js';
import { explainCron } from '../core/explain.js';
import { detectDST } from '../utils/timezone.js';

let countdownInterval = null;

/**
 * Initialize debugger UI
 */
export function initDebugger() {
    const input = document.getElementById('cron-input');
    if (!input) return;

    // Event listener for cron input
    input.addEventListener('input', handleCronInput);

    // Initial render with default value
    handleCronInput();
}

/**
 * Handle cron input changes
 */
function handleCronInput() {
    const input = document.getElementById('cron-input');
    const value = input.value.trim();

    if (!value) {
        hideAllPanels();
        return;
    }

    // ENFORCED: Custom validation runs FIRST
    const validationResult = CronValidator.validate(value);

    if (!validationResult.valid) {
        showErrors(validationResult.errors);
        hideResultArea();
        hideWarnings();
        return;
    }

    // Validation passed - show results
    hideErrors();
    showResultArea();

    // Show warnings if any
    if (validationResult.warnings.length > 0) {
        showWarnings(validationResult.warnings);
    } else {
        hideWarnings();
    }

    // Render results
    renderExplanation(value);
    renderFieldBreakdown(value);
    renderExecutionTimeline(value);
    renderDSTContext();
}

/**
 * Render human-readable explanation
 */
function renderExplanation(expression) {
    const explanationText = document.getElementById('explanation-text');
    if (!explanationText) return;

    const explanation = explainCron(expression);
    explanationText.textContent = explanation;
    explanationText.style.color = 'inherit';
    explanationText.classList.add('gradient-text');
}

/**
 * Render field breakdown
 */
function renderFieldBreakdown(expression) {
    const container = document.getElementById('field-breakdown');
    if (!container) return;

    container.innerHTML = '';
    const parts = expression.trim().split(/\s+/);
    const fieldDefs = CronValidator.FIELDS;

    parts.forEach((part, index) => {
        if (index >= fieldDefs.length) return;

        const def = fieldDefs[index];
        const { behavior, detail } = analyzeFieldBehavior(part, def);

        const fieldElement = createFieldElement(def.label, part, behavior, detail);
        container.appendChild(fieldElement);
    });
}

/**
 * Analyze field behavior for display
 */
function analyzeFieldBehavior(part, field) {
    let behavior = 'Value Constraint';
    let detail = 'Limits execution to specific values.';

    if (part === '*') {
        behavior = 'Match Any';
        detail = `Trigger on every ${field.label}.`;
    } else if (part.includes('/')) {
        const [, step] = part.split('/');
        behavior = 'Stepped Sequence';
        detail = `Every ${step} units.`;
    } else if (part.includes('-')) {
        behavior = 'Inclusive Range';
        detail = 'Matches all values within range.';
    } else if (part.includes(',')) {
        behavior = 'Value List';
        detail = 'Matches any of the specified values.';
    }

    return { behavior, detail };
}

/**
 * Create field display element
 */
function createFieldElement(label, value, behavior, detail) {
    const el = document.createElement('div');
    el.style.cssText = 'background: rgba(255,255,255,0.03); padding: 0.75rem; border-radius: 4px; border: 1px solid rgba(255,255,255,0.08);';
    el.innerHTML = `
        <div style="font-size: 0.7rem; color: var(--text-secondary); text-transform: uppercase;">${label}</div>
        <div style="font-family: var(--font-mono); font-size: 1.1rem; color: white;">${value}</div>
        <div style="font-size: 0.85rem; color: var(--accent); margin-top:0.2rem;">${behavior}</div>
        <div style="font-size: 0.75rem; color: rgba(255,255,255,0.6);">${detail}</div>
    `;
    return el;
}

/**
 * Render execution timeline
 */
function renderExecutionTimeline(expression) {
    const container = document.getElementById('execution-timeline');
    if (!container) return;

    try {
        const timeline = generateTimeline(expression, 5);

        let html = `
            <div style="display: grid; grid-template-columns: 0.5fr 2fr 2fr; padding: 0.5rem; background: rgba(0,0,0,0.5); font-weight: bold; font-size: 0.8rem; color: var(--text-secondary);">
                <div>#</div><div>LOCAL</div><div>UTC</div>
            </div>`;

        timeline.forEach(run => {
            html += `<div style="display: grid; grid-template-columns: 0.5fr 2fr 2fr; padding: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.05); font-size: 0.9rem;">
                <div style="color: var(--text-secondary);">${run.runNumber}</div>
                <div style="color: white;">${run.local}</div>
                <div style="color: var(--accent);">${run.utc}</div>
            </div>`;
        });

        container.innerHTML = html;

        // Start countdown timer
        if (timeline.length > 0) {
            startCountdownTimer(timeline[0].date);
        }
    } catch (error) {
        container.innerHTML = `<div style="padding: 1rem; color: #ef4444;">Timeline Error: ${error.message}</div>`;
    }
}

/**
 * Start countdown timer to next execution
 */
function startCountdownTimer(nextRunDate) {
    const countdownDisplay = document.getElementById('countdown-display');
    if (!countdownDisplay) return;

    // Clear existing interval
    if (countdownInterval) {
        clearInterval(countdownInterval);
    }

    // Update countdown every second
    countdownInterval = setInterval(() => {
        const countdown = getCountdown(nextRunDate);
        countdownDisplay.textContent = formatCountdown(countdown);
    }, 1000);
}

/**
 * Render DST context and timezone information
 */
function renderDSTContext() {
    const container = document.getElementById('dst-message');
    if (!container) return;

    const dstInfo = detectDST();

    let html = `
        <div style="display: grid; grid-template-columns: 1fr; gap: 0.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <div style="color: var(--text-secondary); font-size: 0.75rem; text-transform: uppercase;">Evaluation Context</div>
                    <div style="color: white; font-weight: bold; font-family: var(--font-mono);">${dstInfo.timezone}</div>
                </div>
                <div style="text-align: right; font-size: 0.75rem; color: rgba(255,255,255,0.5);">Simulated in Browser Time</div>
            </div>`;

    if (!dstInfo.observesDST) {
        html += `<div style="margin-top: 0.5rem; padding: 0.5rem; background: rgba(34, 197, 94, 0.1); border: 1px solid rgba(34, 197, 94, 0.2); border-radius: 4px;">
            <strong style="color: #4ade80;">✅ UTC Fixed Offset</strong>
            <div style="font-size: 0.85rem; color: rgba(255,255,255,0.8);">Deterministic.</div>
        </div>`;
    } else {
        html += `<div style="margin-top: 0.5rem; padding: 0.5rem; background: rgba(251, 191, 36, 0.1); border: 1px solid rgba(251, 191, 36, 0.2); border-radius: 4px;">
            <strong style="color: #fbbf24;">⚠️ DST Observed</strong>
            <div style="font-size: 0.85rem; color: rgba(255,255,255,0.8);">Executions shift relative to UTC.</div>
        </div>`;
    }

    html += '</div>';
    container.innerHTML = html;
}

/**
 * Show error panel
 */
function showErrors(errors) {
    const errorPanel = document.getElementById('error-panel');
    const errorMessage = document.getElementById('error-message');

    if (errorPanel && errorMessage) {
        errorPanel.style.display = 'block';
        errorMessage.innerHTML = errors.map(e => `• ${e}`).join('<br>');
    }
}

/**
 * Hide error panel
 */
function hideErrors() {
    const errorPanel = document.getElementById('error-panel');
    if (errorPanel) {
        errorPanel.style.display = 'none';
    }
}

/**
 * Show warnings
 */
function showWarnings(warnings) {
    const warningContainer = document.getElementById('warning-container');
    if (warningContainer) {
        warningContainer.style.display = 'block';
        warningContainer.innerHTML = warnings.map(w => `⚠️ ${w}`).join('<br>');
    }
}

/**
 * Hide warnings
 */
function hideWarnings() {
    const warningContainer = document.getElementById('warning-container');
    if (warningContainer) {
        warningContainer.style.display = 'none';
    }
}

/**
 * Show result area
 */
function showResultArea() {
    const resultArea = document.getElementById('result-area');
    if (resultArea) {
        resultArea.style.display = 'block';
    }
}

/**
 * Hide result area
 */
function hideResultArea() {
    const resultArea = document.getElementById('result-area');
    if (resultArea) {
        resultArea.style.display = 'none';
    }
}

/**
 * Hide all panels
 */
function hideAllPanels() {
    hideErrors();
    hideWarnings();
    hideResultArea();
}
