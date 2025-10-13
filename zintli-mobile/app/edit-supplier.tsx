import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';
import { CountryRegionPicker } from '../src/components/CountryRegionPicker';

export default function EditSupplierScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const supplierId = params.id as string;
  const supplierNameParam = params.name as string;

  const [supplierName, setSupplierName] = useState(supplierNameParam || '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [regionCode, setRegionCode] = useState<string | undefined>(undefined);
  const [orderCutTime, setOrderCutTime] = useState('14:00');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    // Load supplier data from params or storage
    if (params.email) setEmail(params.email as string);
    if (params.phone) setPhone(params.phone as string);
    if (params.address) setAddress(params.address as string);
    if (params.country) {
      // Convert country name to code if needed
      const countryNameToCode: Record<string, string> = {
        'United States': 'US', 'United Kingdom': 'GB', 'France': 'FR',
        'Germany': 'DE', 'Spain': 'ES', 'Italy': 'IT', 'Netherlands': 'NL',
      };
      const country = params.country as string;
      setCountryCode(countryNameToCode[country] || country);
    }
    if (params.region) setRegionCode(params.region as string);
    console.log('📝 Editing supplier:', supplierId, supplierNameParam);
  }, []);

  const handleSave = async () => {
    if (!supplierName.trim()) {
      Alert.alert('Error', 'Supplier name is required');
      return;
    }

    try {
      // Build description string (same format as create)
      const countries: Record<string, string> = {
        'US': 'United States', 'GB': 'United Kingdom', 'FR': 'France', 
        'DE': 'Germany', 'ES': 'Spain', 'IT': 'Italy', 'NL': 'Netherlands',
        // Add more as needed
      };
      const countryName = countries[countryCode] || countryCode;

      const supplierData = {
        name: supplierName,
        notes: `Email: ${email}, Phone: ${phone}, Address: ${address}, Country: ${countryName}, Region: ${regionCode || ''}, Order Cut Time: ${orderCutTime}, Notes: ${notes}`,
      };

      await backendService.updateSupplier(Number(supplierId), supplierData);
      
      Alert.alert('Success', 'Supplier updated successfully', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      console.error('❌ Failed to update supplier:', error);
      Alert.alert('Error', error.message || 'Failed to update supplier');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit Supplier</Text>
        <Pressable onPress={handleSave}>
          <Ionicons name="checkmark" size={28} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Supplier Name *</Text>
            <TextInput
              style={styles.input}
              value={supplierName}
              onChangeText={setSupplierName}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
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
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Address</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={address}
              onChangeText={setAddress}
              multiline
              numberOfLines={3}
              placeholder="123 Main St, City"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Country *</Text>
            <TextInput
              style={styles.input}
              value={country}
              onChangeText={setCountry}
              placeholder="e.g., Netherlands, United States, Canada"
              placeholderTextColor={COLORS.textMuted}
            />
            <Text style={styles.helpText}>
              Required for automatic tax rate assignment
            </Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>State/Province/Region</Text>
            <TextInput
              style={styles.input}
              value={region}
              onChangeText={setRegion}
              placeholder="e.g., California, Ontario, New York"
              placeholderTextColor={COLORS.textMuted}
            />
            <Text style={styles.helpText}>
              Optional: For countries with state-specific tax rates (US, Canada)
            </Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Order Cut-off Time</Text>
            <TextInput
              style={styles.input}
              value={orderCutTime}
              onChangeText={setOrderCutTime}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={4}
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

