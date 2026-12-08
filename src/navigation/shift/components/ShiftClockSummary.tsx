import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { moment } from '@/src/shared';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { Shift, TimeTrackingEntry } from '../../../redux/api/types';
import { selectUser } from '../../../redux/App/selectors';

type Props = {
  shift: Shift;
  entry?: TimeTrackingEntry;
};

/**
 * Time tracking: the courier's clock-in/out for a shift, and whether a
 * dispatcher validated their hours.
 */
export default function ShiftClockSummary({ shift, entry }: Props) {
  const { t } = useTranslation();
  const user = useSelector(selectUser);

  const validated = shift.assignments.find(
    a => a.user.username === user?.username,
  )?.adjustment?.validatedAt;

  if (!entry || entry.status === 'upcoming') {
    return null;
  }

  return (
    <VStack className="items-end" testID={`shiftClock:${shift['@id']}`}>
      <Text size="sm" className="text-secondary-500">
        {entry.clockIn
          ? t('SHIFT_CLOCKED', {
              start: moment(entry.clockIn).format('LT'),
              end: entry.clockOut ? moment(entry.clockOut).format('LT') : '…',
            })
          : t('SHIFT_NOT_CLOCKED')}
      </Text>
      {validated ? (
        <Text size="sm" className="text-success-600">
          ✓ {t('SHIFT_TIME_VALIDATED')}
        </Text>
      ) : null}
    </VStack>
  );
}
