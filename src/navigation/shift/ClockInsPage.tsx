import React from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  RefreshControl,
  SectionList,
  View,
} from 'react-native';
import { moment } from '@/src/shared';
import { Box } from '@/components/ui/box';
import { Heading } from '@/components/ui/heading';
import { HStack } from '@/components/ui/hstack';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import ItemSeparator from '../../components/ItemSeparator';
import {
  useGetMyTimeTrackingQuery,
  useGetShiftActivitiesQuery,
} from '../../redux/api/slice';
import { DutySession, ShiftActivity } from '../../redux/api/types';
import { selectShiftSelectedWeek } from '../../redux/Shift/selectors';
import WeekSelectHeader from './components/WeekSelectHeader';
import {
  formatMinutes,
  getActivityColor,
  getActivityLabel,
  getWeekRange,
  groupSessionsByDay,
} from './utils';

function SessionRow({
  session,
  activities,
}: {
  session: DutySession;
  activities: ShiftActivity[];
}) {
  const { t } = useTranslation();
  const isOpen = !session.endedAt;

  return (
    <Box className="px-3 py-3" testID={`clockIn:${session.startedAt}`}>
      <HStack className="justify-between items-center">
        <VStack className="flex-1" space="xs">
          <Text className="font-bold">
            {moment(session.startedAt).format('LT')} →{' '}
            {isOpen ? '…' : moment(session.endedAt).format('LT')}
          </Text>
          <HStack className="items-center" space="xs">
            {session.activity ? (
              <>
                <Box
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor:
                      getActivityColor(activities, session.activity) ||
                      '#999999',
                  }}
                />
                <Text size="sm" className="text-secondary-500">
                  {getActivityLabel(activities, session.activity)}
                </Text>
              </>
            ) : (
              <Text size="sm" className="text-secondary-500">
                {t('CLOCK_IN_OUTSIDE_SHIFT')}
              </Text>
            )}
          </HStack>
        </VStack>
        <VStack className="items-end">
          <Text>{formatMinutes(session.workedMinutes)}</Text>
          {isOpen ? (
            <Text size="sm" className="text-success-600">
              {t('CLOCK_IN_IN_PROGRESS')}
            </Text>
          ) : null}
        </VStack>
      </HStack>
    </Box>
  );
}

/**
 * Time tracking: the courier's own clock-ins/outs (duty sessions) for the
 * selected week, including the ones outside any shift.
 */
export default function ClockInsPage() {
  const { t } = useTranslation();
  const selectedWeek = useSelector(selectShiftSelectedWeek);
  const range = getWeekRange(selectedWeek);

  const { data: activities = [] } = useGetShiftActivitiesQuery();
  const { data, isLoading, isFetching, refetch } = useGetMyTimeTrackingQuery(
    range.after,
    // An open session's duration grows: don't show a stale cached one
    { refetchOnMountOrArgChange: true },
  );

  const sessions = data?.sessions ?? [];
  const totalMinutes = sessions.reduce((sum, s) => sum + s.workedMinutes, 0);
  const sections = groupSessionsByDay(sessions).map(({ day, data }) => ({
    title: day,
    data,
  }));

  return (
    <View style={{ flex: 1 }}>
      <WeekSelectHeader />
      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <SectionList
          contentContainerStyle={
            sections.length === 0
              ? { flex: 1, justifyContent: 'center' }
              : undefined
          }
          refreshControl={
            <RefreshControl refreshing={isFetching} onRefresh={refetch} />
          }
          sections={sections}
          keyExtractor={item => item.startedAt}
          ListHeaderComponent={
            sessions.length > 0 ? (
              <Box className="px-3 py-3 bg-background-50">
                <Text className="font-bold" testID="clockInsWeekTotal">
                  {t('CLOCK_INS_WEEK_TOTAL', {
                    total: formatMinutes(totalMinutes),
                  })}
                </Text>
              </Box>
            ) : null
          }
          renderItem={({ item }) => (
            <SessionRow session={item} activities={activities} />
          )}
          renderSectionHeader={({ section: { title } }) => (
            <Heading size="sm" className="p-2">
              {moment(title).format('dddd LL')}
            </Heading>
          )}
          ItemSeparatorComponent={ItemSeparator}
          ListEmptyComponent={
            <Text className="text-center">{t('NO_CLOCK_INS_THIS_WEEK')}</Text>
          }
        />
      )}
    </View>
  );
}
