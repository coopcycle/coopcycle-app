import React from 'react';
import { Alert, AppState, Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { useSelector } from 'react-redux';

import DutyToggle from '../DutyToggle';
import {
  useGetDutyStatusQuery,
  useSetDutyStatusMutation,
} from '../../../../redux/api/slice';

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: jest.fn(),
}));

jest.mock('../../../../redux/api/slice', () => ({
  useGetDutyStatusQuery: jest.fn(),
  useSetDutyStatusMutation: jest.fn(),
}));

jest.mock('@/src/styles/theme', () => ({
  usePrimaryContentColor: () => '#ffffff',
}));

describe('DutyToggle', () => {
  const setDutyStatus = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .spyOn(AppState, 'addEventListener')
      .mockReturnValue({ remove: jest.fn() });
    useSetDutyStatusMutation.mockReturnValue([setDutyStatus, { isLoading: false }]);
  });

  it('renders nothing and does not query when time tracking is off', () => {
    useSelector.mockReturnValue(false);

    const { queryByTestId } = render(<DutyToggle />);

    expect(queryByTestId('courierDutyToggle')).toBeNull();
    expect(useGetDutyStatusQuery).not.toHaveBeenCalled();
  });

  it('shows the fallback title when time tracking is off or loading', () => {
    useSelector.mockReturnValue(false);
    const fallback = <Text>Courier</Text>;

    const off = render(<DutyToggle fallback={fallback} />);
    expect(off.getByText('Courier')).toBeTruthy();
    expect(off.queryByTestId('courierDutyToggle')).toBeNull();

    useSelector.mockReturnValue(true);
    useGetDutyStatusQuery.mockReturnValue({ data: undefined, refetch: jest.fn() });

    const loading = render(<DutyToggle fallback={fallback} />);
    expect(loading.getByText('Courier')).toBeTruthy();
    expect(loading.queryByTestId('courierDutyToggle')).toBeNull();
  });

  it('goes on duty in one tap', () => {
    useSelector.mockReturnValue(true);
    useGetDutyStatusQuery.mockReturnValue({
      data: { enabled: true, onDuty: false, since: null, currentShift: null },
      refetch: jest.fn(),
    });

    const { getByTestId, getByText } = render(<DutyToggle />);

    expect(getByText('Off duty')).toBeTruthy();
    fireEvent.press(getByTestId('courierDutyToggle'));
    expect(setDutyStatus).toHaveBeenCalledWith(true);
  });

  it('asks for confirmation before going off duty', () => {
    useSelector.mockReturnValue(true);
    useGetDutyStatusQuery.mockReturnValue({
      data: {
        enabled: true,
        onDuty: true,
        since: '2026-12-08T10:58:00+01:00',
        currentShift: null,
      },
      refetch: jest.fn(),
    });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByTestId } = render(<DutyToggle />);
    fireEvent.press(getByTestId('courierDutyToggle'));

    expect(setDutyStatus).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalled();

    // Confirm
    const buttons = alert.mock.calls[0][2];
    buttons.find(b => b.style === 'destructive').onPress();
    expect(setDutyStatus).toHaveBeenCalledWith(false);
  });

  it('lets a courier still on duty clock out after the setting was switched off', () => {
    useSelector.mockReturnValue(true);
    useGetDutyStatusQuery.mockReturnValue({
      data: { enabled: false, onDuty: true, since: null, currentShift: null },
      refetch: jest.fn(),
    });

    const { getByTestId } = render(<DutyToggle />);

    expect(getByTestId('courierDutyToggle')).toBeTruthy();
  });

  it('hides once the setting is off and the courier is off duty', () => {
    useSelector.mockReturnValue(true);
    useGetDutyStatusQuery.mockReturnValue({
      data: { enabled: false, onDuty: false, since: null, currentShift: null },
      refetch: jest.fn(),
    });

    const { queryByTestId } = render(<DutyToggle />);

    expect(queryByTestId('courierDutyToggle')).toBeNull();
  });
});
