import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';

export default function CreateSupplierScreen() {
  const router = useRouter();
  const [supplierName, setSupplierName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [orderCutTime, setOrderCutTime] = useState('14:00');
  const [notes, setNotes] = useState('');

  const handleCreate = async () => {
    if (!supplierName.trim()) {
      Alert.alert('Validation Error', 'Supplier name is required');
      return;
    }

    const supplierData = {
      name: supplierName,
      email,
      phone,
      address,
      order_cut_time: orderCutTime,
      notes,
      created_at: new Date().toISOString(),
    };

    console.log('Creating supplier:', supplierData);

    Alert.alert(
      'Supplier Created!',
      `"${supplierName}" has been added to your suppliers`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>New Supplier</Text>
        <Pressable onPress={handleCreate}>
          <Ionicons name="checkmark" size={28} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          <View style={styles.logoSection}>
            <View style={styles.logoPlaceholder}>
              <Ionicons name="camera" size={32} color={COLORS.textMuted} />
              <Text style={styles.logoText}>Tap to add logo</Text>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Supplier Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Fresh Foods Co."
              placeholderTextColor={COLORS.textMuted}
              value={supplierName}
              onChangeText={setSupplierName}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="orders@supplier.com"
              placeholderTextColor={COLORS.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Phone</Text>
            <TextInput
              style={styles.input}
              placeholder="+1 (555) 123-4567"
              placeholderTextColor={COLORS.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Address</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="123 Main St, City, Country"
              placeholderTextColor={COLORS.textMuted}
              value={address}
              onChangeText={setAddress}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Order Cut-off Time</Text>
            <TextInput
              style={styles.input}
              placeholder="14:00"
              placeholderTextColor={COLORS.textMuted}
              value={orderCutTime}
              onChangeText={setOrderCutTime}
            />
            <Text style={styles.helpText}>
              Orders placed after this time will be processed next day
            </Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Delivery days, special requirements..."
              placeholderTextColor={COLORS.textMuted}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={4}
            />
          </View>

          <Pressable style={styles.saveButton} onPress={handleCreate}>
            <Text style={styles.saveButtonText}>Create Supplier</Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    backgroundColor: COLORS.backgroundLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  content: {
    flex: 1,
  },
  form: {
    padding: 24,
    gap: 20,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoText: {
    fontSize: 12,
    color: COLORS.textMuted,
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
  textArea: {
    height: 80,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: 4,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
});

