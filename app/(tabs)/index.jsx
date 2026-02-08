import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import {
  activeGoals,
  financeSummary,
  quickInsight,
  recentTransactions,
  spendingBehavior,
} from '@/data/mock-data';

function formatMoney(amount) {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function HeaderAction({ icon, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.headerIconButton, pressed && styles.pressedButton]}>
      <Ionicons name={icon} size={22} color="#EEF2FF" />
    </Pressable>
  );
}

export default function HomeScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();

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

  function openAddTransaction() {
    router.push('/(tabs)/add');
  }

  function openGoalsScreen() {
    router.push('/(tabs)/goals');
  }

  function openListScreen() {
    router.push('/(tabs)/list');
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
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <Ionicons name="wallet-outline" size={24} color="#4B5563" />
            <Text style={styles.balanceLabel}>Current Balance</Text>
          </View>
          <Text style={styles.balanceValue}>{formatMoney(financeSummary.currentBalance)}</Text>

          <View style={styles.incomeExpenseRow}>
            <Pressable
              onPress={openAddTransaction}
              style={({ pressed }) => [styles.metricCard, styles.incomeCard, pressed && styles.pressedButton]}>
              <View style={styles.metricTitleRow}>
                <Ionicons name="trending-up-outline" size={18} color="#16A34A" />
                <Text style={styles.incomeText}>Income</Text>
              </View>
              <Text style={[styles.metricValue, styles.incomeAmount]}>{formatMoney(financeSummary.income)}</Text>
            </Pressable>

            <Pressable
              onPress={openAddTransaction}
              style={({ pressed }) => [styles.metricCard, styles.expenseCard, pressed && styles.pressedButton]}>
              <View style={styles.metricTitleRow}>
                <Ionicons name="trending-down-outline" size={18} color="#DC2626" />
                <Text style={styles.expenseText}>Expenses</Text>
              </View>
              <Text style={[styles.metricValue, styles.expenseAmount]}>{formatMoney(financeSummary.expenses)}</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={openGoalsScreen}
          style={({ pressed }) => [styles.tipCard, pressed && styles.pressedButton]}>
          <Ionicons name="alert-circle-outline" size={24} color="#9333EA" />
          <Text style={styles.tipText}>🎉 {quickInsight.title}</Text>
        </Pressable>

        <Pressable
          onPress={openAddTransaction}
          style={({ pressed }) => [styles.behaviorCard, pressed && styles.pressedButton]}>
          <View style={styles.behaviorTitleRow}>
            <Ionicons name="sparkles-outline" size={22} color="#4F46E5" />
            <Text style={styles.behaviorTitle}>{spendingBehavior.title}</Text>
          </View>
          <Text style={styles.behaviorText}>{spendingBehavior.subtitle}</Text>
        </Pressable>

        <Pressable
          onPress={openGoalsScreen}
          style={({ pressed }) => [styles.sectionCard, pressed && styles.pressedButton]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderLeft}>
              <Ionicons name="locate-outline" size={24} color="#9333EA" />
              <Text style={styles.sectionTitle}>Active Goals</Text>
            </View>
            <Text style={styles.sectionMeta}>{activeGoals.length} goals</Text>
          </View>

          {activeGoals.map((goal) => {
            const progress = Math.round((goal.saved / goal.target) * 100);

            return (
              <View key={goal.id} style={styles.goalBlock}>
                <View style={styles.goalHeader}>
                  <Text style={styles.goalName}>{goal.title}</Text>
                  <Text style={styles.goalAmount}>
                    {formatMoney(goal.saved)} / {formatMoney(goal.target)}
                  </Text>
                </View>

                <View style={styles.progressTrack}>
                  <LinearGradient
                    colors={['#A61FF1', '#2563EB']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.progressBar, { width: `${progress}%` }]}
                  />
                </View>
                <Text style={styles.progressText}>{progress}% complete</Text>
              </View>
            );
          })}
        </Pressable>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Transactions</Text>
            <Pressable onPress={openListScreen}>
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>

          {recentTransactions.slice(0, 4).map((item) => {
            const isIncome = item.amount > 0;

            return (
              <Pressable
                key={item.id}
                onPress={() =>
                  Alert.alert(item.title, `${item.category} • ${item.payment}\nAmount: ${formatMoney(item.amount)}`)
                }
                style={({ pressed }) => [styles.transactionRow, pressed && styles.pressedButton]}>
                <View style={styles.transactionAvatar}>
                  <Text style={styles.transactionEmoji}>{item.emoji}</Text>
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionTitle}>{item.title}</Text>
                  <Text style={styles.transactionMeta}>
                    {item.category} • {item.payment}
                  </Text>
                </View>
                <Text style={[styles.transactionAmount, isIncome ? styles.amountIncome : styles.amountExpense]}>
                  {isIncome ? '+' : '-'}
                  {formatMoney(Math.abs(item.amount))}
                </Text>
              </Pressable>
            );
          })}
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
  scroll: {
    flex: 1,
    marginTop: -40,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    gap: 14,
  },
  balanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 6,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  balanceLabel: {
    fontSize: 15,
    color: '#334155',
    fontWeight: '500',
  },
  balanceValue: {
    marginTop: 14,
    fontSize: 22,
    color: '#0F172A',
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  incomeExpenseRow: {
    marginTop: 20,
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
  },
  incomeCard: {
    backgroundColor: '#EAF7EF',
  },
  expenseCard: {
    backgroundColor: '#FCEEF1',
  },
  metricTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  incomeText: {
    color: '#16A34A',
    fontSize: 16,
    fontWeight: '500',
  },
  expenseText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '500',
  },
  metricValue: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '600',
  },
  incomeAmount: {
    color: '#15803D',
  },
  expenseAmount: {
    color: '#DC2626',
  },
  tipCard: {
    backgroundColor: '#EEF2FF',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  tipText: {
    flex: 1,
    color: '#1E3A8A',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  behaviorCard: {
    backgroundColor: '#EEF2FF',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  behaviorTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  behaviorTitle: {
    color: '#4F46E5',
    fontSize: 16,
    fontWeight: '500',
  },
  behaviorText: {
    marginTop: 8,
    color: '#1E3A8A',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionMeta: {
    color: '#64748B',
    fontSize: 15,
    fontWeight: '500',
  },
  seeAll: {
    color: '#4F46E5',
    fontSize: 14,
    fontWeight: '600',
  },
  goalBlock: {
    marginTop: 14,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  goalName: {
    fontSize: 16,
    color: '#0F172A',
    fontWeight: '500',
  },
  goalAmount: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  progressTrack: {
    marginTop: 10,
    width: '100%',
    height: 14,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 999,
  },
  progressText: {
    marginTop: 8,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  transactionAvatar: {
    width: 50,
    height: 50,
    borderRadius: 999,
    backgroundColor: '#FCE7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionEmoji: {
    fontSize: 22,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '500',
  },
  transactionMeta: {
    marginTop: 2,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  transactionAmount: {
    fontSize: 15,
    fontWeight: '600',
  },
  amountIncome: {
    color: '#16A34A',
  },
  amountExpense: {
    color: '#DC2626',
  },
  pressedButton: {
    opacity: 0.84,
  },
});
