import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend';

export default function CreateSiteScreen() {
  const router = useRouter();
  const [siteName, setSiteName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [phone, setPhone] = useState('');
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<number | null>(null);
  
  // Tax/VAT settings
  const [taxRegion, setTaxRegion] = useState('');
  const [vatRate, setVatRate] = useState<'standard' | 'reduced' | 'zero' | 'none'>('standard');
  
  const vatOptions = [
    { value: 'standard', label: 'Standard VAT', description: 'Regular tax rate for most goods' },
    { value: 'reduced', label: 'Reduced VAT', description: 'Lower rate for specific items' },
    { value: 'zero', label: 'Zero VAT', description: 'Zero-rated but VAT registered' },
    { value: 'none', label: 'No VAT', description: 'VAT exempt or not registered' },
  ];

  useEffect(() => {
    loadOrganizations();
  }, []);

  const loadOrganizations = async () => {
    const orgs = await backendService.getOrganizations();
    setOrganizations(orgs);
    if (orgs.length > 0) {
      setSelectedOrgId(orgs[0].id!);
    }
  };

  const handleCreate = async () => {
    if (!siteName.trim() || !selectedOrgId) {
      Alert.alert('Validation Error', 'Site name and organization are required');
      return;
    }
    
    const siteData = {
      name: siteName,
      organization_id: selectedOrgId,
      address,
      city,
      postal_code: postalCode,
      country,
      phone,
      tax_region: taxRegion || country,
      vat_rate: vatRate,
    };
    
    console.log('Creating site:', siteData);
    
    Alert.alert(
      'Site Created!',
      `"${siteName}" has been created successfully`,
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
        <Text style={styles.headerTitle}>New Site/Location</Text>
        <Pressable onPress={handleCreate}>
          <Ionicons name="checkmark" size={28} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          {organizations.length === 0 ? (
            <View style={styles.warningCard}>
              <Ionicons name="warning" size={24} color={COLORS.accent} />
              <Text style={styles.warningText}>
                No organizations found. Please create an organization first.
              </Text>
              <Pressable 
                style={styles.warningButton}
                onPress={() => router.push('/(auth)/organizations')}
              >
                <Text style={styles.warningButtonText}>Create Organization</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Organization *</Text>
                <View style={styles.orgSelector}>
                  {organizations.map((org) => (
                    <Pressable
                      key={org.id}
                      style={[
                        styles.orgOption,
                        selectedOrgId === org.id && styles.orgOptionActive
                      ]}
                      onPress={() => setSelectedOrgId(org.id!)}
                    >
                      <Ionicons 
                        name={selectedOrgId === org.id ? "radio-button-on" : "radio-button-off"} 
                        size={20} 
                        color={selectedOrgId === org.id ? COLORS.primary : COLORS.textMuted} 
                      />
                      <Text style={[
                        styles.orgOptionText,
                        selectedOrgId === org.id && styles.orgOptionTextActive
                      ]}>
                        {org.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Site Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Main Kitchen, Downtown Branch, etc."
                  placeholderTextColor={COLORS.textMuted}
                  value={siteName}
                  onChangeText={setSiteName}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="123 Main Street"
                  placeholderTextColor={COLORS.textMuted}
                  value={address}
                  onChangeText={setAddress}
                />
              </View>

              <View style={styles.row}>
                <View style={[styles.inputContainer, styles.flex2]}>
                  <Text style={styles.label}>City</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="New York"
                    placeholderTextColor={COLORS.textMuted}
                    value={city}
                    onChangeText={setCity}
                  />
                </View>

                <View style={[styles.inputContainer, styles.flex1]}>
                  <Text style={styles.label}>Postal Code</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="10001"
                    placeholderTextColor={COLORS.textMuted}
                    value={postalCode}
                    onChangeText={setPostalCode}
                  />
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Country</Text>
                <TextInput
                  style={styles.input}
                  placeholder="USA"
                  placeholderTextColor={COLORS.textMuted}
                  value={country}
                  onChangeText={setCountry}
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

              <Pressable style={styles.saveButton} onPress={handleCreate}>
                <Text style={styles.saveButtonText}>Create Site</Text>
              </Pressable>
            </>
          )}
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
    marginLeft: 4,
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  orgSelector: {
    gap: 8,
  },
  orgOption: {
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
  orgOptionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  orgOptionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  orgOptionTextActive: {
    color: COLORS.foreground,
    fontWeight: '600',
  },
  warningCard: {
    backgroundColor: COLORS.accent + '20',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  warningText: {
    fontSize: 14,
    color: COLORS.foreground,
    textAlign: 'center',
  },
  warningButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  warningButtonText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '600',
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

