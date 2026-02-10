import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';
import { CountryRegionPicker } from '../src/components/CountryRegionPicker';

export default function CreateSiteScreen() {
  const router = useRouter();
  const [siteName, setSiteName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [regionCode, setRegionCode] = useState<string | undefined>(undefined);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<number | null>(null);
  const [taxRates, setTaxRates] = useState<any[]>([]);

  useEffect(() => {
    loadOrganizations();
  }, []);

  useEffect(() => {
    if (countryCode) {
      loadTaxRatesForRegion();
    }
  }, [countryCode, regionCode]);

  const loadOrganizations = async () => {
    try {
      const orgs = await backendService.getOrganizations();
      console.log('📋 Loaded organizations:', orgs?.length || 0, orgs);
      setOrganizations(Array.isArray(orgs) ? orgs : []);
      
      if (orgs && orgs.length > 0) {
        setSelectedOrgId(orgs[0].id!);
      } else {
        // No organizations exist - user needs to create one first
        Alert.alert(
          'No Organizations Found',
          'You need to create an organization first before creating sites. Would you like to create one now?',
          [
            { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
            { text: 'Create Organization', onPress: () => router.push('/(auth)/organizations') }
          ]
        );
      }
    } catch (error) {
      console.error('Failed to load organizations:', error);
      setOrganizations([]);
      Alert.alert(
        'Error',
        'Failed to load organizations. Please try again.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    }
  };

  const loadTaxRatesForRegion = async () => {
    try {
      const allRates = await backendService.getTaxRates();
      const regionRates = allRates.filter((rate: any) => {
        const region = rate.taxRegion;
        if (regionCode) {
          return region.countryCode === countryCode && region.stateCode === regionCode;
        }
        return region.countryCode === countryCode && !region.state;
      });
      setTaxRates(regionRates);
      console.log('📊 Loaded tax rates for region:', regionRates.length);
    } catch (error) {
      console.error('Failed to load tax rates:', error);
    }
  };

  const handleCreate = async () => {
    if (!siteName.trim()) {
      Alert.alert('Validation Error', 'Site name is required');
      return;
    }

    if (!selectedOrgId) {
      Alert.alert('Validation Error', 'Please select an organization first');
      return;
    }

    if (!countryCode) {
      Alert.alert('Validation Error', 'Country is required');
      return;
    }
    
    const siteData = {
      name: siteName,
      organization: selectedOrgId,
      address: `${address}${city ? ', ' + city : ''}${postalCode ? ', ' + postalCode : ''}`,
      country: countryCode,
      region: regionCode || '',
      city,
      postalCode,
      is_active: true,
    };
    
    try {
      console.log('Creating site with data:', siteData);
      const response = await backendService.createSite(siteData);
      console.log('Site creation response:', response);
      
      if (response && response.id) {
        Alert.alert(
          'Site Created!',
          `"${siteName}" has been created successfully with ID: ${response.id}`,
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        Alert.alert('Error', 'Site creation failed - no ID returned');
      }
    } catch (error) {
      console.error('Site creation error:', error);
      Alert.alert('Error', `Site creation failed: ${error.message}`);
    }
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

              {/* Location & Tax Region */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Location & Tax Region</Text>
                <Text style={styles.sectionSubtitle}>
                  Select country and region to automatically assign tax rates
                </Text>

                <CountryRegionPicker
                  label="Country/Region"
                  selectedCountry={countryCode}
                  selectedRegion={regionCode}
                  onCountryChange={setCountryCode}
                  onRegionChange={setRegionCode}
                  required={true}
                />

                {taxRates.length > 0 && (
                  <View style={styles.taxPreviewCard}>
                    <View style={styles.taxPreviewHeader}>
                      <Ionicons name="calculator-outline" size={20} color={COLORS.primary} />
                      <Text style={styles.taxPreviewTitle}>
                        Tax Rates for This Location
                      </Text>
                    </View>
                    {taxRates.map((rate: any, index: number) => (
                      <View key={index} style={styles.taxPreviewRow}>
                        <Text style={styles.taxPreviewLabel}>{rate.rateName}</Text>
                        <Text style={styles.taxPreviewValue}>{rate.ratePercentage.toFixed(2)}%</Text>
                      </View>
                    ))}
                    <View style={styles.taxPreviewNote}>
                      <Ionicons name="information-circle" size={14} color={COLORS.accent} />
                      <Text style={styles.taxPreviewNoteText}>
                        These rates are automatically assigned from the selected region
                      </Text>
                    </View>
                  </View>
                )}
              </View>


              <Pressable 
                style={[
                  styles.saveButton, 
                  (!selectedOrgId || organizations.length === 0) && styles.saveButtonDisabled
                ]} 
                onPress={handleCreate}
                disabled={!selectedOrgId || organizations.length === 0}
              >
                <Text style={[
                  styles.saveButtonText,
                  (!selectedOrgId || organizations.length === 0) && styles.saveButtonTextDisabled
                ]}>
                  {organizations.length === 0 ? 'No Organizations Available' : 'Create Site'}
                </Text>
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
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: -8,
  },
  taxPreviewCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  taxPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  taxPreviewTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  taxPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  taxPreviewLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  taxPreviewValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  taxPreviewNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accent + '15',
    padding: 10,
    borderRadius: 8,
    marginTop: 4,
  },
  taxPreviewNoteText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.foreground,
    lineHeight: 16,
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
  saveButtonDisabled: {
    backgroundColor: COLORS.textMuted,
    opacity: 0.6,
  },
  saveButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
  saveButtonTextDisabled: {
    color: COLORS.textMuted,
  },
});

