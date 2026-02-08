import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';

const GOALS_STORAGE_KEY = '@finance/goals';

const INITIAL_GOALS_STATE = {
  active: [
    {
      id: 'goal_active_1',
      title: 'Emergency Fund',
      saved: 2800,
      target: 5000,
      daysLeft: 174,
    },
    {
      id: 'goal_active_2',
      title: 'Vacation Trip',
      saved: 850,
      target: 2000,
      daysLeft: 127,
    },
  ],
  completed: [
    {
      id: 'goal_done_1',
      title: 'New Laptop',
      saved: 1500,
      subtitle: '🎉 Goal Achieved!',
    },
  ],
};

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

export default function GoalsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [activeGoals, setActiveGoals] = useState([]);
  const [completedGoals, setCompletedGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalDays, setNewGoalDays] = useState('');

  const [showSavingsModal, setShowSavingsModal] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState('');
  const [savingsAmount, setSavingsAmount] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function bootstrapGoals() {
      try {
        const raw = await AsyncStorage.getItem(GOALS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;

        if (cancelled) {
          return;
        }

        if (parsed?.active && parsed?.completed) {
          setActiveGoals(Array.isArray(parsed.active) ? parsed.active : []);
          setCompletedGoals(Array.isArray(parsed.completed) ? parsed.completed : []);
        } else {
          setActiveGoals(INITIAL_GOALS_STATE.active);
          setCompletedGoals(INITIAL_GOALS_STATE.completed);
          await AsyncStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(INITIAL_GOALS_STATE));
        }
      } catch {
        if (!cancelled) {
          setActiveGoals(INITIAL_GOALS_STATE.active);
          setCompletedGoals(INITIAL_GOALS_STATE.completed);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    bootstrapGoals();

    return () => {
      cancelled = true;
    };
  }, []);

  async function persistGoals(nextActive, nextCompleted) {
    setActiveGoals(nextActive);
    setCompletedGoals(nextCompleted);
    await AsyncStorage.setItem(
      GOALS_STORAGE_KEY,
      JSON.stringify({
        active: nextActive,
        completed: nextCompleted,
      })
    );
  }

  const stats = useMemo(() => {
    return {
      activeCount: activeGoals.length,
      completedCount: completedGoals.length,
    };
  }, [activeGoals.length, completedGoals.length]);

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

  function resetCreateForm() {
    setNewGoalTitle('');
    setNewGoalTarget('');
    setNewGoalDays('');
  }

  function openCreateGoalModal() {
    setShowCreateModal(true);
  }

  function closeCreateGoalModal() {
    setShowCreateModal(false);
    resetCreateForm();
  }

  async function handleCreateGoal() {
    const title = newGoalTitle.trim();
    const target = Number(newGoalTarget.replace(',', '.'));
    const daysLeft = Number(newGoalDays);

    if (title.length < 2) {
      Alert.alert('Validation', 'Please enter a goal title.');
      return;
    }

    if (!Number.isFinite(target) || target <= 0) {
      Alert.alert('Validation', 'Target amount must be greater than 0.');
      return;
    }

    if (!Number.isFinite(daysLeft) || daysLeft <= 0) {
      Alert.alert('Validation', 'Days left must be greater than 0.');
      return;
    }

    const nextGoal = {
      id: `goal_${Date.now()}`,
      title,
      saved: 0,
      target,
      daysLeft,
    };

    const nextActive = [nextGoal, ...activeGoals];
    await persistGoals(nextActive, completedGoals);
    closeCreateGoalModal();
  }

  function openSavingsModal(goalId) {
    setSelectedGoalId(goalId);
    setSavingsAmount('');
    setShowSavingsModal(true);
  }

  function closeSavingsModal() {
    setShowSavingsModal(false);
    setSelectedGoalId('');
    setSavingsAmount('');
  }

  async function handleAddSavings() {
    const amount = Number(savingsAmount.replace(',', '.'));

    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Validation', 'Savings amount must be greater than 0.');
      return;
    }

    const targetGoal = activeGoals.find((item) => item.id === selectedGoalId);
    if (!targetGoal) {
      closeSavingsModal();
      return;
    }

    const updatedSaved = Number((targetGoal.saved + amount).toFixed(2));

    let nextActive = activeGoals.map((item) =>
      item.id === selectedGoalId ? { ...item, saved: updatedSaved } : item
    );
    let nextCompleted = [...completedGoals];

    if (updatedSaved >= targetGoal.target) {
      nextActive = nextActive.filter((item) => item.id !== selectedGoalId);
      nextCompleted = [
        {
          id: `done_${selectedGoalId}`,
          title: targetGoal.title,
          saved: targetGoal.target,
          subtitle: '🎉 Goal Achieved!',
        },
        ...nextCompleted,
      ];
    }

    await persistGoals(nextActive, nextCompleted);
    closeSavingsModal();
  }

  async function deleteActiveGoal(goalId) {
    const nextActive = activeGoals.filter((item) => item.id !== goalId);
    await persistGoals(nextActive, completedGoals);
  }

  async function deleteCompletedGoal(goalId) {
    const nextCompleted = completedGoals.filter((item) => item.id !== goalId);
    await persistGoals(activeGoals, nextCompleted);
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
        <LinearGradient
          colors={['#9D1AE8', '#2563EB']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.heroCard}>
          <View style={styles.heroHeaderRow}>
            <View>
              <Text style={styles.heroTitle}>Financial Goals</Text>
              <Text style={styles.heroSubtitle}>Track your savings progress</Text>
            </View>

            <Pressable onPress={openCreateGoalModal} style={({ pressed }) => [styles.heroAddButton, pressed && styles.pressedButton]}>
              <Ionicons name="add" size={28} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={styles.heroStatsRow}>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{stats.activeCount}</Text>
              <Text style={styles.heroStatLabel}>Active Goals</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{stats.completedCount}</Text>
              <Text style={styles.heroStatLabel}>Completed</Text>
            </View>
          </View>
        </LinearGradient>

        <Text style={styles.sectionLabel}>Active Goals</Text>

        {loading ? (
          <View style={styles.goalCard}>
            <Text style={styles.loadingText}>Loading goals...</Text>
          </View>
        ) : activeGoals.length === 0 ? (
          <View style={styles.goalCard}>
            <Text style={styles.emptyText}>No active goals yet. Tap + to create one.</Text>
          </View>
        ) : (
          activeGoals.map((goal) => {
            const progress = Math.min(Math.round((goal.saved / goal.target) * 100), 100);
            const remaining = Math.max(goal.target - goal.saved, 0);

            return (
              <View key={goal.id} style={styles.goalCard}>
                <View style={styles.goalTopRow}>
                  <View style={styles.goalLeft}>
                    <View style={styles.goalIconWrap}>
                      <Ionicons name="locate-outline" size={22} color="#9333EA" />
                    </View>
                    <View>
                      <Text style={styles.goalName}>{goal.title}</Text>
                      <Text style={styles.goalDays}>{goal.daysLeft} days left</Text>
                    </View>
                  </View>

                  <Pressable onPress={() => deleteActiveGoal(goal.id)} style={({ pressed }) => [styles.iconButton, pressed && styles.pressedButton]}>
                    <Ionicons name="trash-outline" size={20} color="#94A3B8" />
                  </Pressable>
                </View>

                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>Progress</Text>
                  <Text style={styles.progressAmount}>
                    <Text style={styles.progressAmountPrimary}>{formatMoney(goal.saved)}</Text> /{' '}
                    {formatMoney(goal.target)}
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

                <Text style={styles.remainingText}>{formatMoney(remaining)} remaining</Text>

                <Pressable
                  onPress={() => openSavingsModal(goal.id)}
                  style={({ pressed }) => [styles.addSavingsButton, pressed && styles.pressedButton]}>
                  <Ionicons name="wallet-outline" size={18} color="#9333EA" />
                  <Text style={styles.addSavingsText}>Add Savings</Text>
                </Pressable>
              </View>
            );
          })
        )}

        <Text style={styles.sectionLabel}>Completed Goals</Text>

        {completedGoals.length === 0 ? (
          <View style={styles.completedCard}>
            <Text style={styles.emptyText}>No completed goals yet.</Text>
          </View>
        ) : (
          completedGoals.map((goal) => (
            <View key={goal.id} style={styles.completedCard}>
              <View style={styles.goalTopRow}>
                <View style={styles.goalLeft}>
                  <View style={styles.completedIconWrap}>
                    <Ionicons name="trending-up-outline" size={24} color="#16A34A" />
                  </View>
                  <View>
                    <Text style={styles.goalName}>{goal.title}</Text>
                    <Text style={styles.completedSubtitle}>{goal.subtitle}</Text>
                    <Text style={styles.completedSaved}>{formatMoney(goal.saved)} saved</Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => deleteCompletedGoal(goal.id)}
                  style={({ pressed }) => [styles.iconButton, pressed && styles.pressedButton]}>
                  <Ionicons name="trash-outline" size={20} color="#94A3B8" />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showCreateModal} transparent animationType="fade" onRequestClose={closeCreateGoalModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Goal</Text>
              <Pressable onPress={closeCreateGoalModal}>
                <Ionicons name="close" size={22} color="#334155" />
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>Goal Title</Text>
            <TextInput
              value={newGoalTitle}
              onChangeText={setNewGoalTitle}
              placeholder="e.g. New Phone"
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />

            <Text style={styles.inputLabel}>Target Amount</Text>
            <TextInput
              value={newGoalTarget}
              onChangeText={setNewGoalTarget}
              placeholder="e.g. 3000"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              keyboardType="decimal-pad"
            />

            <Text style={styles.inputLabel}>Days Left</Text>
            <TextInput
              value={newGoalDays}
              onChangeText={(value) => setNewGoalDays(value.replace(/\D/g, '').slice(0, 4))}
              placeholder="e.g. 90"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              keyboardType="number-pad"
            />

            <Pressable onPress={handleCreateGoal} style={({ pressed }) => [styles.saveButton, pressed && styles.pressedButton]}>
              <Text style={styles.saveButtonText}>Save Goal</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={showSavingsModal} transparent animationType="fade" onRequestClose={closeSavingsModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Savings</Text>
              <Pressable onPress={closeSavingsModal}>
                <Ionicons name="close" size={22} color="#334155" />
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>Amount</Text>
            <TextInput
              value={savingsAmount}
              onChangeText={setSavingsAmount}
              placeholder="e.g. 150"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              keyboardType="decimal-pad"
            />

            <Pressable onPress={handleAddSavings} style={({ pressed }) => [styles.saveButton, pressed && styles.pressedButton]}>
              <Text style={styles.saveButtonText}>Add</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    gap: 12,
  },
  heroCard: {
    borderRadius: 18,
    padding: 16,
    shadowColor: '#1F2937',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '500',
  },
  heroSubtitle: {
    marginTop: 4,
    color: '#E0E7FF',
    fontSize: 14,
    fontWeight: '500',
  },
  heroAddButton: {
    width: 52,
    height: 52,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatsRow: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
  },
  heroStatCard: {
    flex: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  heroStatLabel: {
    marginTop: 4,
    color: '#E0E7FF',
    fontSize: 13,
    fontWeight: '500',
  },
  sectionLabel: {
    marginTop: 4,
    marginLeft: 2,
    color: '#334155',
    fontSize: 16,
    fontWeight: '500',
  },
  goalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  goalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  goalLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  goalIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 999,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 999,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalName: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '500',
  },
  goalDays: {
    marginTop: 3,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  iconButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressHeader: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '500',
  },
  progressAmount: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '500',
  },
  progressAmountPrimary: {
    color: '#9333EA',
    fontWeight: '600',
  },
  progressTrack: {
    marginTop: 8,
    height: 12,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 999,
  },
  remainingText: {
    marginTop: 8,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  addSavingsButton: {
    marginTop: 14,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#F5F3FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addSavingsText: {
    color: '#9333EA',
    fontSize: 18,
    fontWeight: '500',
  },
  completedCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 18,
    padding: 16,
  },
  completedSubtitle: {
    marginTop: 3,
    color: '#16A34A',
    fontSize: 15,
    fontWeight: '500',
  },
  completedSaved: {
    marginTop: 4,
    color: '#334155',
    fontSize: 14,
    fontWeight: '500',
  },
  loadingText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
  },
  inputLabel: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
  },
  input: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    color: '#0F172A',
    fontSize: 14,
  },
  saveButton: {
    marginTop: 14,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#7E22CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  pressedButton: {
    opacity: 0.86,
  },
});
