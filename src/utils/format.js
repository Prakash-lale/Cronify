/**
 * Format Utility Module
 * Stateless helpers for time and date formatting
 */

/**
 * Convert 24-hour time to 12-hour format
 * @param {string} time24 - Time in HH:mm format
 * @returns {string} Time in 12-hour format (HH:mm AM/PM)
 */
export function format12Hour(time24) {
    const [hourStr, minuteStr] = time24.split(':');
    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10);

    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;

    return `${hour12}:${minute.toString().padStart(2, '0')} ${ampm}`;
}

/**
 * Convert 12-hour time to 24-hour format
 * @param {string} time12 - Time in 12-hour format
 * @returns {string} Time in HH:mm format
 */
export function format24Hour(time12) {
    const match = time12.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return time12;

    let hour = parseInt(match[1], 10);
    const minute = match[2];
    const period = match[3].toUpperCase();

    if (period === 'PM' && hour !== 12) {
        hour += 12;
    } else if (period === 'AM' && hour === 12) {
        hour = 0;
    }

    return `${hour.toString().padStart(2, '0')}:${minute}`;
}

/**
 * Format date for display
 * @param {Date} date - Date to format
 * @param {string} format - Format type ('local' | 'utc' | 'iso')
 * @returns {string} Formatted date string
 */
export function formatDate(date, format = 'local') {
    switch (format) {
        case 'utc':
            return date.toISOString().replace('T', ' ').substring(0, 19);
        case 'iso':
            return date.toISOString();
        case 'local':
        default:
            return date.toLocaleString();
    }
}

/**
 * Pad number with leading zeros
 * @param {number} num - Number to pad
 * @param {number} length - Desired length
 * @returns {string} Padded string
 */
export function padZero(num, length = 2) {
    return num.toString().padStart(length, '0');
}
