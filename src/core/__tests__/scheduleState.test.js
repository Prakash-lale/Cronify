/**
 * Tests for Schedule State Management
 */

import { describe, it, expect } from 'vitest';
import {
    createInitialState,
    changeMode,
    setTimes,
    setWeekdays,
    setDates,
    setMonth,
    setDate
} from '../scheduleState.js';

describe('Schedule State - Initial State Creation', () => {
    it('creates daily mode with visible default time', () => {
        const state = createInitialState('daily');
        expect(state.mode).toBe('daily');
        expect(state.selectedTimes).toEqual(['09:00']);
        expect(state.selectedWeekdays).toEqual([]);
        expect(state.selectedDates).toEqual([]);
    });

    it('creates weekly mode with no defaults', () => {
        const state = createInitialState('weekly');
        expect(state.mode).toBe('weekly');
        expect(state.selectedTimes).toEqual([]);
        expect(state.selectedWeekdays).toEqual([]);
    });

    it('creates yearly mode with visible defaults', () => {
        const state = createInitialState('yearly');
        expect(state.mode).toBe('yearly');
        expect(state.selectedMonth).toBe(1); // January
        expect(state.selectedDate).toBe(1); // 1st
        expect(state.selectedTimes).toEqual(['09:00']);
    });

    it('creates advanced mode with no defaults', () => {
        const state = createInitialState('advanced');
        expect(state.mode).toBe('advanced');
        expect(state.minute).toBeNull();
        expect(state.hour).toBeNull();
        expect(state.selectedTimes).toEqual([]);
    });
});

describe('Schedule State - Mode Switching', () => {
    it('preserves times when switching from daily to weekly', () => {
        let state = createInitialState('daily');
        state = setTimes(state, ['09:00', '17:00']);

        const result = changeMode(state, 'weekly');
        expect(result.lossLevel).toBe('none');
        expect(result.newState.selectedTimes).toEqual(['09:00', '17:00']);
    });

    it('detects expected loss when switching from weekly to monthly', () => {
        let state = createInitialState('weekly');
        state = setWeekdays(state, [1, 2, 3, 4, 5]);

        const result = changeMode(state, 'monthly');
        expect(result.lossLevel).toBe('expected');
        expect(result.lostData.weekdays).toEqual([1, 2, 3, 4, 5]);
        expect(result.newState.selectedWeekdays).toEqual([]);
    });

    it('clears incompatible selections when switching modes', () => {
        let state = createInitialState('monthly');
        state = setDates(state, [1, 15]);

        const result = changeMode(state, 'weekly');
        expect(result.newState.selectedDates).toEqual([]);
        expect(result.lostData.dates).toEqual([1, 15]);
    });

    it('applies defaults when switching to yearly', () => {
        const state = createInitialState('daily');
        const result = changeMode(state, 'yearly');

        expect(result.newState.selectedMonth).toBe(1);
        expect(result.newState.selectedDate).toBe(1);
    });
});

describe('Schedule State - State Updates', () => {
    it('updates times', () => {
        let state = createInitialState('daily');
        state = setTimes(state, ['10:30', '14:00']);
        expect(state.selectedTimes).toEqual(['10:30', '14:00']);
    });

    it('updates weekdays', () => {
        let state = createInitialState('weekly');
        state = setWeekdays(state, [1, 3, 5]);
        expect(state.selectedWeekdays).toEqual([1, 3, 5]);
    });

    it('updates dates', () => {
        let state = createInitialState('monthly');
        state = setDates(state, [1, 15, 30]);
        expect(state.selectedDates).toEqual([1, 15, 30]);
    });

    it('updates month and date for yearly', () => {
        let state = createInitialState('yearly');
        state = setMonth(state, 6); // June
        state = setDate(state, 15);
        expect(state.selectedMonth).toBe(6);
        expect(state.selectedDate).toBe(15);
    });
});
