/**
 * Cron Builder UI Module (REFACTORED)
 * Uses unified state management and validation state machine
 * 
 * ENFORCED:
 * - No dangerous defaults
 * - Validation state machine (Idle → Incomplete → Valid → Error)
 * - Mode switching with loss detection
 * - Yearly mode requires explicit month selector
 */

import { createInitialState, changeMode, setTimes, setWeekdays, setDates, setMonth, setDate, setRawField } from '../core/scheduleState.js';
import { getValidationState, shouldShowCron, getCronPlaceholder } from '../core/validationStateMachine.js';
import { explainCron } from '../core/explain.js';
import { getConstraints, checkDangerPattern } from '../core/modeConstraints.js';
import { format12Hour } from '../utils/format.js';

// Application state
let state = createInitialState('daily'); // Start with daily mode
let interactionHistory = new Set(['mode']); // User selected daily by default
let use24h = false;

/**
 * Initialize builder UI
 */
export function initBuilder() {
    initTimeGrid();
    initDomGrid();
    initYearlyMonthSelector();
    attachEventListeners();

    // Initial render with daily mode default
    updateUI();
    updateCronOutput();
}

/**
 * Initialize time selection grid
 */
function initTimeGrid() {
    const container = document.getElementById('time-grid-container');
    if (!container) return;

    container.innerHTML = '';

    // Generate 30-minute intervals
    for (let h = 0; h < 24; h++) {
        for (let m = 0; m < 60; m += 30) {
            const timeValue = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
            const btn = createTimeButton(timeValue);
            container.appendChild(btn);
        }
    }
}

/**
 * Create time button element
 */
function createTimeButton(timeValue) {
    const btn = document.createElement('div');
    btn.className = 'time-btn';
    btn.dataset.value = timeValue;
    btn.textContent = use24h ? timeValue : format12Hour(timeValue);

    if (state.selectedTimes.includes(timeValue)) {
        btn.classList.add('selected');
    }

    btn.addEventListener('click', () => toggleTime(timeValue));
    return btn;
}

/**
 * Initialize day-of-month grid (for monthly and yearly)
 */
function initDomGrid() {
    const container = document.getElementById('dom-grid');
    if (!container) return;

    container.innerHTML = '';

    for (let i = 1; i <= 31; i++) {
        const btn = document.createElement('div');
        btn.className = 'time-btn';
        btn.dataset.date = i;
        btn.textContent = i;
        btn.addEventListener('click', () => {
            if (state.mode === 'monthly') {
                toggleMonthday(i);
            } else if (state.mode === 'yearly') {
                selectYearlyDate(i);
            }
        });
        container.appendChild(btn);
    }
}

/**
 * Initialize yearly date grid (1-31 based on selected month)
 */
function initYearlyDateGrid() {
    const container = document.getElementById('yearly-date-grid');
    if (!container) return;

    container.innerHTML = '';

    // Days in selected month (simple - doesn't account for leap years)
    const daysInMonth = state.selectedMonth ? getDaysInMonth(state.selectedMonth) : 31;

    for (let i = 1; i <= daysInMonth; i++) {
        const btn = document.createElement('div');
        btn.className = 'time-btn';
        btn.dataset.date = i;
        btn.textContent = i;

        if (state.selectedDate === i) {
            btn.classList.add('selected');
        }

        btn.addEventListener('click', () => selectYearlyDate(i));
        container.appendChild(btn);
    }
}

/**
 * Get days in month
 */
function getDaysInMonth(month) {
    const daysMap = {
        1: 31, 2: 29, 3: 31, 4: 30, 5: 31, 6: 30,
        7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31
    };
    return daysMap[month] || 31;
}

/**
 * Initialize month selector for yearly mode
 */
function initYearlyMonthSelector() {
    const monthSelect = document.getElementById('month-select');
    if (!monthSelect) return;

    monthSelect.addEventListener('change', (e) => {
        interactionHistory.add('month');
        state = setMonth(state, parseInt(e.target.value, 10));
        initYearlyDateGrid(); // Rebuild date grid for new month
        updateCronOutput();
    });
}

/**
 * Toggle time selection
 */
function toggleTime(timeValue) {
    interactionHistory.add('time');

    const currentTimes = [...state.selectedTimes];
    const index = currentTimes.indexOf(timeValue);

    if (index > -1) {
        currentTimes.splice(index, 1);
    } else {
        currentTimes.push(timeValue);
    }

    currentTimes.sort();
    state = setTimes(state, currentTimes);

    updateTimeButtons();
    updateCronOutput();
}

/**
 * Update time button states
 */
function updateTimeButtons() {
    const container = document.getElementById('time-grid-container');
    if (!container) return;

    Array.from(container.children).forEach(btn => {
        const value = btn.dataset.value;
        btn.classList.toggle('selected', state.selectedTimes.includes(value));
        btn.textContent = use24h ? value : format12Hour(value);
    });
}

/**
 * Toggle weekday selection (for weekly mode)
 */
function toggleWeekday(day, checkbox) {
    interactionHistory.add('weekdays');

    const currentWeekdays = [...state.selectedWeekdays];

    if (checkbox.checked) {
        if (!currentWeekdays.includes(day)) {
            currentWeekdays.push(day);
        }
    } else {
        const index = currentWeekdays.indexOf(day);
        if (index > -1) {
            currentWeekdays.splice(index, 1);
        }
    }

    currentWeekdays.sort((a, b) => a - b);
    state = setWeekdays(state, currentWeekdays);
    updateCronOutput();
}

/**
 * Set weekday preset
 */
function setWeekdayPreset(days) {
    interactionHistory.add('weekdays');
    state = setWeekdays(state, days);

    // Update checkboxes
    const checkboxes = document.querySelectorAll('input[name="weekday"]');
    checkboxes.forEach(cb => {
        cb.checked = days.includes(parseInt(cb.value, 10));
    });

    updateCronOutput();
}

/**
 * Toggle monthday selection (for monthly mode)
 */
function toggleMonthday(day) {
    interactionHistory.add('dates');

    const currentDates = [...state.selectedDates];
    const index = currentDates.indexOf(day);

    if (index > -1) {
        currentDates.splice(index, 1);
    } else {
        currentDates.push(day);
    }

    currentDates.sort((a, b) => a - b);
    state = setDates(state, currentDates);

    // Update button state
    const btn = document.querySelector(`#dom-grid .time-btn[data-date="${day}"]`);
    if (btn) {
        btn.classList.toggle('selected', currentDates.includes(day));
    }

    updateCronOutput();
}

/**
 * Select date for yearly mode (single selection)
 */
function selectYearlyDate(day) {
    interactionHistory.add('date');
    state = setDate(state, day);
    initYearlyDateGrid(); // Rebuild to update selection
    updateCronOutput();
}

/**
 * Handle frequency mode change
 */
function handleFrequencyChange(newMode) {
    const result = changeMode(state, newMode);

    // Show warning if destructive loss
    if (result.lossLevel === 'destructive' && result.lostData) {
        showModeSwitchWarning(result.lostData);
    }

    state = result.newState;
    interactionHistory.add('mode');

    updateUI();
    updateCronOutput();
}

/**
 * Show mode switch warning for destructive changes
 */
function showModeSwitchWarning(lostData) {
    const warningPanel = document.getElementById('mode-switch-warning');
    if (!warningPanel) return;

    const lostItems = Object.keys(lostData).map(key => {
        switch (key) {
            case 'weekdays': return 'selected weekdays';
            case 'dates': return 'selected dates';
            case 'times': return 'multiple times';
            default: return key;
        }
    }).join(', ');

    warningPanel.textContent = `⚠️ Switching modes will lose: ${lostItems}`;
    warningPanel.classList.remove('hidden');

    // Auto-hide after 5 seconds
    setTimeout(() => {
        warningPanel.classList.add('hidden');
    }, 5000);
}

/**
 * Handle raw field input (advanced mode)
 */
function handleRawFieldInput(field, value) {
    interactionHistory.add(field);
    state = setRawField(state, field, value.trim() || null);
    updateCronOutput();
}

/**
 * Update UI based on current mode
 */
function updateUI() {
    const stepTime = document.getElementById('step-time');
    const stepConstraints = document.getElementById('step-constraints');
    const stepAdvanced = document.getElementById('step-advanced');
    const constraintWeekly = document.getElementById('constraint-weekly');
    const constraintMonthly = document.getElementById('constraint-monthly');
    const constraintYearly = document.getElementById('constraint-yearly');

    // Get constraints for current mode
    const constraints = getConstraints(state.mode);

    if (state.mode === 'advanced') {
        // Advanced mode: show raw inputs
        if (stepTime) stepTime.classList.add('hidden');
        if (stepConstraints) stepConstraints.classList.add('hidden');
        if (stepAdvanced) stepAdvanced.classList.remove('hidden');

        // Populate raw fields from current state
        document.getElementById('raw-min').value = state.minute || '';
        document.getElementById('raw-hour').value = state.hour || '';
        document.getElementById('raw-dom').value = state.dayOfMonth || '';
        document.getElementById('raw-mon').value = state.month || '';
        document.getElementById('raw-dow').value = state.dayOfWeek || '';
    } else {
        // Guided mode
        if (stepTime) stepTime.classList.remove('hidden');
        if (stepAdvanced) stepAdvanced.classList.add('hidden');

        if (state.mode === 'daily') {
            // Daily: only time selection
            if (stepConstraints) stepConstraints.classList.add('hidden');
        } else if (state.mode === 'weekly') {
            // Weekly: weekday selection
            if (stepConstraints) stepConstraints.classList.remove('hidden');
            document.getElementById('constraint-title').textContent = 'Weekdays';
            document.getElementById('constraint-desc').textContent = 'Which days of the week?';
            if (constraintWeekly) constraintWeekly.classList.remove('hidden');
            if (constraintMonthly) constraintMonthly.classList.add('hidden');
            if (constraintYearly) constraintYearly.classList.add('hidden');
        } else if (state.mode === 'monthly') {
            // Monthly: date selection
            if (stepConstraints) stepConstraints.classList.remove('hidden');
            document.getElementById('constraint-title').textContent = 'Dates';
            document.getElementById('constraint-desc').textContent = 'Which days of the month?';
            if (constraintWeekly) constraintWeekly.classList.add('hidden');
            if (constraintMonthly) constraintMonthly.classList.remove('hidden');
            if (constraintYearly) constraintYearly.classList.add('hidden');
        } else if (state.mode === 'yearly') {
            // Yearly: month + date selection
            if (stepConstraints) stepConstraints.classList.remove('hidden');
            document.getElementById('constraint-title').textContent = 'Date';
            document.getElementById('constraint-desc').textContent = 'Which month and day?';
            if (constraintWeekly) constraintWeekly.classList.add('hidden');
            if (constraintMonthly) constraintMonthly.classList.add('hidden');
            if (constraintYearly) constraintYearly.classList.remove('hidden');

            // Set month dropdown value
            const monthSelect = document.getElementById('month-select');
            if (monthSelect && state.selectedMonth !== null) {
                monthSelect.value = state.selectedMonth;
            }

            // Rebuild date grid
            initYearlyDateGrid();
        }
    }
}

/**
 * Update cron output based on validation state
 * CRITICAL: Implements validation state machine
 */
function updateCronOutput() {
    const validation = getValidationState(state, interactionHistory);

    const resultCron = document.getElementById('result-cron');
    const resultText = document.getElementById('result-text');
    const errorPanel = document.getElementById('validation-error');
    const errorMsg = document.getElementById('error-msg');
    const warningPanel = document.getElementById('validation-warning');
    const warningMsg = document.getElementById('warning-msg');

    // Hide all panels first
    if (errorPanel) errorPanel.classList.add('hidden');
    if (warningPanel) warningPanel.classList.add('hidden');

    switch (validation.state) {
        case 'idle':
        case 'incomplete':
            // Show placeholder, neutral guidance
            if (resultCron) resultCron.textContent = getCronPlaceholder(validation);
            if (resultText) resultText.textContent = validation.message;
            if (resultCron) resultCron.classList.add('cron-placeholder');
            break;

        case 'valid':
            // Show cron and explanation
            if (resultCron) {
                resultCron.textContent = validation.cron;
                resultCron.classList.remove('cron-placeholder');
            }

            try {
                const explanation = explainCron(validation.cron);
                if (resultText) resultText.textContent = explanation;
            } catch (e) {
                if (resultText) resultText.textContent = 'Generated cron expression';
            }

            // Check for danger patterns in advanced mode
            if (state.mode === 'advanced') {
                const danger = checkDangerPattern(state.mode, validation.cron);
                if (danger && warningPanel && warningMsg) {
                    warningPanel.classList.remove('hidden');
                    warningMsg.textContent = danger.message;
                }
            }

            // Show warnings from cron validator
            if (validation.warnings.length > 0 && warningPanel && warningMsg) {
                warningPanel.classList.remove('hidden');
                warningMsg.innerHTML = validation.warnings.join('<br>');
            }
            break;

        case 'error':
            // Show placeholder and errors
            if (resultCron) {
                resultCron.textContent = getCronPlaceholder(validation);
                resultCron.classList.add('cron-placeholder');
            }
            if (resultText) resultText.textContent = '';
            if (errorPanel && errorMsg) {
                errorPanel.classList.remove('hidden');
                errorMsg.textContent = validation.errors.join('; ');
            }
            break;
    }
}

/**
 * Copy cron expression to clipboard
 */
function copyToClipboard() {
    const validation = getValidationState(state, interactionHistory);

    if (!shouldShowCron(validation)) {
        // Can't copy if not valid
        return;
    }

    const text = validation.cron;
    const feedback = document.getElementById('copy-feedback');

    navigator.clipboard.writeText(text).then(() => {
        if (feedback) {
            const original = feedback.textContent;
            feedback.textContent = 'Copied!';
            feedback.style.color = '#4ade80';

            setTimeout(() => {
                feedback.textContent = original;
                feedback.style.color = '';
            }, 2000);
        }
    });
}

/**
 * Attach all event listeners
 */
function attachEventListeners() {
    // Frequency selection
    const freqRadios = document.querySelectorAll('input[name="frequency"]');
    freqRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            handleFrequencyChange(e.target.value);
        });
    });

    // 24h format toggle
    const use24hToggle = document.getElementById('use-24h-format');
    if (use24hToggle) {
        use24hToggle.addEventListener('change', (e) => {
            use24h = e.target.checked;
            updateTimeButtons();
        });
    }

    // Weekday checkboxes
    const weekdayCheckboxes = document.querySelectorAll('input[name="weekday"]');
    weekdayCheckboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            toggleWeekday(parseInt(cb.value, 10), cb);
        });
    });

    // Weekday preset buttons
    const btnWeekdays = document.getElementById('btn-weekdays');
    const btnWeekends = document.getElementById('btn-weekends');
    const btnAllDays = document.getElementById('btn-alldays');

    if (btnWeekdays) btnWeekdays.addEventListener('click', () => setWeekdayPreset([1, 2, 3, 4, 5]));
    if (btnWeekends) btnWeekends.addEventListener('click', () => setWeekdayPreset([6, 7]));
    if (btnAllDays) btnAllDays.addEventListener('click', () => setWeekdayPreset([1, 2, 3, 4, 5, 6, 7]));

    // Advanced mode raw inputs
    const rawInputs = {
        minute: document.getElementById('raw-min'),
        hour: document.getElementById('raw-hour'),
        dayOfMonth: document.getElementById('raw-dom'),
        month: document.getElementById('raw-mon'),
        dayOfWeek: document.getElementById('raw-dow')
    };

    Object.entries(rawInputs).forEach(([field, input]) => {
        if (input) {
            input.addEventListener('input', () => {
                handleRawFieldInput(field, input.value);
            });
        }
    });

    // Copy button
    const copyBtn = document.getElementById('copy-btn');
    if (copyBtn) {
        copyBtn.addEventListener('click', copyToClipboard);
    }
}
