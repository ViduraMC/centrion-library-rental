import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { describeDueDate } from '../src/utils/format';

describe('describeDueDate', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 14, 18, 0) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [new Date(2026, 11, 28, 9, 0), 'Due in 14 days'],
    [new Date(2026, 11, 15, 0, 30), 'Due tomorrow'],
    // Still on time in the evening of the due day, whatever the hour of the checkout was.
    [new Date(2026, 11, 14, 9, 0), 'Due today'],
    [new Date(2026, 11, 13, 23, 0), '1 day overdue'],
  ])('describes %s', (dueDate, text) => {
    expect(describeDueDate({ status: 'active', dueDate: dueDate.toISOString() })).toBe(text);
  });

  it('does not call a returned rental overdue', () => {
    const dueDate = new Date(2026, 11, 1).toISOString();
    expect(describeDueDate({ status: 'returned', dueDate })).toBe('All copies returned');
  });
});
