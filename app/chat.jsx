import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { activeGoals, financeSummary, recentTransactions } from '@/data/mock-data';

const CHAT_STORAGE_PREFIX = '@finance/chat-history';
const MAX_HISTORY = 80;

const QUICK_PROMPTS = [
  'How can I save more this month?',
  'Analyze my current spending health',
  'Build a simple weekly budget plan',
  'What should I do with card expenses?',
];

function formatMoney(amount) {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatTime(iso) {
  const parsed = new Date(iso);

  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  return parsed.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createMessage(role, text) {
  return {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    role,
    text,
    createdAt: new Date().toISOString(),
  };
}

function createWelcomeMessage(fullName) {
  const name = fullName?.trim() || 'Demo User';

  return createMessage(
    'assistant',
    `Hi ${name}. I am your local AI finance assistant. Ask me about budget planning, savings, goals, and spending optimization.`
  );
}

function readFinancialContext() {
  const balance = financeSummary.currentBalance;
  const income = financeSummary.income;
  const expenses = financeSummary.expenses;
  const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;
  const topExpenseTransaction =
    recentTransactions
      .filter((item) => item.amount < 0)
      .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))[0] ?? null;
  const strongestGoal = [...activeGoals]
    .sort((a, b) => b.saved / b.target - a.saved / a.target)
    .at(0);

  return {
    balance,
    income,
    expenses,
    savingsRate,
    topExpenseTransaction,
    strongestGoal,
  };
}

function generateAssistantReply(userInput) {
  const text = userInput.trim().toLowerCase();
  const context = readFinancialContext();
  const income = formatMoney(context.income);
  const expenses = formatMoney(context.expenses);
  const balance = formatMoney(context.balance);
  const savingsRate = `${Math.max(context.savingsRate, 0).toFixed(1)}%`;

  if (
    text.includes('income') ||
    text.includes('salary') ||
    text.includes('доход') ||
    text.includes('зарплат')
  ) {
    return `Current income is ${income}, expenses are ${expenses}, and balance is ${balance}. Savings rate is ${savingsRate}. Keep expenses below 55% of income for faster growth.`;
  }

  if (
    text.includes('expense') ||
    text.includes('spend') ||
    text.includes('трата') ||
    text.includes('расход')
  ) {
    const top = context.topExpenseTransaction;

    if (!top) {
      return `Total expenses are ${expenses}. Start by logging all purchases for 7 days, then we can identify your highest-cost category.`;
    }

    return `Largest recent expense is "${top.title}" at ${formatMoney(Math.abs(top.amount))}. Total expenses are ${expenses}. Try a 48-hour pause rule for non-essential spending.`;
  }

  if (
    text.includes('save') ||
    text.includes('saving') ||
    text.includes('goal') ||
    text.includes('накоп') ||
    text.includes('цель')
  ) {
    const bestGoal = context.strongestGoal;

    if (!bestGoal) {
      return `You currently save at ${savingsRate}. Create one emergency goal first, then automate a fixed weekly transfer to make progress stable.`;
    }

    const progress = Math.round((bestGoal.saved / bestGoal.target) * 100);
    return `Best active goal is "${bestGoal.title}" with ${progress}% progress. Current savings rate is ${savingsRate}. Allocate at least 20% of monthly income directly to goals right after income arrives.`;
  }

  if (text.includes('budget') || text.includes('plan') || text.includes('план') || text.includes('бюджет')) {
    return `Simple weekly plan: 1) Essentials up to 60%, 2) Goals/investments at least 20%, 3) Flexible spending up to 20%. Review each Sunday and cap one weak category for next week.`;
  }

  if (text.includes('card') || text.includes('cash') || text.includes('карта') || text.includes('налич')) {
    return `Use card for tracked categories only and set a weekly card spending cap. Keep a small cash envelope for daily micro-purchases to reduce impulsive card usage.`;
  }

  if (text.includes('hello') || text.includes('hi') || text.includes('привет') || text.includes('здрав')) {
    return `Hi. I can analyze your spending level, savings rate, goals, and help you build a practical budget plan. Ask any finance question.`;
  }

  const fallbackReplies = [
    `Your current balance is ${balance}. Focus on 1-2 spending categories this week instead of trying to optimize everything at once.`,
    `Current savings rate is ${savingsRate}. If you increase savings by just 5%, you create a stronger safety buffer every month.`,
    `Expenses are ${expenses} now. Track daily totals in the evening for one week to identify where budget leaks happen.`,
    `Income is ${income}. A fixed "pay yourself first" transfer on income day is the fastest way to improve consistency.`,
  ];

  return fallbackReplies[Math.floor(Math.random() * fallbackReplies.length)];
}

function isValidHistory(history) {
  if (!Array.isArray(history)) {
    return false;
  }

  return history.every(
    (item) =>
      item &&
      typeof item.id === 'string' &&
      (item.role === 'assistant' || item.role === 'user') &&
      typeof item.text === 'string' &&
      typeof item.createdAt === 'string'
  );
}

export default function ChatScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const typingTimerRef = useRef(null);

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);

  const storageKey = useMemo(() => {
    if (!user?.id) {
      return `${CHAT_STORAGE_PREFIX}:guest`;
    }
    return `${CHAT_STORAGE_PREFIX}:${user.id}`;
  }, [user?.id]);

  const chatTitle = useMemo(() => {
    return user?.fullName?.trim() ? `${user.fullName} AI Chat` : 'AI Finance Chat';
  }, [user?.fullName]);

  const persistHistory = useCallback(
    async (history) => {
      try {
        await AsyncStorage.setItem(storageKey, JSON.stringify(history));
      } catch {
        // Keep chat usable even if persistence fails
      }
    },
    [storageKey]
  );

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const welcome = createWelcomeMessage(user?.fullName);

      try {
        const raw = await AsyncStorage.getItem(storageKey);
        const parsed = raw ? JSON.parse(raw) : null;

        if (!cancelled && isValidHistory(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-MAX_HISTORY));
          return;
        }
      } catch {
        // Fall through to default welcome message
      }

      if (!cancelled) {
        setMessages([welcome]);
        await persistHistory([welcome]);
      }
    }

    bootstrap().finally(() => {
      if (!cancelled) {
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [persistHistory, storageKey, user?.fullName]);

  useEffect(() => {
    if (loading) {
      return;
    }

    const timeoutId = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 30);

    return () => clearTimeout(timeoutId);
  }, [messages, isTyping, loading]);

  async function handleSend(prefilledText) {
    const content = String(prefilledText ?? input).trim();

    if (!content || loading || isTyping) {
      return;
    }

    const userMessage = createMessage('user', content);
    const nextHistory = [...messages, userMessage].slice(-MAX_HISTORY);

    setMessages(nextHistory);
    setInput('');
    await persistHistory(nextHistory);
    setIsTyping(true);

    const assistantReply = generateAssistantReply(content);

    typingTimerRef.current = setTimeout(() => {
      const assistantMessage = createMessage('assistant', assistantReply);

      setMessages((previous) => {
        const withAssistant = [...previous, assistantMessage].slice(-MAX_HISTORY);
        persistHistory(withAssistant);
        return withAssistant;
      });

      setIsTyping(false);
      typingTimerRef.current = null;
    }, 460);
  }

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/(tabs)');
  }

  function resetChat() {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    const welcome = createWelcomeMessage(user?.fullName);
    setMessages([welcome]);
    setInput('');
    setIsTyping(false);
    persistHistory([welcome]);
  }

  function confirmResetChat() {
    Alert.alert('Clear chat history', 'Remove all previous messages for this profile?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: resetChat },
    ]);
  }

  const context = readFinancialContext();
  const savingsAmount = Math.max(context.income - context.expenses, 0);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <LinearGradient
        colors={['#9D1AE8', '#2563EB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.headerGradient, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTopRow}>
          <Pressable onPress={handleBack} style={({ pressed }) => [styles.backButton, pressed && styles.pressedButton]}>
            <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
          </Pressable>

          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>{chatTitle}</Text>
            <Text style={styles.headerSubtitle}>Local AI budgeting and savings help</Text>
          </View>

          <Pressable onPress={confirmResetChat} style={({ pressed }) => [styles.clearButton, pressed && styles.pressedButton]}>
            <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </LinearGradient>

      <View style={styles.contentWrap}>
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, styles.summaryIncome]}>
            <Text style={styles.summaryLabel}>Income</Text>
            <Text style={styles.summaryIncomeValue}>{formatMoney(context.income)}</Text>
          </View>
          <View style={[styles.summaryCard, styles.summaryExpense]}>
            <Text style={styles.summaryLabel}>Expenses</Text>
            <Text style={styles.summaryExpenseValue}>{formatMoney(context.expenses)}</Text>
          </View>
          <View style={[styles.summaryCard, styles.summaryBalance]}>
            <Text style={styles.summaryLabel}>Savings</Text>
            <Text style={styles.summaryBalanceValue}>{formatMoney(savingsAmount)}</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          style={styles.quickActionsScroll}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickActionsRow}>
          {QUICK_PROMPTS.map((prompt) => (
            <Pressable
              key={prompt}
              onPress={() => handleSend(prompt)}
              style={({ pressed }) => [styles.quickActionChip, pressed && styles.pressedButton]}>
              <Text numberOfLines={1} ellipsizeMode="tail" style={styles.quickActionText}>
                {prompt}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.chatCard}>
          <ScrollView
            ref={scrollRef}
            style={styles.messagesList}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}>
            {messages.map((message) => {
              const isUser = message.role === 'user';

              return (
                <View
                  key={message.id}
                  style={[styles.messageRow, isUser ? styles.messageRowUser : styles.messageRowAssistant]}>
                  <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.assistantBubble]}>
                    {!isUser ? <Text style={styles.assistantLabel}>AI Assistant</Text> : null}
                    <Text style={[styles.messageText, isUser ? styles.userMessageText : styles.assistantMessageText]}>
                      {message.text}
                    </Text>
                    <Text style={[styles.messageTime, isUser ? styles.userMessageTime : styles.assistantMessageTime]}>
                      {formatTime(message.createdAt)}
                    </Text>
                  </View>
                </View>
              );
            })}

            {isTyping ? (
              <View style={[styles.messageRow, styles.messageRowAssistant]}>
                <View style={[styles.messageBubble, styles.assistantBubble, styles.typingBubble]}>
                  <Text style={styles.assistantLabel}>AI Assistant</Text>
                  <Text style={styles.assistantMessageText}>Analyzing your finances...</Text>
                </View>
              </View>
            ) : null}

            {loading ? (
              <View style={styles.loadingRow}>
                <Text style={styles.loadingText}>Loading conversation...</Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.inputArea, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask about budget, savings, goals..."
              placeholderTextColor="#94A3B8"
              style={styles.input}
              multiline
              maxLength={500}
            />
            <Pressable
              onPress={() => handleSend()}
              disabled={!input.trim() || isTyping || loading}
              style={({ pressed }) => [
                styles.sendButton,
                (!input.trim() || isTyping || loading) && styles.sendButtonDisabled,
                pressed && styles.pressedButton,
              ]}>
              <Ionicons name="send" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#EDEFF5',
  },
  headerGradient: {
    paddingHorizontal: 14,
    paddingBottom: 18,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  headerSubtitle: {
    marginTop: 4,
    color: '#E0E7FF',
    fontSize: 13,
    fontWeight: '500',
  },
  clearButton: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  contentWrap: {
    flex: 1,
    marginTop: -8,
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  summaryIncome: {
    backgroundColor: '#EAF7EF',
  },
  summaryExpense: {
    backgroundColor: '#FCEEF1',
  },
  summaryBalance: {
    backgroundColor: '#EEF2FF',
  },
  summaryLabel: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  summaryIncomeValue: {
    marginTop: 5,
    color: '#15803D',
    fontSize: 15,
    fontWeight: '700',
  },
  summaryExpenseValue: {
    marginTop: 5,
    color: '#B91C1C',
    fontSize: 15,
    fontWeight: '700',
  },
  summaryBalanceValue: {
    marginTop: 5,
    color: '#1D4ED8',
    fontSize: 15,
    fontWeight: '700',
  },
  quickActionsScroll: {
    flexGrow: 0,
    maxHeight: 48,
  },
  quickActionsRow: {
    gap: 8,
    paddingRight: 8,
    alignItems: 'center',
    paddingVertical: 2,
  },
  quickActionChip: {
    flexShrink: 0,
    minHeight: 36,
    justifyContent: 'center',
    alignSelf: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#C4B5FD',
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  quickActionText: {
    color: '#6B21A8',
    fontSize: 13,
    fontWeight: '600',
    maxWidth: 260,
  },
  chatCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 12,
    gap: 10,
  },
  messageRow: {
    flexDirection: 'row',
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowAssistant: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '88%',
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  userBubble: {
    backgroundColor: '#2563EB',
    borderTopRightRadius: 6,
  },
  assistantBubble: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderTopLeftRadius: 6,
  },
  typingBubble: {
    minWidth: 180,
  },
  assistantLabel: {
    color: '#6366F1',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  messageText: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  assistantMessageText: {
    color: '#0F172A',
  },
  messageTime: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '500',
  },
  userMessageTime: {
    color: '#DBEAFE',
    textAlign: 'right',
  },
  assistantMessageTime: {
    color: '#94A3B8',
  },
  loadingRow: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  inputArea: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 10,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingTop: 11,
    paddingBottom: 11,
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '500',
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7E22CE',
  },
  sendButtonDisabled: {
    backgroundColor: '#C4B5FD',
  },
  pressedButton: {
    opacity: 0.86,
  },
});
