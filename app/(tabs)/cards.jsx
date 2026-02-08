import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';

const CARDS_STORAGE_KEY = '@finance/cards';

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

function detectBrand(rawNumber) {
  if (rawNumber.startsWith('4')) {
    return 'Visa';
  }

  if (/^(5[1-5]|2[2-7])/.test(rawNumber)) {
    return 'Mastercard';
  }

  return 'Card';
}

function formatDisplayNumber(rawNumber) {
  const digits = rawNumber.replace(/\D/g, '');
  const last4 = digits.slice(-4) || '0000';
  return `4532 **** **** ${last4}`;
}

function formatInputCardNumber(value) {
  const onlyDigits = value.replace(/\D/g, '').slice(0, 16);
  return onlyDigits.replace(/(.{4})/g, '$1 ').trim();
}

function formatInputExpiry(value) {
  const onlyDigits = value.replace(/\D/g, '').slice(0, 4);
  if (onlyDigits.length < 3) {
    return onlyDigits;
  }
  return `${onlyDigits.slice(0, 2)}/${onlyDigits.slice(2)}`;
}

export default function CardsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');

  const defaultCard = useMemo(
    () => cards.find((item) => item.isDefault) ?? cards[0] ?? null,
    [cards]
  );

  useEffect(() => {
    let cancelled = false;

    async function loadCards() {
      try {
        const raw = await AsyncStorage.getItem(CARDS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const list = Array.isArray(parsed) ? parsed : [];

        if (!cancelled) {
          if (list.length === 0) {
            const seed = [
              {
                id: `card_${Date.now()}`,
                brand: 'Visa',
                holder: (user?.fullName || 'Demo User').toUpperCase(),
                maskedNumber: '4532 **** **** 1234',
                expiry: '12/25',
                isDefault: true,
              },
            ];

            setCards(seed);
            await AsyncStorage.setItem(CARDS_STORAGE_KEY, JSON.stringify(seed));
          } else {
            setCards(list);
          }
        }
      } catch {
        if (!cancelled) {
          setCards([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCards();

    return () => {
      cancelled = true;
    };
  }, [user?.fullName]);

  async function persistCards(nextCards) {
    setCards(nextCards);
    await AsyncStorage.setItem(CARDS_STORAGE_KEY, JSON.stringify(nextCards));
  }

  function openCalendar() {
    router.push('/(tabs)/calendar');
  }

  function openSettings() {
    router.push('/(tabs)/settings');
  }

  function onCurrentCardsPress() {
    Alert.alert('Cards', 'You are already on the card page.');
  }

  function openNotifications() {
    router.push('/(tabs)/notifications');
  }

  function openAssistant() {
    router.push('/(tabs)/assistant');
  }

  function resetForm() {
    setCardHolder('');
    setCardNumber('');
    setExpiry('');
    setCvc('');
  }

  function openAddModal() {
    setShowAddModal(true);
  }

  function closeAddModal() {
    setShowAddModal(false);
    resetForm();
  }

  function validateCardForm() {
    const numberDigits = cardNumber.replace(/\D/g, '');
    const expiryDigits = expiry.replace(/\D/g, '');
    const cvcDigits = cvc.replace(/\D/g, '');

    if (cardHolder.trim().length < 2) {
      return 'Please enter card holder name.';
    }

    if (numberDigits.length !== 16) {
      return 'Card number must contain 16 digits.';
    }

    if (expiryDigits.length !== 4) {
      return 'Expiry date must be in MM/YY format.';
    }

    const month = Number(expiryDigits.slice(0, 2));
    if (month < 1 || month > 12) {
      return 'Expiry month must be between 01 and 12.';
    }

    if (cvcDigits.length < 3) {
      return 'CVC must contain at least 3 digits.';
    }

    return '';
  }

  async function handleAddCard() {
    const validationError = validateCardForm();
    if (validationError) {
      Alert.alert('Validation', validationError);
      return;
    }

    const rawNumber = cardNumber.replace(/\D/g, '');
    const nextCard = {
      id: `card_${Date.now()}`,
      brand: detectBrand(rawNumber),
      holder: cardHolder.trim().toUpperCase(),
      maskedNumber: formatDisplayNumber(rawNumber),
      expiry,
      isDefault: cards.length === 0,
    };

    const nextCards = [nextCard, ...cards.map((item) => ({ ...item, isDefault: false }))];
    await persistCards(
      nextCards.map((item, index) => ({
        ...item,
        isDefault: index === 0,
      }))
    );

    closeAddModal();
    Alert.alert('Card Added', 'Your simulated card was linked successfully.');
  }

  async function setDefaultCard(cardId) {
    const nextCards = cards.map((item) => ({ ...item, isDefault: item.id === cardId }));
    await persistCards(nextCards);
  }

  async function removeCard(cardId) {
    const target = cards.find((item) => item.id === cardId);
    if (!target) {
      return;
    }

    Alert.alert('Remove Card', `Remove ${target.brand} ${target.maskedNumber.slice(-4)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const filtered = cards.filter((item) => item.id !== cardId);
          const normalized = filtered.map((item, index) => ({ ...item, isDefault: index === 0 }));
          await persistCards(normalized);
        },
      },
    ]);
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
            <HeaderAction icon="card-outline" onPress={onCurrentCardsPress} active />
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
        <View style={styles.topInfoCard}>
          <View>
            <Text style={styles.topInfoTitle}>Payment Cards</Text>
            <Text style={styles.topInfoSubtitle}>Simulated card payment system</Text>
          </View>

          <Pressable onPress={openAddModal} style={({ pressed }) => [styles.addButton, pressed && styles.pressedButton]}>
            <Ionicons name="add" size={26} color="#FFFFFF" />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Loading cards...</Text>
          </View>
        ) : defaultCard ? (
          <LinearGradient
            colors={['#A61FF1', '#2563EB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.mainCard}>
            <View style={styles.cardTopRow}>
              <View>
                <Text style={styles.cardBrand}>{defaultCard.brand}</Text>
                <View style={styles.defaultBadge}>
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  <Text style={styles.defaultBadgeText}>Default</Text>
                </View>
              </View>
              <View style={styles.cardChipCircle}>
                <Ionicons name="card-outline" size={26} color="#DDE7FF" />
              </View>
            </View>

            <Text style={styles.cardNumber}>{defaultCard.maskedNumber}</Text>

            <View style={styles.cardBottomRow}>
              <View>
                <Text style={styles.cardMetaLabel}>Card Holder</Text>
                <Text style={styles.cardMetaValue}>{defaultCard.holder}</Text>
              </View>
              <View style={styles.cardMetaRight}>
                <Text style={styles.cardMetaLabel}>Expires</Text>
                <Text style={styles.cardMetaValue}>{defaultCard.expiry}</Text>
              </View>
            </View>
          </LinearGradient>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No cards yet. Tap + to add your first card.</Text>
          </View>
        )}

        <View style={styles.secondaryCard}>
          <Text style={styles.secondaryTitle}>Saved Cards</Text>
          {cards.map((item) => (
            <View key={item.id} style={styles.savedCardRow}>
              <View style={styles.savedCardInfo}>
                <Text style={styles.savedCardTitle}>
                  {item.brand} {item.maskedNumber}
                </Text>
                <Text style={styles.savedCardSub}>
                  {item.holder} • Exp {item.expiry}
                </Text>
              </View>

              <View style={styles.savedCardActions}>
                {!item.isDefault && (
                  <Pressable
                    onPress={() => setDefaultCard(item.id)}
                    style={({ pressed }) => [styles.savedActionButton, pressed && styles.pressedButton]}>
                    <Text style={styles.savedActionText}>Default</Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => removeCard(item.id)}
                  style={({ pressed }) => [styles.savedActionButton, styles.removeButton, pressed && styles.pressedButton]}>
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.secondaryCard}>
          <Text style={styles.secondaryTitle}>How Card Payments Work</Text>

          <View style={styles.stepRow}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>1</Text>
            </View>
            <View style={styles.stepInfo}>
              <Text style={styles.stepTitle}>Add a Card</Text>
              <Text style={styles.stepDescription}>Attach your simulated payment card to the app</Text>
            </View>
          </View>

          <View style={styles.stepRow}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>2</Text>
            </View>
            <View style={styles.stepInfo}>
              <Text style={styles.stepTitle}>Select Card Payment</Text>
              <Text style={styles.stepDescription}>When adding a transaction, choose Card as payment method</Text>
            </View>
          </View>

          <View style={styles.stepRow}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>3</Text>
            </View>
            <View style={styles.stepInfo}>
              <Text style={styles.stepTitle}>Auto-Track</Text>
              <Text style={styles.stepDescription}>Card transactions are automatically recorded and analyzed</Text>
            </View>
          </View>

          <View style={styles.stepRow}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>4</Text>
            </View>
            <View style={styles.stepInfo}>
              <Text style={styles.stepTitle}>Receive Notification</Text>
              <Text style={styles.stepDescription}>Get instant payment confirmation (simulated SMS/push)</Text>
            </View>
          </View>
        </View>

        <View style={styles.educationBanner}>
          <Ionicons name="school-outline" size={16} color="#B45309" />
          <Text style={styles.educationBannerText}>
            <Text style={styles.educationStrong}>Educational Purpose Only:</Text> This app is designed for
            demonstration and learning. No real financial transactions are processed.
          </Text>
        </View>
      </ScrollView>

      <Modal visible={showAddModal} transparent animationType="fade" onRequestClose={closeAddModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Card</Text>
              <Pressable onPress={closeAddModal}>
                <Ionicons name="close" size={22} color="#334155" />
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>Card Holder</Text>
            <TextInput
              value={cardHolder}
              onChangeText={setCardHolder}
              placeholder="DEMO USER"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              autoCapitalize="characters"
            />

            <Text style={styles.inputLabel}>Card Number</Text>
            <TextInput
              value={cardNumber}
              onChangeText={(value) => setCardNumber(formatInputCardNumber(value))}
              placeholder="1234 5678 9012 3456"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              keyboardType="number-pad"
            />

            <View style={styles.rowInputs}>
              <View style={styles.rowInputItem}>
                <Text style={styles.inputLabel}>Expiry</Text>
                <TextInput
                  value={expiry}
                  onChangeText={(value) => setExpiry(formatInputExpiry(value))}
                  placeholder="MM/YY"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                  keyboardType="number-pad"
                />
              </View>

              <View style={styles.rowInputItem}>
                <Text style={styles.inputLabel}>CVC</Text>
                <TextInput
                  value={cvc}
                  onChangeText={(value) => setCvc(value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="123"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                  keyboardType="number-pad"
                  secureTextEntry
                />
              </View>
            </View>

            <Pressable onPress={handleAddCard} style={({ pressed }) => [styles.saveCardButton, pressed && styles.pressedButton]}>
              <Text style={styles.saveCardLabel}>Save Card</Text>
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
    gap: 14,
  },
  topInfoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  topInfoTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '500',
  },
  topInfoSubtitle: {
    marginTop: 4,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  addButton: {
    width: 46,
    height: 46,
    borderRadius: 999,
    backgroundColor: '#8B24EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainCard: {
    borderRadius: 18,
    padding: 16,
    minHeight: 170,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardBrand: {
    color: '#F5F3FF',
    fontSize: 13,
    fontWeight: '500',
  },
  defaultBadge: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  defaultBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  cardChipCircle: {
    width: 60,
    height: 60,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardNumber: {
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: '500',
    letterSpacing: 1,
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardMetaLabel: {
    color: '#DBEAFE',
    fontSize: 12,
    fontWeight: '500',
  },
  cardMetaValue: {
    marginTop: 4,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  cardMetaRight: {
    alignItems: 'flex-end',
  },
  secondaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  secondaryTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  savedCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  savedCardInfo: {
    flex: 1,
  },
  savedCardTitle: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '500',
  },
  savedCardSub: {
    marginTop: 2,
    color: '#64748B',
    fontSize: 12,
    fontWeight: '500',
  },
  savedCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  savedActionButton: {
    height: 30,
    borderRadius: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EDE9FE',
  },
  savedActionText: {
    color: '#6D28D9',
    fontSize: 12,
    fontWeight: '600',
  },
  removeButton: {
    backgroundColor: '#FEE2E2',
    width: 32,
    paddingHorizontal: 0,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 10,
  },
  stepBadge: {
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeText: {
    color: '#7E22CE',
    fontSize: 15,
    fontWeight: '600',
  },
  stepInfo: {
    flex: 1,
  },
  stepTitle: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '500',
  },
  stepDescription: {
    marginTop: 2,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  educationBanner: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCD34D',
    backgroundColor: '#FFFBEB',
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  educationBannerText: {
    flex: 1,
    color: '#92400E',
    fontSize: 13,
    fontWeight: '500',
  },
  educationStrong: {
    fontWeight: '700',
  },
  emptyCard: {
    minHeight: 120,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '500',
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
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  rowInputItem: {
    flex: 1,
  },
  saveCardButton: {
    marginTop: 14,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#7E22CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveCardLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  pressedButton: {
    opacity: 0.84,
  },
});
