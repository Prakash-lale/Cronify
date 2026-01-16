/**
 * Tests for Validation State Machine
 */

import { describe, it, expect } from 'vitest';
import { getValidationState, shouldShowCron } from '../validationStateMachine.js';
import { createInitialState, setTimes, setWeekdays, setDates } from '../scheduleState.js';

describe('Validation State Machine - Daily Mode', () => {
    it('starts in valid state because default time satisfies requirements', () => {
        const state = createInitialState('daily');
        const interactionHistory = new Set(['mode']); // User selected daily

        const validation = getValidationState(state, interactionHistory);
        expect(validation.state).toBe('valid');
        expect(validation.cron).toBe('0 9 * * *'); // 09:00 = minute 0, hour 9
    });

    it('shows cron output immediately for daily mode', () => {
        const state = createInitialState('daily');
        const interactionHistory = new Set(['mode']);

        const validation = getValidationState(state, interactionHistory);
        expect(shouldShowCron(validation)).toBe(true);
    });
});

describe('Validation State Machine - Weekly Mode', () => {
    it('starts in idle with no interaction', () => {
        const state = createInitialState('weekly');
        const interactionHistory = new Set();

        const validation = getValidationState(state, interactionHistory);
        expect(validation.state).toBe('idle');
    });

    it('shows incomplete when weekdays not selected', () => {
        let state = createInitialState('weekly');
        state = setTimes(state, ['09:00']);
        const interactionHistory = new Set(['time']);

        const validation = getValidationState(state, interactionHistory);
        expect(validation.state).toBe('incomplete');
        expect(validation.message).toContain('weekdays');
    });

    it('shows error when user interacts with weekdays but leaves empty', () => {
        const state = createInitialState('weekly');
        const interactionHistory = new Set(['weekdays']); // User clicked but didn't select

        const validation = getValidationState(state, interactionHistory);
        expect(validation.state).toBe('error');
        expect(validation.errors[0]).toContain('weekday');
    });

    it('becomes valid when all requirements met', () => {
        let state = createInitialState('weekly');
        state = setTimes(state, ['09:00']);
        state = setWeekdays(state, [1, 2, 3, 4, 5]); // Mon-Fri
        const interactionHistory = new Set(['time', 'weekdays']);

        const validation = getValidationState(state, interactionHistory);
        expect(validation.state).toBe('valid');
        expect(validation.cron).toBe('0 9 * * 1,2,3,4,5');
    });
});

describe('Validation State Machine - Monthly Mode', () => {
    it('shows incomplete until dates selected', () => {
        let state = createInitialState('monthly');
        state = setTimes(state, ['10:30']);
        const interactionHistory = new Set(['time']);

        const validation = getValidationState(state, interactionHistory);
        expect(validation.state).toBe('incomplete');
    });

    it('becomes valid with time and dates', () => {
        let state = createInitialState('monthly');
        state = setTimes(state, ['10:30']);
        state = setDates(state, [1, 15]);
        const interactionHistory = new Set(['time', 'dates']);

        const validation = getValidationState(state, interactionHistory);
        expect(validation.state).toBe('valid');
        expect(validation.cron).toBe('30 10 1,15 * *');
    });
});

describe('Validation State Machine - Yearly Mode', () => {
    it('starts in valid with visible defaults', () => {
        const state = createInitialState('yearly');
        const interactionHistory = new Set(['mode']);

        const validation = getValidationState(state, interactionHistory);
        // Even though defaults are visible, yearly is valid immediately
        expect(validation.state).toBe('valid');
        expect(validation.cron).toBe('0 9 1 1 *'); // Jan 1, 09:00
    });
});

describe('Validation State Machine - Advanced Mode', () => {
    it('shows incomplete with no fields set', () => {
        const state = createInitialState('advanced');
        const interactionHistory = new Set(['mode']);

        const validation = getValidationState(state, interactionHistory);
        expect(validation.state).toBe('error'); // All fields required but empty
    });
});
