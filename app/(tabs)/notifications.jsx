import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { notificationInsights } from '@/data/mock-data';

const READ_NOTIFICATIONS_KEY = '@finance/notifications/read';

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

export default function NotificationsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [readIds, setReadIds] = useState([]);

  const unreadCount = useMemo(
    () => notificationInsights.filter((item) => !readIds.includes(item.id)).length,
    [readIds]
  );

  useEffect(() => {
    let cancelled = false;

    async function loadReadNotifications() {
      try {
        const raw = await AsyncStorage.getItem(READ_NOTIFICATIONS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (!cancelled) {
          setReadIds(Array.isArray(parsed) ? parsed : []);
        }
      } catch {
        if (!cancelled) {
          setReadIds([]);
        }
      }
    }

    loadReadNotifications();

    return () => {
      cancelled = true;
    };
  }, []);

  async function persistReadIds(nextReadIds) {
    setReadIds(nextReadIds);
    await AsyncStorage.setItem(READ_NOTIFICATIONS_KEY, JSON.stringify(nextReadIds));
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

  function onCurrentNotificationsPress() {
    Alert.alert('Notifications', 'You are already on the notifications page.');
  }

  function openAssistant() {
    router.push('/(tabs)/assistant');
  }

  async function toggleRead(notificationId) {
    const isRead = readIds.includes(notificationId);
    const next = isRead ? readIds.filter((id) => id !== notificationId) : [...readIds, notificationId];
    await persistReadIds(next);
  }

  async function markAllAsRead() {
    const allIds = notificationInsights.map((item) => item.id);
    await persistReadIds(allIds);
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
            <HeaderAction icon="notifications-outline" onPress={onCurrentNotificationsPress} active />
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
          <View style={styles.topInfoLeft}>
            <View style={styles.topInfoIconWrap}>
              <Ionicons name="notifications-outline" size={26} color="#8B24EB" />
            </View>
            <View>
              <Text style={styles.topInfoTitle}>Notifications & Insights</Text>
              <Text style={styles.topInfoSubtitle}>Smart spending analysis</Text>
            </View>
          </View>

          {unreadCount > 0 && (
            <Pressable onPress={markAllAsRead}>
              <Text style={styles.markAllText}>Mark all</Text>
            </Pressable>
          )}
        </View>

        {notificationInsights.map((item) => {
          const isRead = readIds.includes(item.id);

          return (
            <Pressable
              key={item.id}
              onPress={() => toggleRead(item.id)}
              style={({ pressed }) => [
                styles.notificationCard,
                { backgroundColor: item.cardBg, borderColor: item.cardBorder },
                isRead && styles.readCard,
                pressed && styles.pressedButton,
              ]}>
              <View style={[styles.notificationIconWrap, { backgroundColor: item.iconBg }]}>
                <Ionicons name={item.icon} size={20} color="#FFFFFF" />
              </View>

              <View style={styles.notificationContent}>
                <View style={styles.titleRow}>
                  <Text style={[styles.notificationTitle, { color: item.titleColor }]}>{item.title}</Text>
                  {!isRead && <View style={styles.unreadDot} />}
                </View>
                <Text style={[styles.notificationMessage, { color: item.textColor }]}>{item.message}</Text>
                <Text style={[styles.notificationTime, { color: item.textColor }]}>{item.timeLabel}</Text>
              </View>
            </Pressable>
          );
        })}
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
    paddingHorizontal: 10,
    paddingBottom: 124,
    gap: 12,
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
  topInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topInfoIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topInfoTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '500',
  },
  topInfoSubtitle: {
    marginTop: 2,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  markAllText: {
    color: '#6D28D9',
    fontSize: 13,
    fontWeight: '600',
  },
  notificationCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  readCard: {
    opacity: 0.72,
  },
  notificationIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#EF4444',
  },
  notificationMessage: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '500',
  },
  notificationTime: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '500',
  },
  pressedButton: {
    opacity: 0.86,
  },
});
