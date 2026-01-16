/**
 * Cron Explanation Module
 * Wrapper around cronstrue library for human-readable cron descriptions
 */

import cronstrue from 'cronstrue';

/**
 * Generate human-readable explanation of cron expression
 * @param {string} expression - Cron expression to explain
 * @param {object} options - Cronstrue options
 * @returns {string} Human-readable description
 */
export function explainCron(expression, options = {}) {
    try {
        return cronstrue.toString(expression, {
            throwExceptionOnParseError: true,
            use24HourTimeFormat: options.use24Hour || false,
            ...options
        });
    } catch (error) {
        return 'Invalid cron expression';
    }
}

/**
 * Get detailed field-by-field breakdown
 * @param {string} expression - Cron expression
 * @returns {object} Breakdown of each field
 */
export function getFieldBreakdown(expression) {
    const parts = expression.trim().split(/\s+/);

    const fieldLabels = ['Minute', 'Hour', 'Day of Month', 'Month', 'Day of Week'];

    return parts.map((part, index) => ({
        label: fieldLabels[index] || `Field ${index + 1}`,
        value: part,
        position: index + 1
    }));
}
