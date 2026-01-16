/**
 * Cron Parsing Module
 * ENFORCED: Only invoked AFTER src/core/validate.js passes validation
 * CRITICAL: Never use cron-parser as primary validation source
 * 
 * Handles cron expression parsing using cron-parser library
 */

import parser from 'cron-parser';

/**
 * Parse a validated cron expression
 * ENFORCED: Assumes expression has already been validated by validate.js
 * @param {string} expression - Pre-validated Unix cron expression
 * @param {object} options - Parser options
 * @returns {object} Parsed interval object
 */
export function parseExpression(expression, options = {}) {
    try {
        const interval = parser.parseExpression(expression, {
            currentDate: options.currentDate || new Date(),
            tz: options.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
            ...options
        });
        return interval;
    } catch (error) {
        throw new Error(`Parse Error: ${error.message}`);
    }
}

/**
 * Get next N execution times for a cron expression
 * ENFORCED: Must be called only after validation passes
 * @param {string} expression - Pre-validated cron expression
 * @param {number} count - Number of runs to retrieve
 * @param {object} options - Parser options
 * @returns {Date[]} Array of next execution dates
 */
export function getNextRuns(expression, count = 5, options = {}) {
    const runs = [];

    try {
        const interval = parseExpression(expression, options);

        for (let i = 0; i < count; i++) {
            const next = interval.next();
            runs.push(next.toDate());
        }

        return runs;
    } catch (error) {
        // If no runs found, return empty array
        if (error.message && error.message.includes('No next execution')) {
            return [];
        }
        throw error;
    }
}

/**
 * Check if a cron expression will execute at all
 * @param {string} expression - Pre-validated cron expression
 * @returns {boolean} True if expression has at least one execution
 */
export function hasNextExecution(expression) {
    try {
        const runs = getNextRuns(expression, 1);
        return runs.length > 0;
    } catch {
        return false;
    }
}
