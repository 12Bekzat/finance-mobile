import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

export default function AddScreen() {
  const [type, setType] = useState('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');

  function handleSave() {
    if (!title.trim() || !amount.trim()) {
      Alert.alert('Missing fields', 'Please fill title and amount.');
      return;
    }

    Alert.alert('Saved', `${type === 'income' ? 'Income' : 'Expense'} "${title}" saved successfully.`);
    setTitle('');
    setAmount('');
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Add Transaction</Text>

      <View style={styles.typeRow}>
        <Pressable
          onPress={() => setType('expense')}
          style={[styles.typeButton, type === 'expense' && styles.typeButtonActive]}>
          <Text style={[styles.typeLabel, type === 'expense' && styles.typeLabelActive]}>Expense</Text>
        </Pressable>
        <Pressable
          onPress={() => setType('income')}
          style={[styles.typeButton, type === 'income' && styles.typeButtonActive]}>
          <Text style={[styles.typeLabel, type === 'income' && styles.typeLabelActive]}>Income</Text>
        </Pressable>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Title</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Grocery Shopping"
          placeholderTextColor="#94A3B8"
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Amount</Text>
        <TextInput
          style={styles.input}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
          placeholderTextColor="#94A3B8"
        />
      </View>

      <Pressable style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]} onPress={handleSave}>
        <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
        <Text style={styles.saveLabel}>Save</Text>
      </Pressable>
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
    paddingBottom: 24,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },
  typeRow: {
    flexDirection: 'row',
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    padding: 4,
    gap: 6,
  },
  typeButton: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#6D28D9',
  },
  typeLabel: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  typeLabelActive: {
    color: '#FFFFFF',
  },
  field: {
    gap: 6,
  },
  label: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    color: '#0F172A',
    fontSize: 14,
  },
  saveButton: {
    marginTop: 4,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#6D28D9',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  saveLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.86,
  },
});
