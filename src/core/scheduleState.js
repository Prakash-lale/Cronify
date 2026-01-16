/**
 * Schedule State Management
 * Unified state model for all scheduling modes
 * Single source of truth for schedule configuration
 */

import { getDefaultValues, getLockedValue, getModeSwitchLoss } from './modeConstraints.js';

/**
 * Create initial schedule state for a given mode
 * @param {string} mode - Scheduling mode
 * @returns {object} Initial state
 */
export function createInitialState(mode = 'daily') {
    const defaults = getDefaultValues(mode);

    return {
        // Cron fields
        minute: null,
        hour: null,
        dayOfMonth: null,
        month: null,
        dayOfWeek: null,

        // Active mode
        mode,

        // Validation state (derived, not stored - computed by state machine)

        // Guided-mode selections
        selectedTimes: defaults?.selectedTimes || [],
        selectedWeekdays: defaults?.selectedWeekdays || [],
        selectedDates: defaults?.selectedDates || [],
        selectedMonth: defaults?.selectedMonth ?? null,
        selectedDate: defaults?.selectedDate ?? null
    };
}

/**
 * Change scheduling mode
 * @param {object} state - Current state
 * @param {string} newMode - New mode to switch to
 * @returns {object} { newState, lossLevel, lostData }
 */
export function changeMode(state, newMode) {
    if (state.mode === newMode) {
        return { newState: state, lossLevel: 'none', lostData: null };
    }

    const lossLevel = getModeSwitchLoss(state.mode, newMode, state);
    const newState = { ...state, mode: newMode };
    const defaults = getDefaultValues(newMode);

    // Preserve times across compatible modes
    const preserveTimes = ['daily', 'weekly', 'monthly', 'yearly'].includes(newMode);
    if (preserveTimes && state.selectedTimes.length > 0) {
        newState.selectedTimes = [...state.selectedTimes];
    } else if (defaults?.selectedTimes) {
        newState.selectedTimes = defaults.selectedTimes;
    } else {
        newState.selectedTimes = [];
    }

    // Handle mode-specific selections
    const lostData = {};

    switch (newMode) {
        case 'daily':
            // Clear all constraints
            if (state.selectedWeekdays.length > 0) {
                lostData.weekdays = state.selectedWeekdays;
            }
            if (state.selectedDates.length > 0) {
                lostData.dates = state.selectedDates;
            }
            newState.selectedWeekdays = [];
            newState.selectedDates = [];
            newState.selectedMonth = null;
            newState.selectedDate = null;
            break;

        case 'weekly':
            // Preserve weekdays if coming from weekly, else clear
            if (state.mode !== 'weekly') {
                if (state.selectedDates.length > 0) {
                    lostData.dates = state.selectedDates;
                }
                newState.selectedDates = [];
                newState.selectedMonth = null;
                newState.selectedDate = null;
            }
            break;

        case 'monthly':
            // Preserve dates if coming from monthly, else clear
            if (state.mode !== 'monthly') {
                if (state.selectedWeekdays.length > 0) {
                    lostData.weekdays = state.selectedWeekdays;
                }
                newState.selectedWeekdays = [];
                newState.selectedMonth = null;
                newState.selectedDate = null;
            }
            break;

        case 'yearly':
            // Apply defaults if not already set
            if (defaults) {
                newState.selectedMonth = defaults.selectedMonth;
                newState.selectedDate = defaults.selectedDate;
            }
            newState.selectedWeekdays = [];
            newState.selectedDates = [];
            break;

        case 'advanced':
            // Try to populate raw fields from guided selections
            const cron = tryComputeCronFromSelections(state);
            if (cron) {
                const [minute, hour, dayOfMonth, month, dayOfWeek] = cron.split(' ');
                newState.minute = minute;
                newState.hour = hour;
                newState.dayOfMonth = dayOfMonth;
                newState.month = month;
                newState.dayOfWeek = dayOfWeek;
            } else {
                // Start with locked values from previous mode
                newState.minute = state.minute || '*';
                newState.hour = state.hour || '*';
                newState.dayOfMonth = getLockedValue(state.mode, 'dayOfMonth') || state.dayOfMonth || '*';
                newState.month = getLockedValue(state.mode, 'month') || state.month || '*';
                newState.dayOfWeek = getLockedValue(state.mode, 'dayOfWeek') || state.dayOfWeek || '*';
            }
            break;
    }

    return {
        newState,
        lossLevel,
        lostData: Object.keys(lostData).length > 0 ? lostData : null
    };
}

/**
 * Set selected times
 */
export function setTimes(state, times) {
    return { ...state, selectedTimes: times };
}

/**
 * Set selected weekdays
 */
export function setWeekdays(state, weekdays) {
    return { ...state, selectedWeekdays: weekdays };
}

/**
 * Set selected dates (for monthly)
 */
export function setDates(state, dates) {
    return { ...state, selectedDates: dates };
}

/**
 * Set month (for yearly)
 */
export function setMonth(state, month) {
    return { ...state, selectedMonth: month };
}

/**
 * Set date (for yearly)
 */
export function setDate(state, date) {
    return { ...state, selectedDate: date };
}

/**
 * Set raw cron field (for advanced mode)
 */
export function setRawField(state, field, value) {
    return { ...state, [field]: value };
}

/**
 * Try to compute cron from current guided selections
 */
function tryComputeCronFromSelections(state) {
    if (state.selectedTimes.length === 0) return null;

    const minutes = new Set();
    const hours = new Set();

    state.selectedTimes.forEach(time => {
        const [h, m] = time.split(':');
        hours.add(parseInt(h, 10));
        minutes.add(parseInt(m, 10));
    });

    const minuteStr = Array.from(minutes).sort((a, b) => a - b).join(',');
    const hourStr = Array.from(hours).sort((a, b) => a - b).join(',');

    let dayOfMonthStr = '*';
    let monthStr = '*';
    let dayOfWeekStr = '*';

    switch (state.mode) {
        case 'weekly':
            if (state.selectedWeekdays.length > 0) {
                dayOfWeekStr = state.selectedWeekdays.sort((a, b) => a - b).join(',');
            }
            break;
        case 'monthly':
            if (state.selectedDates.length > 0) {
                dayOfMonthStr = state.selectedDates.sort((a, b) => a - b).join(',');
            }
            break;
        case 'yearly':
            if (state.selectedMonth !== null && state.selectedDate !== null) {
                monthStr = state.selectedMonth.toString();
                dayOfMonthStr = state.selectedDate.toString();
            }
            break;
    }

    return `${minuteStr} ${hourStr} ${dayOfMonthStr} ${monthStr} ${dayOfWeekStr}`;
}
