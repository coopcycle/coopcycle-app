import { formatMinutes, groupSessionsByDay } from '../utils';

describe('formatMinutes', () => {
  it('formats durations', () => {
    expect(formatMinutes(0)).toEqual('0 min');
    expect(formatMinutes(45)).toEqual('45 min');
    expect(formatMinutes(60)).toEqual('1h00');
    expect(formatMinutes(508)).toEqual('8h28');
    expect(formatMinutes(-3)).toEqual('0 min');
  });
});

describe('groupSessionsByDay', () => {
  const session = (startedAt: string, endedAt: string | null) => ({
    startedAt,
    endedAt,
    workedMinutes: 0,
    shift: null,
    activity: null,
  });

  it('groups by start day, keeping the order', () => {
    const groups = groupSessionsByDay([
      session('2026-07-14T14:00:00+02:00', null),
      session('2026-07-14T08:30:00+02:00', '2026-07-14T12:00:00+02:00'),
      session('2026-07-13T08:52:00+02:00', '2026-07-13T17:20:00+02:00'),
    ]);

    expect(groups.map(g => g.day)).toEqual(['2026-07-14', '2026-07-13']);
    expect(groups[0].data.map(s => s.startedAt)).toEqual([
      '2026-07-14T14:00:00+02:00',
      '2026-07-14T08:30:00+02:00',
    ]);
  });

  it('returns nothing for no sessions', () => {
    expect(groupSessionsByDay([])).toEqual([]);
  });
});
