/**
 * Cronify STRICT Unix Cron Validator
 * ENFORCED: This validation runs BEFORE cron-parser is ever invoked
 * 
 * Validates only 5-field Unix cron expressions
 * Returns field-specific errors with exact reasons
 */

export const CronValidator = {

    // Month name aliases (case-insensitive)
    MONTH_NAMES: {
        'JAN': 1, 'FEB': 2, 'MAR': 3, 'APR': 4, 'MAY': 5, 'JUN': 6,
        'JUL': 7, 'AUG': 8, 'SEP': 9, 'OCT': 10, 'NOV': 11, 'DEC': 12
    },

    // Day name aliases (case-insensitive)
    DAY_NAMES: {
        'SUN': 0, 'MON': 1, 'TUE': 2, 'WED': 3, 'THU': 4, 'FRI': 5, 'SAT': 6
    },

    // Field definitions for Unix cron (5 fields)
    FIELDS: [
        { label: 'MINUTE', type: 'minute', min: 0, max: 59, position: 1 },
        { label: 'HOUR', type: 'hour', min: 0, max: 23, position: 2 },
        { label: 'DAY_OF_MONTH', type: 'day_of_month', min: 1, max: 31, position: 3 },
        { label: 'MONTH', type: 'month', min: 1, max: 12, position: 4, aliases: 'MONTH_NAMES' },
        { label: 'DAY_OF_WEEK', type: 'day_of_week', min: 0, max: 7, position: 5, aliases: 'DAY_NAMES' }
    ],

    /**
     * Main Entry Point
     * ENFORCED: Custom validation logic runs FIRST
     * @param {string} expression - The cron expression to validate
     * @returns {object} { valid: boolean, errors: [], warnings: [] }
     */
    validate(expression) {
        const result = { valid: true, errors: [], warnings: [] };

        // Normalize: trim and convert to uppercase for name matching
        const normalized = expression.trim().toUpperCase();
        const parts = normalized.split(/\s+/);

        // 1. FIELD COUNT VALIDATION (ENFORCED: Reject Quartz/6-field)
        const countResult = this.validateFieldCount(parts);
        if (!countResult.valid) {
            return { valid: false, errors: countResult.errors, warnings: [] };
        }

        // 2. FIELD-BY-FIELD SYNTAX VALIDATION (ENFORCED: ranges, steps, lists, aliases)
        parts.forEach((part, index) => {
            const field = this.FIELDS[index];
            const fieldErrors = this.validateField(part, field, index);
            result.errors.push(...fieldErrors);
        });

        if (result.errors.length > 0) {
            return { valid: false, errors: result.errors, warnings: result.warnings };
        }

        // 3. SEMANTIC VALIDATION (ENFORCED: day-of-month + day-of-week OR behavior)
        const semanticWarnings = this.validateSemantics(parts);
        result.warnings.push(...semanticWarnings);

        return result;
    },

    /**
     * Validates field count (must be exactly 5)
     * ENFORCED: Reject 6-field Quartz with explicit error message
     */
    validateFieldCount(parts) {
        if (parts.length < 5) {
            return {
                valid: false,
                errors: [`Unix cron requires exactly 5 fields (minute hour day month weekday), found ${parts.length}`]
            };
        }

        if (parts.length === 6) {
            return {
                valid: false,
                errors: [`6-field format detected. Unix cron does not support seconds field. Remove the first field or use a scheduler that supports extended cron.`]
            };
        }

        if (parts.length === 7) {
            return {
                valid: false,
                errors: [`7-field format detected. Unix cron does not support seconds or year fields.`]
            };
        }

        if (parts.length > 7) {
            return {
                valid: false,
                errors: [`Invalid field count: ${parts.length}. Unix cron requires exactly 5 fields.`]
            };
        }

        return { valid: true, errors: [] };
    },

    /**
     * Validates a single field
     * @param {string} part - The field value
     * @param {object} field - Field definition
     * @param {number} index - Field index (0-4)
     * @returns {array} Array of error messages
     */
    validateField(part, field, index) {
        const errors = [];

        // Check for Quartz-specific tokens
        if (part.includes('?')) {
            errors.push(`Field ${field.label}: '?' is not valid in Unix cron (use '*' for any value)`);
        }
        if (part.includes('L')) {
            errors.push(`Field ${field.label}: 'L' (last) is not supported in Unix cron`);
        }
        if (part.includes('W')) {
            errors.push(`Field ${field.label}: 'W' (weekday) is not supported in Unix cron`);
        }
        if (part.includes('#')) {
            errors.push(`Field ${field.label}: '#' (nth occurrence) is not supported in Unix cron`);
        }

        // If Quartz tokens found, stop further validation for this field
        if (errors.length > 0) return errors;

        // Wildcard - always valid
        if (part === '*') return [];

        // Step values (*/n or a-b/n)
        if (part.includes('/')) {
            const stepErrors = this.validateStep(part, field);
            errors.push(...stepErrors);
            if (stepErrors.length > 0) return errors; // Stop if step is invalid
        }

        // Ranges and lists - validate numeric bounds
        const values = this.extractValues(part, field);
        values.forEach(val => {
            const rangeErrors = this.validateValue(val, field);
            errors.push(...rangeErrors);
        });

        return errors;
    },

    /**
     * Validates step syntax
     */
    validateStep(part, field) {
        const errors = [];
        const stepMatch = part.match(/^(.+)\/(\d+)$/);

        if (!stepMatch) {
            errors.push(`Field ${field.label}: invalid step syntax '${part}' (expected */N or A-B/N)`);
            return errors;
        }

        const [, base, stepStr] = stepMatch;
        const step = parseInt(stepStr, 10);

        // Step must be >= 1
        if (step < 1) {
            errors.push(`Field ${field.label}: step value must be at least 1, got ${step}`);
        }

        // Step shouldn't exceed max value
        if (step > field.max) {
            errors.push(`Field ${field.label}: step value ${step} exceeds maximum ${field.max}`);
        }

        // Validate the base part (before the /)
        if (base !== '*') {
            // Could be a range like 10-20/5
            if (base.includes('-')) {
                const [start, end] = base.split('-');
                const startVal = this.parseValue(start, field);
                const endVal = this.parseValue(end, field);

                if (startVal !== null && (startVal < field.min || startVal > field.max)) {
                    errors.push(`Field ${field.label}: range start ${startVal} is out of bounds (${field.min}-${field.max})`);
                }
                if (endVal !== null && (endVal < field.min || endVal > field.max)) {
                    errors.push(`Field ${field.label}: range end ${endVal} is out of bounds (${field.min}-${field.max})`);
                }
                if (startVal !== null && endVal !== null && startVal >= endVal) {
                    errors.push(`Field ${field.label}: range start ${startVal} must be less than end ${endVal}`);
                }
            } else {
                // Single value like 5/10
                const val = this.parseValue(base, field);
                if (val !== null && (val < field.min || val > field.max)) {
                    errors.push(`Field ${field.label}: step base value ${val} is out of bounds (${field.min}-${field.max})`);
                }
            }
        }

        return errors;
    },

    /**
     * Extracts all values from a field
     */
    extractValues(part, field) {
        if (part === '*' || part.includes('/')) return [];

        const values = [];
        const segments = part.split(',');

        segments.forEach(segment => {
            if (segment.includes('-')) {
                const [startStr, endStr] = segment.split('-');
                const start = this.parseValue(startStr, field);
                const end = this.parseValue(endStr, field);

                if (start !== null && end !== null) {
                    for (let i = start; i <= end; i++) {
                        values.push(i);
                    }
                } else {
                    if (start !== null) values.push(start);
                    if (end !== null) values.push(end);
                }
            } else {
                const val = this.parseValue(segment, field);
                if (val !== null) values.push(val);
            }
        });

        return values;
    },

    /**
     * Parses a value (handles aliases)
     */
    parseValue(str, field) {
        str = str.trim();

        if (field.aliases) {
            const aliasMap = this[field.aliases];
            if (aliasMap[str] !== undefined) {
                return aliasMap[str];
            }
        }

        if (/^\d+$/.test(str)) {
            return parseInt(str, 10);
        }

        return null;
    },

    /**
     * Validates a single numeric value
     */
    validateValue(val, field) {
        const errors = [];

        if (val === null) {
            return [];
        }

        if (val < field.min) {
            errors.push(`Field ${field.label}: value ${val} is below minimum ${field.min}`);
        }

        if (val > field.max) {
            errors.push(`Field ${field.label}: value ${val} exceeds maximum ${field.max}`);
        }

        return errors;
    },

    /**
     * Semantic validation for Unix cron
     * ENFORCED: Detect day-of-month + day-of-week conflicts
     */
    validateSemantics(parts) {
        const warnings = [];

        const dayOfMonth = parts[2];
        const dayOfWeek = parts[4];

        if (dayOfMonth !== '*' && dayOfWeek !== '*') {
            warnings.push(
                `<strong>Unix Cron Behavior:</strong> Both Day-of-Month and Day-of-Week are restricted. ` +
                `The job will run when EITHER condition matches (OR logic), not both.`
            );
        }

        return warnings;
    }
};
