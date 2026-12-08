import { selectIsTimeTrackingEnabled } from '../selectors';

const stateFor = (roles, settings) => ({
  app: {
    user: {
      username: 'sarah',
      email: 'sarah@example.org',
      token: 'a-token',
      roles,
      enabled: true,
      guest: false,
    },
    settings,
  },
});

describe('selectIsTimeTrackingEnabled', () => {
  it('is on for a courier when shift planning and time tracking are enabled', () => {
    expect(
      selectIsTimeTrackingEnabled(
        stateFor(['ROLE_USER', 'ROLE_COURIER'], {
          shift_planning_enabled: true,
          shift_time_tracking_enabled: true,
        }),
      ),
    ).toBe(true);
  });

  it('is off on an older server that does not send the setting', () => {
    expect(
      selectIsTimeTrackingEnabled(
        stateFor(['ROLE_USER', 'ROLE_COURIER'], { shift_planning_enabled: true }),
      ),
    ).toBe(false);
  });

  it('is off when shift planning is disabled', () => {
    expect(
      selectIsTimeTrackingEnabled(
        stateFor(['ROLE_USER', 'ROLE_COURIER'], {
          shift_planning_enabled: false,
          shift_time_tracking_enabled: true,
        }),
      ),
    ).toBe(false);
  });

  it('is off for a user who is not a courier', () => {
    expect(
      selectIsTimeTrackingEnabled(
        stateFor(['ROLE_USER', 'ROLE_DISPATCHER'], {
          shift_planning_enabled: true,
          shift_time_tracking_enabled: true,
        }),
      ),
    ).toBe(false);
  });
});
