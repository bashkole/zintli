import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert, Switch } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';

export default function ManageSupplierAccountScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const supplierName = params.supplierName as string;

  const [accountNumber, setAccountNumber] = useState('ACC-001');
  const [user, setUser] = useState('Admin User');
  const [site, setSite] = useState('Main Kitchen');
  const [creditLimit, setCreditLimit] = useState('5000.00');
  const [paymentTerms, setPaymentTerms] = useState('Net 30');
  const [isActive, setIsActive] = useState(true);

  const handleSave = () => {
    Alert.alert('Success', 'Account updated successfully');
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Account',
      `Are you sure you want to delete account ${accountNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Deleted', 'Account removed', [
              { text: 'OK', onPress: () => router.back() }
            ]);
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Manage Account</Text>
        <Pressable onPress={handleDelete}>
          <Ionicons name="trash-outline" size={24} color={COLORS.error} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          <View style={styles.supplierCard}>
            <Ionicons name="business" size={24} color={COLORS.primary} />
            <View>
              <Text style={styles.supplierLabel}>Supplier</Text>
              <Text style={styles.supplierName}>{supplierName}</Text>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Account Number *</Text>
            <TextInput
              style={styles.input}
              value={accountNumber}
              onChangeText={setAccountNumber}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Linked User</Text>
            <TextInput
              style={styles.input}
              value={user}
              onChangeText={setUser}
              editable={false}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Linked Site</Text>
            <TextInput
              style={styles.input}
              value={site}
              onChangeText={setSite}
              editable={false}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Credit Limit ($)</Text>
            <TextInput
              style={styles.input}
              value={creditLimit}
              onChangeText={setCreditLimit}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Payment Terms</Text>
            <TextInput
              style={styles.input}
              value={paymentTerms}
              onChangeText={setPaymentTerms}
            />
          </View>

          <View style={styles.switchContainer}>
            <Text style={styles.switchLabel}>Account Active</Text>
            <Switch
              value={isActive}
              onValueChange={setIsActive}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={isActive ? COLORS.background : COLORS.backgroundLight}
            />
          </View>

          <Pressable style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>Save Changes</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  content: {
    flex: 1,
  },
  form: {
    padding: 24,
    gap: 20,
  },
  supplierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.primary + '15',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  supplierLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  supplierName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginTop: 2,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  input: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.foreground,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  selector: {
    gap: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  optionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  optionTextActive: {
    color: COLORS.foreground,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.accent + '15',
    padding: 14,
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.foreground,
    lineHeight: 18,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
});

