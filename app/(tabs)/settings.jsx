import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';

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

function TipRow({ icon, text }) {
  return (
    <View style={styles.tipRow}>
      <Text style={styles.tipEmoji}>{icon}</Text>
      <Text style={styles.tipRowText}>{text}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const { user, clearLocalAuthData } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [dailyRemindersEnabled, setDailyRemindersEnabled] = useState(true);

  const userInitial = useMemo(() => {
    const sourceName = user?.fullName?.trim() || 'Demo User';
    return sourceName[0]?.toUpperCase() || 'D';
  }, [user?.fullName]);

  function openCalendar() {
    router.push('/(tabs)/calendar');
  }

  function openCards() {
    router.push('/(tabs)/cards');
  }

  function onCurrentSettingsPress() {
    Alert.alert('Settings', 'You are already on the settings page.');
  }

  function openNotifications() {
    router.push('/(tabs)/notifications');
  }

  function openStatsAssistant() {
    router.push('/(tabs)/assistant');
  }

  async function handleLogout() {
    await clearLocalAuthData();
    router.replace('/auth');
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
            <HeaderAction icon="settings-outline" onPress={onCurrentSettingsPress} active />
            <HeaderAction icon="card-outline" onPress={openCards} />
            <HeaderAction icon="notifications-outline" onPress={openNotifications} />
            <HeaderAction icon="sparkles-outline" onPress={openStatsAssistant} />
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <View style={styles.mainCard}>
          <LinearGradient colors={['#A61FF1', '#2563EB']} style={styles.avatarCircle}>
            <Text style={styles.avatarLetter}>{userInitial}</Text>
          </LinearGradient>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.fullName ?? 'Demo User'}</Text>
            <Text style={styles.userEmail}>{user?.email ?? 'demo@financemanager.com'}</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Notifications & Reminders</Text>

          <View style={styles.switchRow}>
            <View style={styles.switchMeta}>
              <Ionicons name="notifications-outline" size={24} color="#7E22CE" />
              <View>
                <Text style={styles.switchTitle}>Daily Reminders</Text>
                <Text style={styles.switchSubtitle}>Receive motivational tips</Text>
              </View>
            </View>

            <Switch
              value={dailyRemindersEnabled}
              onValueChange={setDailyRemindersEnabled}
              trackColor={{ false: '#CBD5E1', true: '#8B5CF6' }}
              thumbColor="#FFFFFF"
              ios_backgroundColor="#CBD5E1"
            />
          </View>

          <View style={styles.infoBanner}>
            <Ionicons name="information-circle-outline" size={22} color="#7E22CE" />
            <Text style={styles.infoBannerText}>
              You&apos;ll receive helpful financial tips and reminders to keep you motivated on your
              financial journey.
            </Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Financial Tips</Text>

          <TipRow icon="💡" text="Track expenses daily for better financial awareness" />
          <TipRow icon="🎯" text="Set realistic financial goals and review them regularly" />
          <TipRow icon="📊" text="Analyze your spending patterns weekly" />
          <TipRow icon="💰" text="Try to save at least 20% of your income" />
          <TipRow icon="🔔" text="Use notifications to stay motivated and on track" />
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.privacyTitleRow}>
            <Ionicons name="shield-checkmark-outline" size={22} color="#16A34A" />
            <Text style={styles.sectionTitle}>Data Privacy</Text>
          </View>
          <Text style={styles.privacyBody}>
            All your financial data is securely stored locally on your device. We do not collect,
            share, or transmit your personal information to any external servers.
          </Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Account</Text>

          <Pressable onPress={handleLogout} style={({ pressed }) => [styles.logoutButton, pressed && styles.pressedButton]}>
            <Ionicons name="log-out-outline" size={24} color="#EF4444" />
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>

          <Text style={styles.logoutNote}>Note: Logging out will clear all your data from this device</Text>
        </View>

        <View style={styles.footerBrand}>
          <Text style={styles.footerBrandTop}>Finance Manager v1.0</Text>
          <Text style={styles.footerBrandBottom}>Personal Finance Management</Text>
        </View>

        <View style={styles.disclaimerCard}>
          <View style={styles.disclaimerHeader}>
            <View style={styles.disclaimerBadge}>
              <Ionicons name="school-outline" size={24} color="#D97706" />
            </View>
            <View style={styles.disclaimerTextWrap}>
              <Text style={styles.disclaimerTitle}>Educational & Non-Commercial Use</Text>
              <Text style={styles.disclaimerDescription}>
                This application is developed exclusively for educational, demonstration, and research
                purposes.
              </Text>
            </View>
          </View>

          <View style={styles.disclaimerItem}>
            <Ionicons name="shield-outline" size={20} color="#D97706" />
            <Text style={styles.disclaimerItemText}>
              <Text style={styles.disclaimerStrong}>Simulated Transactions:</Text> All payment operations,
              card attachments, and financial transactions are completely simulated and do not involve
              real money or banking systems.
            </Text>
          </View>

          <View style={styles.disclaimerItem}>
            <Ionicons name="alert-circle-outline" size={20} color="#D97706" />
            <Text style={styles.disclaimerItemText}>
              <Text style={styles.disclaimerStrong}>No Real Banking:</Text> This app does not connect to
              any real banking institutions, does not process actual payments, and does not require
              genuine financial credentials.
            </Text>
          </View>

          <View style={styles.disclaimerItem}>
            <Ionicons name="lock-closed-outline" size={20} color="#D97706" />
            <Text style={styles.disclaimerItemText}>
              <Text style={styles.disclaimerStrong}>Data Privacy:</Text> All your data is stored locally
              on your device. No personal or financial information is transmitted to external services.
            </Text>
          </View>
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
  mainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '500',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '500',
  },
  userEmail: {
    marginTop: 4,
    color: '#64748B',
    fontSize: 13,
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
  sectionTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '500',
  },
  switchRow: {
    marginTop: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  switchMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  switchTitle: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '500',
  },
  switchSubtitle: {
    marginTop: 2,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  infoBanner: {
    marginTop: 14,
    backgroundColor: '#F5F3FF',
    borderColor: '#E9D5FF',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  infoBannerText: {
    flex: 1,
    color: '#6B21A8',
    fontSize: 15,
    lineHeight: 24,
    fontWeight: '500',
  },
  tipRow: {
    marginTop: 14,
    backgroundColor: '#EFF2FA',
    borderWidth: 1,
    borderColor: '#E9D5FF',
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipEmoji: {
    fontSize: 17,
  },
  tipRowText: {
    color: '#1E3A8A',
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  privacyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  privacyBody: {
    marginTop: 10,
    color: '#334155',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },
  logoutButton: {
    marginTop: 14,
    height: 68,
    borderRadius: 18,
    backgroundColor: '#FDF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  logoutText: {
    color: '#EF4444',
    fontSize: 17,
    fontWeight: '500',
  },
  logoutNote: {
    marginTop: 12,
    textAlign: 'center',
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  footerBrand: {
    alignItems: 'center',
    paddingVertical: 8,
    gap: 4,
  },
  footerBrandTop: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  footerBrandBottom: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '500',
  },
  disclaimerCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
    borderWidth: 2,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  disclaimerHeader: {
    flexDirection: 'row',
    gap: 12,
  },
  disclaimerBadge: {
    width: 58,
    height: 58,
    borderRadius: 999,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  disclaimerTextWrap: {
    flex: 1,
  },
  disclaimerTitle: {
    color: '#92400E',
    fontSize: 16,
    fontWeight: '500',
  },
  disclaimerDescription: {
    marginTop: 8,
    color: '#B45309',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },
  disclaimerItem: {
    backgroundColor: '#FEF3C7',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  disclaimerStrong: {
    fontWeight: '700',
  },
  disclaimerItemText: {
    flex: 1,
    color: '#92400E',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },
  pressedButton: {
    opacity: 0.85,
  },
});
