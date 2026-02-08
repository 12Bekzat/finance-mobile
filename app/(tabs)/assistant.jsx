import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { financeSummary } from '@/data/mock-data';

const AI_ANALYSIS_STORAGE_KEY = '@finance/assistant-analysis';

const CATEGORY_BASE = [
  { id: 'cat_1', name: 'Transportation', trend: 'Rising', amount: 76.7, confidence: 59 },
  { id: 'cat_2', name: 'Utilities', trend: 'Stable', amount: 73.61, confidence: 72 },
  { id: 'cat_3', name: 'Shopping', trend: 'Rising', amount: 70.56, confidence: 52 },
  { id: 'cat_4', name: 'Entertainment', trend: 'Falling', amount: 53.22, confidence: 50 },
];

const RECOMMENDATIONS = [
  { id: 'rec_1', icon: '✅', text: 'Your finances are healthy. Great job maintaining balance!' },
  {
    id: 'rec_2',
    icon: '📈',
    text: '"Transportation" spending is increasing. Predicted: $76.70 next month.',
  },
  {
    id: 'rec_3',
    icon: '🌟',
    text: 'Excellent savings rate! Consider investing your surplus for long-term growth.',
  },
  {
    id: 'rec_4',
    icon: '📊',
    text: 'Some spending patterns are irregular. More consistent tracking will improve predictions.',
  },
];

const ML_STEPS = [
  {
    id: 'ml_1',
    title: 'Data Collection',
    body: 'Historical transaction data is analyzed across multiple time periods.',
  },
  {
    id: 'ml_2',
    title: 'Pattern Recognition',
    body: 'ML algorithms identify spending patterns, trends, and anomalies.',
  },
  {
    id: 'ml_3',
    title: 'Prediction Models',
    body: 'Statistical models forecast future expenses based on historical behavior.',
  },
  {
    id: 'ml_4',
    title: 'Personalized Insights',
    body: 'Recommendations are tailored to your unique spending habits.',
  },
];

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

function buildAnalysisSnapshot() {
  const randomIncomeFactor = 1 + (Math.random() - 0.5) * 0.08;
  const randomExpenseFactor = 1 + (Math.random() - 0.5) * 0.1;

  const predictedIncome = Number((financeSummary.income * 0.25 * randomIncomeFactor).toFixed(2));
  const predictedExpenses = Number((financeSummary.expenses * 0.2363 * randomExpenseFactor).toFixed(2));
  const savingsPotential = Number(Math.max(predictedIncome - predictedExpenses, 0).toFixed(2));
  const ratio = predictedIncome > 0 ? predictedExpenses / predictedIncome : 1;

  const riskLevel = ratio < 0.6 ? 'Low' : ratio < 0.8 ? 'Medium' : 'High';
  const riskMessage =
    riskLevel === 'Low'
      ? 'Your financial health is strong. Keep up the good work!'
      : riskLevel === 'Medium'
        ? 'Your spending is moderate. Review category spikes to improve savings.'
        : 'Your spending is high. Consider reducing discretionary expenses this month.';

  const categories = CATEGORY_BASE.map((item) => ({
    ...item,
    amount: Number((item.amount * (1 + (Math.random() - 0.5) * 0.1)).toFixed(2)),
  }));

  return {
    predictedIncome,
    predictedExpenses,
    savingsPotential,
    riskLevel,
    riskMessage,
    categories,
    lastUpdated: new Date().toISOString(),
  };
}

function trendStyle(trend) {
  if (trend === 'Rising') {
    return { backgroundColor: '#FEE2E2', textColor: '#DC2626', icon: '↗' };
  }
  if (trend === 'Falling') {
    return { backgroundColor: '#DCFCE7', textColor: '#16A34A', icon: '↘' };
  }
  return { backgroundColor: '#E5E7EB', textColor: '#64748B', icon: '→' };
}

export default function AssistantScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [analysis, setAnalysis] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        const raw = await AsyncStorage.getItem(AI_ANALYSIS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        if (!cancelled && parsed) {
          setAnalysis(parsed);
          return;
        }
      } catch {
        // fallback below
      }

      if (!cancelled) {
        const snapshot = buildAnalysisSnapshot();
        setAnalysis(snapshot);
        await AsyncStorage.setItem(AI_ANALYSIS_STORAGE_KEY, JSON.stringify(snapshot));
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const savingsProgress = useMemo(() => {
    if (!analysis || analysis.predictedIncome <= 0) {
      return 0;
    }
    return Math.min((analysis.savingsPotential / analysis.predictedIncome) * 100, 100);
  }, [analysis]);

  const maxCategoryValue = useMemo(() => {
    if (!analysis?.categories?.length) {
      return 1;
    }
    return Math.max(...analysis.categories.map((item) => item.amount), 1);
  }, [analysis]);

  async function refreshAnalysis() {
    const next = buildAnalysisSnapshot();
    setAnalysis(next);
    await AsyncStorage.setItem(AI_ANALYSIS_STORAGE_KEY, JSON.stringify(next));
  }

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
  function onCurrentAssistantPress() {}

  if (!analysis) {
    return (
      <View style={styles.loadingScreen}>
        <Text style={styles.loadingText}>Analyzing your data...</Text>
      </View>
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
            <HeaderAction icon="calendar-outline" onPress={openCalendar} />
            <HeaderAction icon="settings-outline" onPress={openSettings} />
            <HeaderAction icon="card-outline" onPress={openCards} />
            <HeaderAction icon="notifications-outline" onPress={openNotifications} />
            <HeaderAction icon="sparkles-outline" onPress={onCurrentAssistantPress} active />
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <LinearGradient colors={['#9D1AE8', '#2563EB']} style={styles.aiHeroCard}>
          <View style={styles.aiHeroTop}>
            <View style={styles.aiIconWrap}>
              <Ionicons name="sparkles-outline" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.aiHeroTextWrap}>
              <Text style={styles.aiHeroTitle}>AI Financial Analysis</Text>
              <Text style={styles.aiHeroSubtitle}>Machine learning-powered insights</Text>
            </View>
            <Pressable onPress={refreshAnalysis} style={({ pressed }) => [styles.refreshButton, pressed && styles.pressedButton]}>
              <Text style={styles.refreshButtonText}>Refresh</Text>
            </Pressable>
          </View>
          <View style={styles.aiNotice}>
            <Text style={styles.aiNoticeText}>
              ℹ️ This module uses simulated machine learning algorithms to analyze your spending patterns and
              predict future expenses based on historical data.
            </Text>
          </View>
        </LinearGradient>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="trending-up-outline" size={20} color="#7E22CE" />
            <Text style={styles.sectionTitle}>Next Month Forecast</Text>
          </View>

          <View style={styles.forecastRow}>
            <View style={[styles.forecastMetricCard, styles.incomeCard]}>
              <Text style={styles.incomeLabel}>Predicted Income</Text>
              <Text style={styles.incomeValue}>{formatMoney(analysis.predictedIncome)}</Text>
            </View>
            <View style={[styles.forecastMetricCard, styles.expenseCard]}>
              <Text style={styles.expenseLabel}>Predicted Expenses</Text>
              <Text style={styles.expenseValue}>{formatMoney(analysis.predictedExpenses)}</Text>
            </View>
          </View>

          <View style={styles.savingsCard}>
            <View style={styles.savingsHead}>
              <Text style={styles.savingsTitle}>Savings Potential</Text>
              <Text style={styles.savingsValue}>{formatMoney(analysis.savingsPotential)}</Text>
            </View>
            <View style={styles.savingsTrack}>
              <LinearGradient colors={['#A61FF1', '#2563EB']} style={[styles.savingsBar, { width: `${savingsProgress}%` }]} />
            </View>
          </View>
        </View>

        <View style={styles.riskCard}>
          <View style={styles.riskIconWrap}>
            <Ionicons name="shield-checkmark-outline" size={24} color="#FFFFFF" />
          </View>
          <View style={styles.riskTextWrap}>
            <Text style={styles.riskTitle}>Risk Level: {analysis.riskLevel}</Text>
            <Text style={styles.riskBody}>{analysis.riskMessage}</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="locate-outline" size={20} color="#7E22CE" />
            <Text style={styles.sectionTitle}>Category Predictions</Text>
          </View>

          {analysis.categories.map((item) => {
            const trend = trendStyle(item.trend);
            const width = (item.amount / maxCategoryValue) * 100;
            return (
              <View key={item.id} style={styles.categoryBlock}>
                <View style={styles.categoryRow}>
                  <View style={styles.categoryNameWrap}>
                    <Text style={styles.categoryName}>{item.name}</Text>
                    <View style={[styles.trendBadge, { backgroundColor: trend.backgroundColor }]}>
                      <Text style={[styles.trendBadgeText, { color: trend.textColor }]}>
                        {trend.icon} {item.trend}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.categoryAmount}>
                    {formatMoney(item.amount)} ({item.confidence}% confidence)
                  </Text>
                </View>
                <View style={styles.categoryTrack}>
                  <LinearGradient colors={['#A61FF1', '#2563EB']} style={[styles.categoryBar, { width: `${width}%` }]} />
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.recommendCard}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="bulb-outline" size={20} color="#4F46E5" />
            <Text style={[styles.sectionTitle, styles.recommendTitle]}>AI Recommendations</Text>
          </View>

          {RECOMMENDATIONS.map((item) => (
            <View key={item.id} style={styles.recommendRow}>
              <Text style={styles.recommendEmoji}>{item.icon}</Text>
              <Text style={styles.recommendText}>{item.text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>How Our ML Analysis Works</Text>
          {ML_STEPS.map((item, index) => (
            <View key={item.id} style={styles.stepRow}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>
                <Text style={styles.stepTextStrong}>{item.title}:</Text> {item.body}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.educationCard}>
          <View style={styles.educationHeader}>
            <Ionicons name="school-outline" size={20} color="#4F46E5" />
            <Text style={styles.educationTitle}>Educational Purpose</Text>
          </View>
          <Text style={styles.educationText}>
            This ML analysis module is designed for educational and demonstration purposes. It uses simulated
            machine learning techniques to provide spending insights. The predictions are guidance, not absolute forecasts.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: '#EDEFF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#4B5563',
    fontSize: 15,
    fontWeight: '600',
  },
  screen: { flex: 1, backgroundColor: '#EDEFF5' },
  headerGradient: { paddingHorizontal: 16, paddingBottom: 72 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  greeting: { color: '#FFFFFF', fontSize: 20, fontWeight: '700', lineHeight: 25 },
  tagline: { marginTop: 6, color: '#E0E7FF', fontSize: 14, fontWeight: '500', lineHeight: 18 },
  headerActions: { flexDirection: 'row', gap: 6, paddingTop: 4, justifyContent: 'flex-end' },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconButtonActive: { backgroundColor: 'rgba(255,255,255,0.28)' },
  scroll: { flex: 1, marginTop: -40 },
  content: { paddingHorizontal: 14, paddingBottom: 124, gap: 14 },
  aiHeroCard: {
    borderRadius: 18,
    padding: 16,
    shadowColor: '#1F2937',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  aiHeroTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aiIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiHeroTextWrap: { flex: 1 },
  aiHeroTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '600' },
  aiHeroSubtitle: { marginTop: 2, color: '#E0E7FF', fontSize: 14, fontWeight: '500' },
  refreshButton: {
    height: 34,
    borderRadius: 999,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  aiNotice: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  aiNoticeText: { color: '#F5F3FF', fontSize: 14, lineHeight: 21, fontWeight: '500' },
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
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { color: '#0F172A', fontSize: 16, fontWeight: '500' },
  forecastRow: { marginTop: 14, flexDirection: 'row', gap: 10 },
  forecastMetricCard: { flex: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 16 },
  incomeCard: { backgroundColor: '#EAF7EF' },
  expenseCard: { backgroundColor: '#FCEEF1' },
  incomeLabel: { color: '#16A34A', fontSize: 13, fontWeight: '500' },
  expenseLabel: { color: '#DC2626', fontSize: 13, fontWeight: '500' },
  incomeValue: { marginTop: 6, color: '#15803D', fontSize: 18, fontWeight: '600' },
  expenseValue: { marginTop: 6, color: '#B91C1C', fontSize: 18, fontWeight: '600' },
  savingsCard: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#E9D5FF',
    borderRadius: 14,
    backgroundColor: '#FAF5FF',
    padding: 12,
  },
  savingsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  savingsTitle: { color: '#6B21A8', fontSize: 14, fontWeight: '500' },
  savingsValue: { color: '#7E22CE', fontSize: 17, fontWeight: '600' },
  savingsTrack: {
    marginTop: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: '#E9D5FF',
    overflow: 'hidden',
  },
  savingsBar: { height: '100%', borderRadius: 999 },
  riskCard: {
    borderWidth: 1,
    borderColor: '#A7F3D0',
    backgroundColor: '#ECFDF5',
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  riskIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 999,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riskTextWrap: { flex: 1 },
  riskTitle: { color: '#065F46', fontSize: 16, fontWeight: '600' },
  riskBody: { marginTop: 3, color: '#065F46', fontSize: 14, fontWeight: '500' },
  categoryBlock: { marginTop: 12 },
  categoryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'center' },
  categoryNameWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryName: { color: '#0F172A', fontSize: 15, fontWeight: '500' },
  trendBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  trendBadgeText: { fontSize: 12, fontWeight: '600' },
  categoryAmount: { color: '#475569', fontSize: 13, fontWeight: '500' },
  categoryTrack: {
    marginTop: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  categoryBar: { height: '100%', borderRadius: 999 },
  recommendCard: {
    borderWidth: 1,
    borderColor: '#C4B5FD',
    backgroundColor: '#EEF2FF',
    borderRadius: 18,
    padding: 16,
  },
  recommendTitle: { color: '#4F46E5' },
  recommendRow: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  recommendEmoji: { fontSize: 16 },
  recommendText: { flex: 1, color: '#334155', fontSize: 14, lineHeight: 21, fontWeight: '500' },
  stepRow: { marginTop: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 999,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeText: { color: '#7E22CE', fontSize: 14, fontWeight: '600' },
  stepText: { flex: 1, color: '#334155', fontSize: 14, lineHeight: 21, fontWeight: '500' },
  stepTextStrong: { color: '#0F172A', fontWeight: '700' },
  educationCard: {
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 14,
  },
  educationHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  educationTitle: { color: '#1E3A8A', fontSize: 16, fontWeight: '500' },
  educationText: { marginTop: 10, color: '#1D4ED8', fontSize: 14, lineHeight: 21, fontWeight: '500' },
  pressedButton: { opacity: 0.86 },
});
