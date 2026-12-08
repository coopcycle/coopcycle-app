import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  AppState,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSelector } from 'react-redux';
import { moment } from '@/src/shared';
import { usePrimaryContentColor } from '@/src/styles/theme';
import { selectIsTimeTrackingEnabled } from '../../../redux/App/selectors';
import {
  useGetDutyStatusQuery,
  useSetDutyStatusMutation,
} from '../../../redux/api/slice';

const onDutyColor = '#2ecc71';
const offDutyColor = '#95a5a6';

const styles = StyleSheet.create({
  pill: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  dot: {
    borderRadius: 4,
    height: 8,
    marginRight: 6,
    width: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});

type Props = {
  // Rendered instead of the switch when there is nothing to show
  // (time tracking off, status still loading)
  fallback?: React.ReactNode;
};

/**
 * Time tracking: the courier's on/off duty switch. A shift counts from the
 * moment they go on duty; the server stamps the time.
 */
function DutyToggleButton({ fallback = null }: Props) {
  const { t } = useTranslation();
  const color = usePrimaryContentColor();

  const { data, refetch } = useGetDutyStatusQuery();
  const [setDutyStatus, { isLoading }] = useSetDutyStatusMutation();

  // The courier may have clocked in/out elsewhere (or been away for hours)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refetch();
      }
    });
    return () => subscription.remove();
  }, [refetch]);

  if (!data) {
    return fallback;
  }

  // Switched off on the server: still let a courier on duty clock out
  if (!data.enabled && !data.onDuty) {
    return fallback;
  }

  const onPress = () => {
    if (!data.onDuty) {
      setDutyStatus(true);
      return;
    }

    Alert.alert(
      t('GO_OFF_DUTY'),
      t('GO_OFF_DUTY_CONFIRM', {
        since: data.since ? moment(data.since).format('LT') : '',
      }),
      [
        { text: t('CANCEL'), style: 'cancel' },
        {
          text: t('GO_OFF_DUTY'),
          style: 'destructive',
          onPress: () => setDutyStatus(false),
        },
      ],
    );
  };

  const dotColor = data.onDuty ? onDutyColor : offDutyColor;

  return (
    <TouchableOpacity
      testID="courierDutyToggle"
      accessibilityRole="switch"
      accessibilityState={{ checked: data.onDuty, busy: isLoading }}
      accessibilityLabel={data.onDuty ? t('ON_DUTY') : t('OFF_DUTY')}
      disabled={isLoading}
      onPress={onPress}
      style={[styles.pill, { borderColor: color }]}>
      {isLoading ? (
        <ActivityIndicator size="small" color={color} style={{ marginRight: 6 }} />
      ) : (
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      )}
      <Text numberOfLines={1} style={[styles.label, { color }]}>
        {data.onDuty
          ? data.since
            ? t('ON_DUTY_SINCE', { time: moment(data.since).format('LT') })
            : t('ON_DUTY')
          : t('OFF_DUTY')}
      </Text>
    </TouchableOpacity>
  );
}

export default function DutyToggle({ fallback = null }: Props) {
  const isTimeTrackingEnabled = useSelector(selectIsTimeTrackingEnabled);

  // Don't even query /api/me/duty on instances without time tracking
  if (!isTimeTrackingEnabled) {
    return fallback;
  }

  return <DutyToggleButton fallback={fallback} />;
}
