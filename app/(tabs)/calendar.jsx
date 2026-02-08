import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { calendarMonths } from '@/data/mock-data';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function HeaderAction({ icon, onPress, active }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.headerIconButton,
        active && styles.headerIconButtonActive,
        pressed && styles.pressedButton,
      ]}>
      <Ionicons name={icon} size={22} color="#EEF2FF" />
    </Pressable>
  );
}

function formatMoney(amount) {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function buildCalendarGrid(month) {
  const offset = month.startsOn;
  const totalSlots = Math.ceil((offset + month.daysInMonth) / 7) * 7;
  const cells = Array.from({ length: totalSlots }).map((_, index) => {
    const day = index - offset + 1;

    if (day < 1 || day > month.daysInMonth) {
      return null;
    }

    return day;
  });

  const weeks = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }

  return weeks;
}

export default function CalendarScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [monthIndex, setMonthIndex] = useState(1);

  const currentMonth = calendarMonths[monthIndex];
  const weeks = useMemo(() => buildCalendarGrid(currentMonth), [currentMonth]);

  function openSettings() {
    router.push('/(tabs)/settings');
  }

  function openCards() {
    router.push('/(tabs)/cards');
  }

  function openNotifications() {
    router.push('/(tabs)/notifications');
  }

  function openAssistant() {
    router.push('/(tabs)/assistant');
  }

  function onCurrentCalendarPress() {
    Alert.alert('Calendar', 'You are already on the calendar page.');
  }

  function goToPreviousMonth() {
    setMonthIndex((prev) => (prev - 1 + calendarMonths.length) % calendarMonths.length);
  }

  function goToNextMonth() {
    setMonthIndex((prev) => (prev + 1) % calendarMonths.length);
  }

  function onPressDay(day) {
    const value = currentMonth.amounts[day];

    if (!value) {
      Alert.alert(`${currentMonth.label} • ${day}`, 'No transactions on this day.');
      return;
    }

    Alert.alert(
      `${currentMonth.label} • ${day}`,
      `Expenses: ${formatMoney(value.amount)}\nTransactions: ${value.dots}`
    );
  }

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={['#9D1AE8', '#2563EB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.headerGradient, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Hi, {user?.fullName ?? 'Demo User'}!</Text>
            <Text style={styles.tagline}>Track your money wisely</Text>
          </View>

          <View style={styles.headerActions}>
            <HeaderAction icon="calendar-outline" onPress={onCurrentCalendarPress} active />
            <HeaderAction icon="settings-outline" onPress={openSettings} />
            <HeaderAction icon="card-outline" onPress={openCards} />
            <HeaderAction icon="notifications-outline" onPress={openNotifications} />
            <HeaderAction icon="sparkles-outline" onPress={openAssistant} />
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <View style={styles.monthSummaryCard}>
          <View style={styles.monthHeaderRow}>
            <Pressable onPress={goToPreviousMonth} style={styles.monthArrow}>
              <Ionicons name="chevron-back" size={26} color="#111827" />
            </Pressable>

            <View style={styles.monthTitleWrap}>
              <View style={styles.monthTitleRow}>
                <Ionicons name="calendar-outline" size={20} color="#7E22CE" />
                <Text style={styles.monthTitle}>{currentMonth.label}</Text>
              </View>
              <Text style={styles.monthSubTitle}>{currentMonth.transactions} transactions</Text>
            </View>

            <Pressable onPress={goToNextMonth} style={styles.monthArrow}>
              <Ionicons name="chevron-forward" size={26} color="#111827" />
            </Pressable>
          </View>

          <View style={styles.monthMetricsRow}>
            <View style={[styles.monthMetricCard, styles.incomeCard]}>
              <Text style={styles.incomeLabel}>Income</Text>
              <Text style={styles.incomeValue}>{formatMoney(currentMonth.income)}</Text>
            </View>
            <View style={[styles.monthMetricCard, styles.expenseCard]}>
              <Text style={styles.expenseLabel}>Expenses</Text>
              <Text style={styles.expenseValue}>{formatMoney(currentMonth.expenses)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.calendarCard}>
          <View style={styles.weekdayRow}>
            {WEEKDAY_LABELS.map((label) => (
              <Text key={label} style={styles.weekdayText}>
                {label}
              </Text>
            ))}
          </View>

          {weeks.map((week, rowIndex) => (
            <View key={`week_${rowIndex}`} style={styles.weekRow}>
              {week.map((day, cellIndex) => {
                if (!day) {
                  return <View key={`empty_${rowIndex}_${cellIndex}`} style={[styles.dayCell, styles.emptyDay]} />;
                }

                const entry = currentMonth.amounts[day];
                const isHighlighted = day === currentMonth.highlightedDay;
                const dots = entry ? '•'.repeat(entry.dots) : '';

                return (
                  <Pressable
                    key={`day_${day}`}
                    onPress={() => onPressDay(day)}
                    style={({ pressed }) => [
                      styles.dayCell,
                      entry ? styles.dayCellWithData : styles.dayCellWithoutData,
                      isHighlighted && styles.highlightedDayCell,
                      pressed && styles.pressedButton,
                    ]}>
                    <Text style={[styles.dayNumber, isHighlighted && styles.highlightedDayNumber]}>{day}</Text>

                    {entry ? (
                      <View style={styles.dayCenterData}>
                        <Text style={styles.dayDots}>{dots}</Text>
                        <Text style={styles.dayAmount}>${entry.amount}</Text>
                      </View>
                    ) : (
                      <View />
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#EDEFF5',
  },
  headerGradient: {
    paddingHorizontal: 16,
    paddingBottom: 72,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  greeting: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 25,
  },
  tagline: {
    marginTop: 6,
    color: '#E0E7FF',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 18,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 6,
    paddingTop: 4,
    justifyContent: 'flex-end',
  },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  scroll: {
    flex: 1,
    marginTop: -40,
  },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 124,
    gap: 14,
  },
  monthSummaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  monthHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  monthArrow: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  monthTitleWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '500',
  },
  monthSubTitle: {
    marginTop: 4,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  monthMetricsRow: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
  },
  monthMetricCard: {
    flex: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 16,
  },
  incomeCard: {
    backgroundColor: '#EAF7EF',
  },
  expenseCard: {
    backgroundColor: '#FCEEF1',
  },
  incomeLabel: {
    color: '#16A34A',
    fontSize: 13,
    fontWeight: '500',
  },
  expenseLabel: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '500',
  },
  incomeValue: {
    marginTop: 6,
    color: '#15803D',
    fontSize: 31,
    fontWeight: '500',
  },
  expenseValue: {
    marginTop: 6,
    color: '#DC2626',
    fontSize: 31,
    fontWeight: '500',
  },
  calendarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: 8,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  weekRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  dayCell: {
    flex: 1,
    minHeight: 92,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 6,
    justifyContent: 'space-between',
  },
  emptyDay: {
    backgroundColor: '#FFFFFF',
    borderColor: 'transparent',
  },
  dayCellWithoutData: {
    backgroundColor: '#F8FAFC',
  },
  dayCellWithData: {
    backgroundColor: '#FFFFFF',
  },
  highlightedDayCell: {
    borderColor: '#D8B4FE',
    backgroundColor: '#FAF5FF',
  },
  dayNumber: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '500',
  },
  highlightedDayNumber: {
    color: '#7E22CE',
  },
  dayCenterData: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 18,
  },
  dayDots: {
    color: '#DC2626',
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '700',
  },
  dayAmount: {
    marginTop: 2,
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '500',
  },
  pressedButton: {
    opacity: 0.84,
  },
});
