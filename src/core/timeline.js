/**
 * Timeline Generation Module
 * Pure logic for generating execution timeline data
 * NO DOM manipulation - returns structured data only
 */

import { getNextRuns } from './parse.js';

/**
 * Generate execution timeline with local and UTC formatting
 * @param {string} expression - Pre-validated cron expression
 * @param {number} count - Number of executions to generate
 * @returns {object[]} Array of execution data objects
 */
export function generateTimeline(expression, count = 5) {
    try {
        const runs = getNextRuns(expression, count);

        return runs.map((date, index) => ({
            runNumber: index + 1,
            date: date,
            local: formatLocal(date),
            utc: formatUTC(date),
            offset: getTimezoneOffset(date)
        }));
    } catch (error) {
        throw new Error(`Timeline Generation Failed: ${error.message}`);
    }
}

/**
 * Format date for local display
 * @param {Date} date - Date to format
 * @returns {string} Formatted local time
 */
function formatLocal(date) {
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

/**
 * Format date for UTC display
 * @param {Date} date - Date to format
 * @returns {string} Formatted UTC time
 */
function formatUTC(date) {
    return date.toISOString().replace('T', ' ').substring(0, 19);
}

/**
 * Get timezone offset for a specific date
 * @param {Date} date - Date to get offset for
 * @returns {number} Offset in minutes
 */
function getTimezoneOffset(date) {
    return -date.getTimezoneOffset();
}

/**
 * Calculate time remaining until next execution
 * @param {Date} nextRun - Next execution date
 * @returns {object} Time breakdown {days, hours, minutes, seconds}
 */
export function getCountdown(nextRun) {
    const now = new Date();
    const diff = nextRun - now;

    if (diff <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    }

    return {
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff / 3600000) % 24),
        minutes: Math.floor((diff / 60000) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        expired: false
    };
}

/**
 * Format countdown as string
 * @param {object} countdown - Countdown object from getCountdown
 * @returns {string} Formatted countdown string
 */
export function formatCountdown(countdown) {
    if (countdown.expired) {
        return 'Running...';
    }

    const { days, hours, minutes, seconds } = countdown;
    return `NEXT: ${days}d ${hours}h ${minutes}m ${seconds}s`;
}
