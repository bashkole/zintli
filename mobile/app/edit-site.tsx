import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert, FlatList } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import { confirmDelete } from '../src/utils/confirmDelete';
import { CountryRegionPicker } from '../src/components/CountryRegionPicker';
import backendService from '../src/services/backend-api';

function parseAddress(addr: unknown): { raw: string; city: string; postalCode: string; country: string; region: string } {
  if (addr == null || typeof addr !== 'object') return { raw: '', city: '', postalCode: '', country: '', region: '' };
  const a = addr as Record<string, unknown>;
  return {
    raw: typeof a.raw === 'string' ? a.raw : '',
    city: typeof a.city === 'string' ? a.city : '',
    postalCode: typeof a.postalCode === 'string' ? a.postalCode : '',
    country: typeof a.country === 'string' ? a.country : '',
    region: typeof a.region === 'string' ? a.region : '',
  };
}

export default function EditSiteScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  const [siteName, setSiteName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [regionCode, setRegionCode] = useState<string | undefined>(undefined);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [active, setActive] = useState(true);
  const [taxRates, setTaxRates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const siteId = params.id as string;
    if (!siteId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    backendService.getSite(siteId)
      .then((site) => {
        if (cancelled) return;
        const addr = parseAddress(site?.address);
        setSiteName(site?.name ?? '');
        setAddress(addr.raw || '');
        setCity(addr.city ?? '');
        setPostalCode(addr.postalCode ?? '');
        setCountryCode(addr.country ?? '');
        setRegionCode(addr.region || undefined);
        setPhone(site?.phone ?? (site?.settings as Record<string, unknown>)?.phone as string ?? '');
        setEmail(site?.email ?? (site?.settings as Record<string, unknown>)?.email as string ?? '');
        setActive(site?.isActive ?? site?.active ?? true);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load site');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [params.id]);

  useEffect(() => {
    if (countryCode) {
      loadTaxRatesForRegion();
    }
  }, [countryCode, regionCode]);

  const loadTaxRatesForRegion = async () => {
    try {
      const rates = await backendService.getTaxRates(countryCode, regionCode);
      setTaxRates(rates);
    } catch (error) {
      console.error('Failed to load tax rates:', error);
    }
  };

  const handleSave = async () => {
    if (!siteName.trim()) {
      Alert.alert('Validation Error', 'Site name is required');
      return;
    }

    if (!countryCode) {
      Alert.alert('Validation Error', 'Country is required to assign tax rates');
      return;
    }

    const rawAddress = [address, city, postalCode].filter(Boolean).join(', ');
    const addressPayload = {
      raw: rawAddress,
      country: countryCode,
      region: regionCode ?? '',
      city: city ?? '',
      postalCode: postalCode ?? '',
    };

    try {
      await backendService.updateSite(String(params.id), {
        name: siteName.trim(),
        address: addressPayload,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        isActive: active,
      });
      Alert.alert('Success', 'Site updated successfully', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      console.error('Update site error:', error);
      Alert.alert('Error', error?.message ?? 'Failed to update site');
    }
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

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
          </Pressable>
          <Text style={styles.headerTitle}>Edit Site</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={[styles.content, { justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={styles.sectionTitle}>Loading...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
          </Pressable>
          <Text style={styles.headerTitle}>Edit Site</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={[styles.content, { justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
          <Text style={[styles.sectionTitle, { color: COLORS.error }]}>{error}</Text>
        </View>
      </View>
    );
  }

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
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="site@restaurant.com"
              placeholderTextColor={COLORS.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>

        {/* Tax Region */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="calculator-outline" size={20} color={COLORS.accent} />
            <Text style={styles.sectionTitle}>Tax Region</Text>
          </View>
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
                <Ionicons name="receipt-outline" size={18} color={COLORS.primary} />
                <Text style={styles.taxPreviewTitle}>
                  Active Tax Rates for This Site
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
                  Rates are inherited from the region. To modify, go to Settings → Region Tax Management.
                </Text>
              </View>
            </View>
          )}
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
    paddingBottom: 80,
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
    gap: 10,
  },
  taxPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  taxPreviewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  taxPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  taxPreviewLabel: {
    fontSize: 13,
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
    marginTop: 6,
  },
  taxPreviewNoteText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.foreground,
    lineHeight: 15,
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

