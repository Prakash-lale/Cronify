/**
 * Timezone Utility Module
 * Stateless helpers for timezone detection and DST analysis
 */

/**
 * Get current timezone
 * @returns {string} IANA timezone identifier
 */
export function getTimezone() {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Detect DST observation for a given year
 * @param {number} year - Year to analyze
 * @returns {object} { observesDST: boolean, timezone: string }
 */
export function detectDST(year = new Date().getFullYear()) {
    const timezone = getTimezone();

    // Check if timezone offset changes throughout the year
    let observesDST = false;
    const janOffset = new Date(year, 0, 1).getTimezoneOffset();

    for (let month = 0; month < 12; month++) {
        const currentOffset = new Date(year, month, 1).getTimezoneOffset();
        if (currentOffset !== janOffset) {
            observesDST = true;
            break;
        }
    }

    return {
        observesDST,
        timezone
    };
}

/**
 * Get timezone offset in minutes for a specific date
 * @param {Date} date - Date to get offset for
 * @returns {number} Offset in minutes (negative for west of UTC)
 */
export function getTimezoneOffset(date = new Date()) {
    return -date.getTimezoneOffset();
}

/**
 * Check if a specific date is in DST
 * @param {Date} date - Date to check
 * @returns {boolean} True if date is in DST
 */
export function isInDST(date = new Date()) {
    const year = date.getFullYear();
    const janOffset = new Date(year, 0, 1).getTimezoneOffset();
    const julOffset = new Date(year, 6, 1).getTimezoneOffset();

    const standardOffset = Math.max(janOffset, julOffset);
    const currentOffset = date.getTimezoneOffset();

    return currentOffset < standardOffset;
}
