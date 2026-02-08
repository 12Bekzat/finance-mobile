import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { recentTransactions } from '@/data/mock-data';

function formatMoney(amount) {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ListScreen() {
  const params = useLocalSearchParams();
  const [filter, setFilter] = useState(params.type === 'income' || params.type === 'expense' ? params.type : 'all');

  const filteredTransactions = useMemo(() => {
    if (filter === 'income') {
      return recentTransactions.filter((item) => item.amount > 0);
    }

    if (filter === 'expense') {
      return recentTransactions.filter((item) => item.amount < 0);
    }

    return recentTransactions;
  }, [filter]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Transactions</Text>

      <View style={styles.filterRow}>
        <Pressable
          onPress={() => setFilter('all')}
          style={[styles.filterButton, filter === 'all' && styles.filterActive]}>
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>All</Text>
        </Pressable>
        <Pressable
          onPress={() => setFilter('income')}
          style={[styles.filterButton, filter === 'income' && styles.filterActive]}>
          <Text style={[styles.filterText, filter === 'income' && styles.filterTextActive]}>Income</Text>
        </Pressable>
        <Pressable
          onPress={() => setFilter('expense')}
          style={[styles.filterButton, filter === 'expense' && styles.filterActive]}>
          <Text style={[styles.filterText, filter === 'expense' && styles.filterTextActive]}>Expenses</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        {filteredTransactions.map((item) => {
          const isIncome = item.amount > 0;

          return (
            <View key={item.id} style={styles.row}>
              <View style={[styles.iconWrap, { backgroundColor: `${item.iconColor}20` }]}>
                <Ionicons name={item.icon} size={18} color={item.iconColor} />
              </View>

              <View style={styles.info}>
                <Text style={styles.name}>{item.title}</Text>
                <Text style={styles.meta}>
                  {item.category} • {item.payment} • {item.date}
                </Text>
              </View>

              <Text style={[styles.amount, isIncome ? styles.income : styles.expense]}>
                {isIncome ? '+' : '-'}
                {formatMoney(Math.abs(item.amount))}
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    padding: 16,
    gap: 12,
    paddingBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },
  filterRow: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    gap: 6,
  },
  filterButton: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterActive: {
    backgroundColor: '#6D28D9',
  },
  filterText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  info: {
    flex: 1,
  },
  name: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '600',
  },
  meta: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
  },
  income: {
    color: '#16A34A',
  },
  expense: {
    color: '#DC2626',
  },
});
