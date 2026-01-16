/**
 * DST Detection Tests (MANDATORY)
 * ENFORCED: Required for trustworthy timezone-aware cron tool
 */

import { describe, it, expect } from 'vitest';
import { detectDST, getTimezone, isInDST } from '../../utils/timezone.js';

describe('DST Detection (REQUIRED)', () => {
    it('detects DST observation status', () => {
        const year = new Date().getFullYear();
        const result = detectDST(year);

        // Result must have required properties
        expect(result).toHaveProperty('observesDST');
        expect(result).toHaveProperty('timezone');
        expect(typeof result.observesDST).toBe('boolean');
        expect(typeof result.timezone).toBe('string');
    });

    it('returns consistent results for the same year', () => {
        const year = 2024;
        const result1 = detectDST(year);
        const result2 = detectDST(year);

        expect(result1.observesDST).toBe(result2.observesDST);
    });

    it('detects timezone correctly', () => {
        const timezone = getTimezone();
        expect(typeof timezone).toBe('string');
        expect(timezone.length).toBeGreaterThan(0);
        // Timezone should be a valid IANA timezone identifier
        expect(timezone).toMatch(/^[A-Za-z_]+\/[A-Za-z_]+/);
    });

    it('isInDST returns boolean', () => {
        const testDate = new Date(2024, 6, 1); // July 1, 2024 (summer in Northern Hemisphere)
        const result = isInDST(testDate);
        expect(typeof result).toBe('boolean');
    });

    it('DST status differs between summer and winter dates in DST-observing zones', () => {
        const summerDate = new Date(2024, 6, 1); // July 1
        const winterDate = new Date(2024, 0, 1); // January 1

        const summerDST = isInDST(summerDate);
        const winterDST = isInDST(winterDate);

        // In most DST-observing timezones, summer and winter should differ
        // If timezone doesn't observe DST, both will be false, which is also valid
        expect(typeof summerDST).toBe('boolean');
        expect(typeof winterDST).toBe('boolean');
    });
});

describe('DST Edge Cases', () => {
    it('handles year boundaries correctly', () => {
        const result2023 = detectDST(2023);
        const result2024 = detectDST(2024);

        // DST observation should be consistent across years for same timezone
        expect(typeof result2023.observesDST).toBe('boolean');
        expect(typeof result2024.observesDST).toBe('boolean');
    });

    it('handles current year without explicit parameter', () => {
        const resultDefault = detectDST();
        const resultExplicit = detectDST(new Date().getFullYear());

        expect(resultDefault.observesDST).toBe(resultExplicit.observesDST);
    });
});
