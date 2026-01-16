/**
 * Validation Tests (MANDATORY)
 * ENFORCED: Minimum required tests for trustworthy cron tool
 */

import { describe, it, expect } from 'vitest';
import { CronValidator } from '../validate.js';

describe('CronValidator - Strict Field Count (REQUIRED)', () => {
    it('accepts valid 5-field Unix cron', () => {
        const result = CronValidator.validate('*/5 * * * *');
        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
    });

    it('rejects 6-field Quartz cron with explicit error', () => {
        const result = CronValidator.validate('0 */5 * * * *');
        expect(result.valid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toContain('6-field');
        expect(result.errors[0]).toContain('Unix cron does not support seconds');
    });

    it('rejects 7-field cron format', () => {
        const result = CronValidator.validate('0 0 */5 * * * 2024');
        expect(result.valid).toBe(false);
        expect(result.errors[0]).toContain('7-field');
    });

    it('rejects expressions with too few fields', () => {
        const result = CronValidator.validate('*/5 * *');
        expect(result.valid).toBe(false);
        expect(result.errors[0]).toContain('requires exactly 5 fields');
        expect(result.errors[0]).toContain('found 3');
    });
});

describe('CronValidator - Quartz Token Rejection', () => {
    it('rejects ? wildcard (Quartz-specific)', () => {
        const result = CronValidator.validate('0 0 ? * *');
        expect(result.valid).toBe(false);
        expect(result.errors.some(e => e.includes('?'))).toBe(true);
    });

    it('rejects L token (last day)', () => {
        const result = CronValidator.validate('0 0 L * *');
        expect(result.valid).toBe(false);
        expect(result.errors.some(e => e.includes('L'))).toBe(true);
    });

    it('rejects W token (weekday)', () => {
        const result = CronValidator.validate('0 0 15W * *');
        expect(result.valid).toBe(false);
        expect(result.errors.some(e => e.includes('W'))).toBe(true);
    });

    it('rejects # token (nth occurrence)', () => {
        const result = CronValidator.validate('0 0 * * 1#2');
        expect(result.valid).toBe(false);
        expect(result.errors.some(e => e.includes('#'))).toBe(true);
    });
});

describe('CronValidator - Range and Step Validation', () => {
    it('validates correct step syntax', () => {
        const result = CronValidator.validate('*/15 * * * *');
        expect(result.valid).toBe(true);
    });

    it('validates range with step', () => {
        const result = CronValidator.validate('0-30/5 * * * *');
        expect(result.valid).toBe(true);
    });

    it('rejects invalid range in step expression', () => {
        const result = CronValidator.validate('30-0/5 * * * *');
        expect(result.valid).toBe(false);
        expect(result.errors[0]).toContain('must be less than end');
    });

    it('rejects out-of-bounds values', () => {
        const result = CronValidator.validate('60 * * * *');
        expect(result.valid).toBe(false);
        expect(result.errors[0]).toContain('exceeds maximum 59');
    });
});

describe('CronValidator - Semantic Warnings', () => {
    it('warns when both day-of-month and day-of-week are restricted', () => {
        const result = CronValidator.validate('0 0 15 * 1');
        expect(result.valid).toBe(true);
        expect(result.warnings).toHaveLength(1);
        expect(result.warnings[0]).toContain('OR logic');
    });

    it('does not warn when day-of-month is wildcard', () => {
        const result = CronValidator.validate('0 0 * * 1');
        expect(result.valid).toBe(true);
        expect(result.warnings).toHaveLength(0);
    });

    it('does not warn when day-of-week is wildcard', () => {
        const result = CronValidator.validate('0 0 15 * *');
        expect(result.valid).toBe(true);
        expect(result.warnings).toHaveLength(0);
    });
});

describe('CronValidator - Alias Support', () => {
    it('accepts month name aliases', () => {
        const result = CronValidator.validate('0 0 1 JAN *');
        expect(result.valid).toBe(true);
    });

    it('accepts weekday name aliases', () => {
        const result = CronValidator.validate('0 0 * * MON');
        expect(result.valid).toBe(true);
    });

    it('is case-insensitive for aliases', () => {
        const result = CronValidator.validate('0 0 1 jan *');
        expect(result.valid).toBe(true);
    });
});
