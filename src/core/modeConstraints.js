/**
 * Mode Constraints - Authoritative constraint definitions
 * Defines what each mode can edit, requires, and defaults
 */

export const MODE_CONSTRAINTS = {
    daily: {
        label: 'Every Day',
        description: 'Run once per day at selected time(s)',
        editableFields: ['minute', 'hour'],
        lockedFields: {
            dayOfMonth: '*',
            month: '*',
            dayOfWeek: '*'
        },
        requiredInputs: ['time'],
        defaultValues: {
            selectedTimes: ['09:00'] // Visible default that counts as valid
        },
        uiElements: ['timeGrid'],
        hideRawFields: true,
        allowMultipleTimes: true
    },

    weekly: {
        label: 'Weekly',
        description: 'Run on specific days of the week',
        editableFields: ['minute', 'hour', 'dayOfWeek'],
        lockedFields: {
            dayOfMonth: '*',
            month: '*'
        },
        requiredInputs: ['time', 'weekdays'],
        defaultValues: null,
        uiElements: ['timeGrid', 'weekdaySelector'],
        hideRawFields: false,
        allowMultipleTimes: true
    },

    monthly: {
        label: 'Monthly',
        description: 'Run on specific dates each month',
        editableFields: ['minute', 'hour', 'dayOfMonth'],
        lockedFields: {
            month: '*',
            dayOfWeek: '*'
        },
        requiredInputs: ['time', 'dates'],
        defaultValues: null,
        uiElements: ['timeGrid', 'dateSelector'],
        hideRawFields: false,
        allowMultipleTimes: true
    },

    yearly: {
        label: 'Yearly',
        description: 'Run on a specific date each year',
        editableFields: ['minute', 'hour', 'month', 'dayOfMonth'],
        lockedFields: {
            dayOfWeek: '*'
        },
        requiredInputs: ['time', 'month', 'date'],
        defaultValues: {
            selectedMonth: 1,      // January (visible)
            selectedDate: 1,       // 1st (visible)
            selectedTimes: ['09:00'] // 09:00 AM (visible)
        },
        uiElements: ['timeGrid', 'monthSelector', 'dateSelector'],
        hideRawFields: false,
        allowMultipleTimes: false // Yearly runs once per year
    },

    advanced: {
        label: 'Custom / Advanced',
        description: 'Direct cron field editing',
        editableFields: ['minute', 'hour', 'dayOfMonth', 'month', 'dayOfWeek'],
        lockedFields: {},
        requiredInputs: [], // No guided requirements
        defaultValues: null, // NEVER auto-populate
        uiElements: ['rawFieldInputs'],
        hideRawFields: false,
        allowMultipleTimes: true,
        dangerPatterns: [
            {
                pattern: /^\* \* \* \* \*$/,
                level: 'critical',
                message: 'This runs EVERY MINUTE. Are you sure this is intended?'
            },
            {
                pattern: /^\*\/[1-5] \* \* \* \*$/,
                level: 'warning',
                message: 'High-frequency schedule (every few minutes). Verify this is correct.'
            },
            {
                pattern: /^[0-9,\-*/]+ \* \* \* \*$/,
                level: 'info',
                message: 'This runs every hour. Confirm this matches your intent.'
            }
        ]
    }
};

/**
 * Get constraints for a mode
 */
export function getConstraints(mode) {
    return MODE_CONSTRAINTS[mode];
}

/**
 * Check if a field is editable in the current mode
 */
export function isFieldEditable(mode, field) {
    const constraints = MODE_CONSTRAINTS[mode];
    return constraints.editableFields.includes(field);
}

/**
 * Get the locked value for a field in the current mode
 */
export function getLockedValue(mode, field) {
    const constraints = MODE_CONSTRAINTS[mode];
    return constraints.lockedFields[field] || null;
}

/**
 * Get required inputs for a mode
 */
export function getRequiredInputs(mode) {
    const constraints = MODE_CONSTRAINTS[mode];
    return constraints.requiredInputs;
}

/**
 * Get default values for a mode (or null if none)
 */
export function getDefaultValues(mode) {
    const constraints = MODE_CONSTRAINTS[mode];
    return constraints.defaultValues;
}

/**
 * Check if a cron expression matches any danger patterns
 */
export function checkDangerPattern(mode, cronExpression) {
    if (mode !== 'advanced') return null;

    const constraints = MODE_CONSTRAINTS[mode];
    if (!constraints.dangerPatterns) return null;

    for (const pattern of constraints.dangerPatterns) {
        if (pattern.pattern.test(cronExpression)) {
            return {
                level: pattern.level,
                message: pattern.message
            };
        }
    }

    return null;
}

/**
 * Determine mode switching loss level
 */
export function getModeSwitchLoss(fromMode, toMode, currentState) {
    // Advanced → Guided: check if we can map back
    if (fromMode === 'advanced' && toMode !== 'advanced') {
        // If any field has complex syntax, it's destructive
        const hasComplexSyntax =
            (currentState.minute && currentState.minute.includes('-')) ||
            (currentState.hour && currentState.hour.includes('-')) ||
            (currentState.dayOfMonth && currentState.dayOfMonth !== '*' && toMode === 'weekly') ||
            (currentState.dayOfWeek && currentState.dayOfWeek !== '*' && toMode !== 'weekly');

        if (hasComplexSyntax) {
            return 'destructive';
        }
        return 'none';
    }

    // Weekly → Monthly: losing weekdays is expected
    if (fromMode === 'weekly' && toMode === 'monthly') {
        return currentState.selectedWeekdays.length > 0 ? 'expected' : 'none';
    }

    // Monthly → Weekly: losing dates is expected
    if (fromMode === 'monthly' && toMode === 'weekly') {
        return currentState.selectedDates.length > 0 ? 'expected' : 'none';
    }

    // Any → losing times is destructive
    const fromConstraints = MODE_CONSTRAINTS[fromMode];
    const toConstraints = MODE_CONSTRAINTS[toMode];

    if (fromConstraints.requiredInputs.includes('time') &&
        currentState.selectedTimes.length > 1 &&
        !toConstraints.allowMultipleTimes) {
        return 'destructive';
    }

    return 'none';
}
