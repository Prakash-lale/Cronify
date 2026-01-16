/**
 * Validation State Machine
 * Derives validation state from schedule state and interaction history
 * 
 * States:
 * - idle: No interaction yet
 * - incomplete: Required inputs missing (neutral guidance)
 * - valid: All requirements met, cron can be generated
 * - error: User caused invalid state after interaction
 */

import { getRequiredInputs } from './modeConstraints.js';
import { CronValidator } from './validate.js';

/**
 * Derive the current validation state
 * @param {object} scheduleState - Current schedule state
 * @param {Set} interactionHistory - Fields the user has interacted with
 * @returns {object} { state, message, errors, warnings }
 */
export function getValidationState(scheduleState, interactionHistory) {
    const { mode } = scheduleState;
    const requiredInputs = getRequiredInputs(mode);

    // Check if we're in idle state (no interaction)
    if (interactionHistory.size === 0) {
        return {
            state: 'idle',
            message: 'Select a frequency to begin',
            errors: [],
            warnings: []
        };
    }

    // Check what's missing
    const missingInputs = getMissingInputs(scheduleState, requiredInputs);

    // If nothing is missing, try to generate cron
    if (missingInputs.length === 0) {
        const cronResult = tryGenerateCron(scheduleState);

        if (cronResult.success) {
            // Validate the generated cron
            const validationResult = CronValidator.validate(cronResult.cron);

            if (validationResult.valid) {
                return {
                    state: 'valid',
                    message: '',
                    cron: cronResult.cron,
                    errors: [],
                    warnings: validationResult.warnings
                };
            } else {
                return {
                    state: 'error',
                    message: '',
                    errors: validationResult.errors,
                    warnings: []
                };
            }
        } else {
            return {
                state: 'error',
                message: '',
                errors: [cronResult.error],
                warnings: []
            };
        }
    }

    // We have missing inputs
    // Check which missing inputs the user has actually interacted with
    const interactedMissingInputs = missingInputs.filter(input =>
        interactionHistory.has(input)
    );

    if (interactedMissingInputs.length > 0) {
        // User touched specific required fields but left them empty - show errors
        const errorMessages = interactedMissingInputs.map(input => {
            switch (input) {
                case 'time': return 'Please select at least one time';
                case 'weekdays': return 'Please select at least one weekday';
                case 'dates': return 'Please select at least one date';
                case 'month': return 'Please select a month';
                case 'date': return 'Please select a date';
                default: return `Please provide ${input}`;
            }
        });

        return {
            state: 'error',
            message: '',
            errors: errorMessages,
            warnings: []
        };
    }

    // Incomplete but user hasn't interacted with the missing fields yet
    return {
        state: 'incomplete',
        message: getIncompleteMessage(missingInputs, mode),
        errors: [],
        warnings: []
    };
}

/**
 * Get missing required inputs
 */
function getMissingInputs(scheduleState, requiredInputs) {
    const missing = [];

    for (const input of requiredInputs) {
        switch (input) {
            case 'time':
                if (!scheduleState.selectedTimes || scheduleState.selectedTimes.length === 0) {
                    missing.push('time');
                }
                break;
            case 'weekdays':
                if (!scheduleState.selectedWeekdays || scheduleState.selectedWeekdays.length === 0) {
                    missing.push('weekdays');
                }
                break;
            case 'dates':
                if (!scheduleState.selectedDates || scheduleState.selectedDates.length === 0) {
                    missing.push('dates');
                }
                break;
            case 'month':
                if (scheduleState.selectedMonth === null || scheduleState.selectedMonth === undefined) {
                    missing.push('month');
                }
                break;
            case 'date':
                if (scheduleState.selectedDate === null || scheduleState.selectedDate === undefined) {
                    missing.push('date');
                }
                break;
        }
    }

    return missing;
}

/**
 * Get helpful message for incomplete state
 */
function getIncompleteMessage(missingInputs, mode) {
    if (missingInputs.length === 0) return '';

    const messages = {
        daily: 'Select times to run',
        weekly: 'Select weekdays and times',
        monthly: 'Select dates and times',
        yearly: 'Select month, date, and time',
        advanced: 'Enter cron fields'
    };

    return messages[mode] || 'Complete required fields';
}

/**
 * Try to generate cron from current state
 */
function tryGenerateCron(scheduleState) {
    try {
        const cron = assembleCron(scheduleState);
        return { success: true, cron };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Assemble cron expression from schedule state
 */
function assembleCron(scheduleState) {
    const { mode, selectedTimes, selectedWeekdays, selectedDates, selectedMonth, selectedDate } = scheduleState;

    // For advanced mode, use raw fields
    if (mode === 'advanced') {
        const { minute, hour, dayOfMonth, month, dayOfWeek } = scheduleState;

        if (!minute || !hour || !dayOfMonth || !month || !dayOfWeek) {
            throw new Error('All cron fields are required in advanced mode');
        }

        return `${minute} ${hour} ${dayOfMonth} ${month} ${dayOfWeek}`;
    }

    // For guided modes, compute from selections
    if (!selectedTimes || selectedTimes.length === 0) {
        throw new Error('At least one time is required');
    }

    // Extract unique minutes and hours from selected times
    const minutes = new Set();
    const hours = new Set();

    selectedTimes.forEach(time => {
        const [h, m] = time.split(':');
        hours.add(parseInt(h, 10));
        minutes.add(parseInt(m, 10));
    });

    const minuteStr = Array.from(minutes).sort((a, b) => a - b).join(',');
    const hourStr = Array.from(hours).sort((a, b) => a - b).join(',');

    let dayOfMonthStr = '*';
    let monthStr = '*';
    let dayOfWeekStr = '*';

    switch (mode) {
        case 'daily':
            // All wildcards except time
            break;

        case 'weekly':
            if (!selectedWeekdays || selectedWeekdays.length === 0) {
                throw new Error('At least one weekday is required for weekly schedules');
            }
            dayOfWeekStr = selectedWeekdays.sort((a, b) => a - b).join(',');
            break;

        case 'monthly':
            if (!selectedDates || selectedDates.length === 0) {
                throw new Error('At least one date is required for monthly schedules');
            }
            dayOfMonthStr = selectedDates.sort((a, b) => a - b).join(',');
            break;

        case 'yearly':
            if (selectedMonth === null || selectedMonth === undefined) {
                throw new Error('Month is required for yearly schedules');
            }
            if (selectedDate === null || selectedDate === undefined) {
                throw new Error('Date is required for yearly schedules');
            }
            monthStr = selectedMonth.toString();
            dayOfMonthStr = selectedDate.toString();
            break;
    }

    return `${minuteStr} ${hourStr} ${dayOfMonthStr} ${monthStr} ${dayOfWeekStr}`;
}

/**
 * Check if cron output should be shown
 */
export function shouldShowCron(validationState) {
    return validationState.state === 'valid';
}

/**
 * Get placeholder text for cron output when not in valid state
 */
export function getCronPlaceholder(validationState) {
    if (validationState.state === 'idle' || validationState.state === 'incomplete') {
        return '— — — — —';
    }
    return '— — — — —'; // Also show placeholder for errors
}
