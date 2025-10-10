import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import { confirmDelete } from '../src/utils/confirmDelete';

export default function EditSiteScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  const [siteName, setSiteName] = useState(params.name as string || '');
  const [address, setAddress] = useState(params.address as string || '');
  const [city, setCity] = useState(params.city as string || '');
  const [country, setCountry] = useState(params.country as string || '');
  const [taxRegion, setTaxRegion] = useState(params.tax_region as string || '');
  const [vatRate, setVatRate] = useState<'standard' | 'reduced' | 'zero' | 'none'>(
    (params.vat_rate as any) || 'standard'
  );
  const [active, setActive] = useState(params.active === 'true' || params.active === true);
  
  const vatOptions = [
    { value: 'standard', label: 'Standard VAT', description: 'Regular tax rate for most goods' },
    { value: 'reduced', label: 'Reduced VAT', description: 'Lower rate for specific items' },
    { value: 'zero', label: 'Zero VAT', description: 'Zero-rated but VAT registered' },
    { value: 'none', label: 'No VAT', description: 'VAT exempt or not registered' },
  ];

  const handleSave = async () => {
    if (!siteName.trim()) {
      Alert.alert('Validation Error', 'Site name is required');
      return;
    }
    
    const siteData = {
      id: params.id,
      name: siteName,
      address,
      city,
      country,
      tax_region: taxRegion || country,
      vat_rate: vatRate,
      active,
    };
    
    console.log('Updating site:', siteData);
    
    Alert.alert('Success', 'Site updated successfully', [
      { text: 'OK', onPress: () => router.back() }
    ]);
  };

  const handleDelete = () => {
    confirmDelete({
      title: 'Delete Site',
      message: `Are you sure you want to delete ${siteName}?`,
      itemName: siteName,
      consequences: 'All data associated with this site will be affected.',
      onConfirm: async () => {
        console.log('✅ Site deleted (feature pending)');
        Alert.alert('Success', 'Site deleted', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit Site</Text>
        <Pressable onPress={handleDelete}>
          <Ionicons name="trash-outline" size={24} color={COLORS.error} />
        </Pressable>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Basic Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Site Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Main Kitchen"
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
            <View style={[styles.inputContainer, styles.flex1]}>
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
              <Text style={styles.label}>Country</Text>
              <TextInput
                style={styles.input}
                placeholder="USA"
                placeholderTextColor={COLORS.textMuted}
                value={country}
                onChangeText={setCountry}
              />
            </View>
          </View>
        </View>

        {/* Tax Settings */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="receipt" size={20} color={COLORS.accent} />
            <Text style={styles.sectionTitle}>Tax & VAT Settings</Text>
          </View>
          <Text style={styles.helpText}>
            Configure tax settings specific to this location
          </Text>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Tax Region</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., New York, EU, UK"
              placeholderTextColor={COLORS.textMuted}
              value={taxRegion}
              onChangeText={setTaxRegion}
            />
            <Text style={styles.fieldHelp}>
              Tax region determines applicable rates
            </Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>VAT Rate Type</Text>
            <View style={styles.vatGrid}>
              {vatOptions.map((option) => (
                <Pressable
                  key={option.value}
                  style={[
                    styles.vatOption,
                    vatRate === option.value && styles.vatOptionActive
                  ]}
                  onPress={() => setVatRate(option.value as any)}
                >
                  <View style={styles.vatRadio}>
                    <Ionicons
                      name={vatRate === option.value ? "radio-button-on" : "radio-button-off"}
                      size={20}
                      color={vatRate === option.value ? COLORS.primary : COLORS.textMuted}
                    />
                  </View>
                  <View style={styles.vatInfo}>
                    <Text style={[
                      styles.vatLabel,
                      vatRate === option.value && styles.vatLabelActive
                    ]}>
                      {option.label}
                    </Text>
                    <Text style={styles.vatDescription}>{option.description}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Status</Text>
          
          <Pressable
            style={styles.toggleRow}
            onPress={() => setActive(!active)}
          >
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleLabel}>Active Site</Text>
              <Text style={styles.toggleDescription}>
                {active ? 'This site is active and available' : 'This site is inactive'}
              </Text>
            </View>
            <View style={[styles.toggle, active && styles.toggleActive]}>
              <View style={[styles.toggleThumb, active && styles.toggleThumbActive]} />
            </View>
          </Pressable>
        </View>

        <Pressable style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Save Changes</Text>
        </Pressable>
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
  contentContainer: {
    padding: 24,
    gap: 24,
  },
  section: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  helpText: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
    marginTop: -8,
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
  fieldHelp: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: -4,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  vatGrid: {
    gap: 8,
  },
  vatOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  vatOptionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  vatRadio: {
    paddingTop: 2,
  },
  vatInfo: {
    flex: 1,
  },
  vatLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  vatLabelActive: {
    color: COLORS.foreground,
    fontWeight: '700',
  },
  vatDescription: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleInfo: {
    flex: 1,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  toggleDescription: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.border,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleActive: {
    backgroundColor: COLORS.primary,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.background,
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
});

