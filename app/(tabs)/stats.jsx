import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useAuth } from '@/context/auth-context';

const STATS_PERIOD_STORAGE_KEY = '@finance/stats/period';
const PERIODS = ['today', 'week', 'month'];

const CATEGORY_PERCENTAGES = [
  { key: 'food', label: 'Food', emoji: '🍔', percent: 31.6, color: '#F96868' },
  { key: 'health', label: 'Health', emoji: '💊', percent: 19.5, color: '#F58A97' },
  { key: 'entertainment', label: 'Entertainment', emoji: '🎮', percent: 15.4, color: '#F0D55A' },
  { key: 'utilities', label: 'Utilities', emoji: '💡', percent: 13.0, color: '#83D0C6' },
  { key: 'shopping', label: 'Shopping', emoji: '🛍️', percent: 12.4, color: '#AEB9D9' },
  { key: 'transportation', label: 'Transportation', emoji: '🚗', percent: 8.1, color: '#49C2BA' },
];

const PIE_ORDER = ['food', 'transportation', 'health', 'utilities', 'shopping', 'entertainment'];

function roundTwo(value) {
  return Number(value.toFixed(2));
}

function buildPeriodData({
  income,
  expenses,
  incomeTransactions,
  expenseTransactions,
  insights,
  overrideCategoryAmounts,
  overridePaymentMethods,
}) {
  const categories = CATEGORY_PERCENTAGES.map((item) => {
    const amount = overrideCategoryAmounts?.[item.key] ?? roundTwo((expenses * item.percent) / 100);
    return {
      ...item,
      amount,
    };
  });

  const cardAmount = overridePaymentMethods?.card ?? roundTwo(expenses * 0.806);
  const cashAmount = overridePaymentMethods?.cash ?? roundTwo(expenses - cardAmount);

  return {
    income,
    expenses,
    incomeTransactions,
    expenseTransactions,
    categories,
    paymentMethods: [
      {
        key: 'card',
        label: 'Card',
        emoji: '💳',
        amount: cardAmount,
        percent: roundTwo((cardAmount / expenses) * 100),
        color: '#7C3AED',
      },
      {
        key: 'cash',
        label: 'Cash',
        emoji: '💵',
        amount: cashAmount,
        percent: roundTwo((cashAmount / expenses) * 100),
        color: '#10B981',
      },
    ],
    insights,
  };
}

const STATS_DATA = {
  today: buildPeriodData({
    income: 120,
    expenses: 84.3,
    incomeTransactions: 1,
    expenseTransactions: 5,
    insights: [
      'Food expenses are high today. Track your grocery vs dining out ratio.',
      'Cash spending is low this period, most purchases are on card.',
      'Small daily limits can improve long-term savings consistency.',
    ],
  }),
  week: buildPeriodData({
    income: 980,
    expenses: 742.85,
    incomeTransactions: 2,
    expenseTransactions: 18,
    insights: [
      'Food expenses are high this week. Consider meal planning.',
      'Health spending is stable; keep monitoring recurring purchases.',
      'Weekend entertainment is rising compared to weekdays.',
    ],
  }),
  month: buildPeriodData({
    income: 3500,
    expenses: 2785.11,
    incomeTransactions: 1,
    expenseTransactions: 51,
    overrideCategoryAmounts: {
      food: 880.87,
      health: 542.14,
      entertainment: 428.68,
      utilities: 363.15,
      shopping: 345.32,
      transportation: 224.94,
    },
    overridePaymentMethods: {
      card: 2245.11,
      cash: 540.0,
    },
    insights: [
      'Food expenses are high. Track your grocery vs dining out ratio.',
      'Health: $542.14 (19% of total)',
      '$428.68 on entertainment this period. Many fun activities are free!',
    ],
  }),
};

function formatMoney(value) {
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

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

function polarToCartesian(cx, cy, radius, angle) {
  const rad = (Math.PI / 180) * angle;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function buildSlicePath(cx, cy, radius, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}

function PieChartBlock({ categories }) {
  const ordered = PIE_ORDER.map((key) => categories.find((item) => item.key === key)).filter(Boolean);

  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 82;

  let startAngle = -90;
  const segments = ordered.map((item) => {
    const span = (item.percent / 100) * 360;
    const endAngle = startAngle + span;
    const segment = {
      ...item,
      startAngle,
      endAngle,
      midAngle: startAngle + span / 2,
      path: buildSlicePath(cx, cy, radius, startAngle, endAngle),
    };
    startAngle = endAngle;
    return segment;
  });

  return (
    <View style={styles.pieWrap}>
      <Svg width={size} height={size}>
        {segments.map((segment) => (
          <Path key={segment.key} d={segment.path} fill={segment.color} stroke="#F8FAFC" strokeWidth={1} />
        ))}
      </Svg>

      {segments.map((segment) => {
        const point = polarToCartesian(cx, cy, radius + 28, segment.midAngle);
        return (
          <View
            key={`${segment.key}_label`}
            style={[
              styles.pieLabel,
              {
                left: point.x - 18,
                top: point.y - 10,
              },
            ]}>
            <Text style={[styles.pieLabelText, { color: segment.color }]}>{Math.round(segment.percent)}%</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function StatsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [period, setPeriod] = useState('month');

  useEffect(() => {
    let cancelled = false;

    async function loadPeriod() {
      try {
        const saved = await AsyncStorage.getItem(STATS_PERIOD_STORAGE_KEY);
        if (!cancelled && saved && PERIODS.includes(saved)) {
          setPeriod(saved);
        }
      } catch {
        // keep default
      }
    }

    loadPeriod();

    return () => {
      cancelled = true;
    };
  }, []);

  async function changePeriod(nextPeriod) {
    setPeriod(nextPeriod);
    await AsyncStorage.setItem(STATS_PERIOD_STORAGE_KEY, nextPeriod);
  }

  const data = STATS_DATA[period];

  function openCalendar() {
    router.push('/(tabs)/calendar');
  }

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
            <HeaderAction icon="calendar-outline" onPress={openCalendar} />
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
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="calendar-outline" size={20} color="#9333EA" />
            <Text style={styles.sectionTitle}>Time Period</Text>
          </View>

          <View style={styles.periodSwitch}>
            <Pressable onPress={() => changePeriod('today')} style={styles.periodButton}>
              {period === 'today' ? (
                <LinearGradient colors={['#A61FF1', '#8B24EB']} style={styles.periodButtonActive}>
                  <Text style={styles.periodLabelActive}>Today</Text>
                </LinearGradient>
              ) : (
                <Text style={styles.periodLabel}>Today</Text>
              )}
            </Pressable>
            <Pressable onPress={() => changePeriod('week')} style={styles.periodButton}>
              {period === 'week' ? (
                <LinearGradient colors={['#A61FF1', '#8B24EB']} style={styles.periodButtonActive}>
                  <Text style={styles.periodLabelActive}>Week</Text>
                </LinearGradient>
              ) : (
                <Text style={styles.periodLabel}>Week</Text>
              )}
            </Pressable>
            <Pressable onPress={() => changePeriod('month')} style={styles.periodButton}>
              {period === 'month' ? (
                <LinearGradient colors={['#A61FF1', '#8B24EB']} style={styles.periodButtonActive}>
                  <Text style={styles.periodLabelActive}>Month</Text>
                </LinearGradient>
              ) : (
                <Text style={styles.periodLabel}>Month</Text>
              )}
            </Pressable>
          </View>
        </View>

        <View style={styles.metricRow}>
          <View style={styles.metricCard}>
            <View style={styles.metricHead}>
              <Ionicons name="trending-up-outline" size={18} color="#16A34A" />
              <Text style={styles.metricIncomeLabel}>Income</Text>
            </View>
            <Text style={styles.metricIncomeValue}>{formatMoney(data.income)}</Text>
            <Text style={styles.metricMeta}>{data.incomeTransactions} transaction(s)</Text>
          </View>

          <View style={styles.metricCard}>
            <View style={styles.metricHead}>
              <Ionicons name="trending-down-outline" size={18} color="#DC2626" />
              <Text style={styles.metricExpenseLabel}>Expenses</Text>
            </View>
            <Text style={styles.metricExpenseValue}>{formatMoney(data.expenses)}</Text>
            <Text style={styles.metricMeta}>{data.expenseTransactions} transaction(s)</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Spending by Category</Text>
          <PieChartBlock categories={data.categories} />
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitleStrong}>Payment Methods</Text>

          {data.paymentMethods.map((method) => (
            <View key={method.key} style={styles.breakdownItem}>
              <View style={styles.breakdownTopRow}>
                <Text style={styles.breakdownName}>
                  {method.emoji} {method.label}
                </Text>
                <Text style={styles.breakdownValue}>
                  {formatMoney(method.amount)}{' '}
                  <Text style={styles.breakdownPercent}>({method.percent.toFixed(1)}%)</Text>
                </Text>
              </View>
              <View style={styles.breakdownTrack}>
                <View
                  style={[
                    styles.breakdownBar,
                    { width: `${method.percent}%`, backgroundColor: method.color },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitleStrong}>Category Breakdown</Text>

          {data.categories.map((item) => (
            <View key={item.key} style={styles.breakdownItem}>
              <View style={styles.breakdownTopRow}>
                <Text style={styles.breakdownName}>
                  {item.emoji} {item.label}
                </Text>
                <Text style={styles.breakdownValue}>
                  {formatMoney(item.amount)}{' '}
                  <Text style={styles.breakdownPercent}>({item.percent.toFixed(1)}%)</Text>
                </Text>
              </View>
              <View style={styles.breakdownTrack}>
                <View
                  style={[
                    styles.breakdownBar,
                    { width: `${item.percent}%`, backgroundColor: item.color },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>

        <View style={styles.insightsCard}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="chatbubble-outline" size={20} color="#D97706" />
            <Text style={styles.insightsTitle}>Spending Insights</Text>
          </View>
          <Text style={styles.insightsSubtitle}>Here&apos;s what your spending patterns tell us:</Text>

          {data.insights.map((text, index) => (
            <View key={`${index}_insight`} style={styles.insightRow}>
              <Text style={styles.insightText}>{text}</Text>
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
    paddingHorizontal: 12,
    paddingBottom: 124,
    gap: 12,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '500',
  },
  sectionTitleStrong: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '600',
  },
  periodSwitch: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 8,
  },
  periodButton: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodButtonActive: {
    width: '100%',
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodLabel: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '500',
  },
  periodLabelActive: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  metricRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  metricHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricIncomeLabel: {
    color: '#16A34A',
    fontSize: 16,
    fontWeight: '500',
  },
  metricExpenseLabel: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '500',
  },
  metricIncomeValue: {
    marginTop: 10,
    color: '#16A34A',
    fontSize: 39,
    fontWeight: '500',
  },
  metricExpenseValue: {
    marginTop: 10,
    color: '#DC2626',
    fontSize: 39,
    fontWeight: '500',
  },
  metricMeta: {
    marginTop: 6,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  pieWrap: {
    marginTop: 14,
    width: 240,
    height: 240,
    alignSelf: 'center',
    position: 'relative',
  },
  pieLabel: {
    position: 'absolute',
  },
  pieLabelText: {
    fontSize: 15,
    fontWeight: '500',
  },
  breakdownItem: {
    marginTop: 14,
  },
  breakdownTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  breakdownName: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '500',
  },
  breakdownValue: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '500',
  },
  breakdownPercent: {
    color: '#64748B',
    fontWeight: '500',
  },
  breakdownTrack: {
    marginTop: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  breakdownBar: {
    height: '100%',
    borderRadius: 999,
  },
  insightsCard: {
    borderWidth: 1,
    borderColor: '#FCD34D',
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    padding: 14,
    marginBottom: 4,
  },
  insightsTitle: {
    color: '#B45309',
    fontSize: 16,
    fontWeight: '500',
  },
  insightsSubtitle: {
    marginTop: 8,
    color: '#B45309',
    fontSize: 15,
    fontWeight: '500',
  },
  insightRow: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  insightText: {
    color: '#334155',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '500',
  },
  pressedButton: {
    opacity: 0.86,
  },
});
