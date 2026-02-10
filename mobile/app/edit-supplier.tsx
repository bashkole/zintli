import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import COLORS from '../src/constants/colors';
import { SUPPLIER_COLORS } from '../src/constants/supplierColors';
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
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [supplierColor, setSupplierColor] = useState<string | null>(null);
  const [formLoaded, setFormLoaded] = useState(false);

  // Parse the combined description string from API into individual fields
  const parseSupplierDescription = (description: string) => {
    const parts: Record<string, string> = {};
    const regex = /(\w+(?:\s+\w+)*):\s*([^,]*?)(?=,\s*\w+(?:\s+\w+)*:|$)/g;
    let match;
    while ((match = regex.exec(description)) !== null) {
      const key = match[1].toLowerCase().replace(/\s+/g, '_');
      parts[key] = match[2].trim();
    }
    return {
      email: parts.email || '',
      phone: parts.phone || '',
      address: parts.address || '',
      country: parts.country || '',
      region: parts.region || '',
      orderCutTime: parts.order_cut_time || '14:00',
      notes: parts.notes || '',
    };
  };

  const countryNameToCode: Record<string, string> = {
    'United States': 'US', 'United Kingdom': 'GB', 'France': 'FR', 'Germany': 'DE',
    'Spain': 'ES', 'Italy': 'IT', 'Netherlands': 'NL', 'Afghanistan': 'AF', 'Albania': 'AL',
    'Algeria': 'DZ', 'Argentina': 'AR', 'Australia': 'AU', 'Austria': 'AT', 'Belgium': 'BE',
    'Brazil': 'BR', 'Bulgaria': 'BG', 'Canada': 'CA', 'Chile': 'CL', 'China': 'CN',
    'Colombia': 'CO', 'Croatia': 'HR', 'Cyprus': 'CY', 'Czech Republic': 'CZ',
    'Denmark': 'DK', 'Egypt': 'EG', 'Estonia': 'EE', 'Finland': 'FI', 'Greece': 'GR',
    'Hungary': 'HU', 'Iceland': 'IS', 'India': 'IN', 'Indonesia': 'ID', 'Ireland': 'IE',
    'Israel': 'IL', 'Japan': 'JP', 'Kenya': 'KE', 'Latvia': 'LV', 'Lithuania': 'LT',
    'Luxembourg': 'LU', 'Malaysia': 'MY', 'Malta': 'MT', 'Mexico': 'MX', 'New Zealand': 'NZ',
    'Nigeria': 'NG', 'Norway': 'NO', 'Poland': 'PL', 'Portugal': 'PT', 'Romania': 'RO',
    'Russia': 'RU', 'Saudi Arabia': 'SA', 'Singapore': 'SG', 'Slovakia': 'SK',
    'Slovenia': 'SI', 'South Africa': 'ZA', 'South Korea': 'KR', 'Sweden': 'SE',
    'Switzerland': 'CH', 'Taiwan': 'TW', 'Thailand': 'TH', 'Turkey': 'TR',
    'Ukraine': 'UA', 'United Arab Emirates': 'AE', 'Vietnam': 'VN',
  };

  useEffect(() => {
    let cancelled = false;
    const loadSupplier = async () => {
      if (!supplierId) return;
      try {
        const detail = await backendService.getSupplierDetail(supplierId);
        if (cancelled || !detail) return;
        setSupplierName(detail.name ?? supplierNameParam ?? '');
        const logo = detail.logoUri ?? detail.logo_uri ?? null;
        setLogoUri(logo && typeof logo === 'string' ? logo : null);
        if (detail.color) setSupplierColor(detail.color);
        const desc = detail.description ?? detail.notes ?? '';
        const parsed = parseSupplierDescription(desc);
        setEmail(parsed.email || detail.email || '');
        setPhone(parsed.phone || detail.phone || '');
        setAddress(parsed.address || detail.address || '');
        setRegionCode(parsed.region || detail.region || undefined);
        setOrderCutTime(parsed.orderCutTime || '14:00');
        setNotes(parsed.notes);
        const countryVal = parsed.country || detail.country || '';
        const code = countryVal ? (countryNameToCode[countryVal] || countryVal) : '';
        setCountryCode(code);
      } catch (e) {
        if (!cancelled) {
          const p = params as Record<string, string | undefined>;
          if (p.email) setEmail(p.email);
          if (p.phone) setPhone(p.phone);
          if (p.address) setAddress(p.address);
          if (p.region) setRegionCode(p.region);
          if (p.logo) setLogoUri(p.logo);
          if (p.color) setSupplierColor(p.color);
          if (p.country) setCountryCode(countryNameToCode[p.country] || p.country);
        }
      } finally {
        if (!cancelled) setFormLoaded(true);
      }
    };
    loadSupplier();
    return () => { cancelled = true; };
  }, [supplierId]);

  const handlePickLogo = async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera roll permissions to upload a logo');
        return;
      }

      // Launch image picker (no crop screen - avoids broken preview/select on some devices)
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        setLogoUri(result.assets[0].uri);
        console.log('Logo selected:', result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking logo:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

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
        logo_uri: logoUri,
        color: supplierColor || undefined,
      };

      await backendService.updateSupplier(supplierId, supplierData);
      
      Alert.alert('Success', 'Supplier updated successfully', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      console.error('❌ Failed to update supplier:', error);
      Alert.alert('Error', error.message || 'Failed to update supplier');
    }
  };

  const handleDelete = () => {
    console.log('🗑️ Delete supplier called with:', { supplierId, supplierName });
    
    if (!supplierId) {
      console.error('❌ Supplier ID is missing from params');
      Alert.alert('Error', 'Invalid supplier ID: ID is missing');
      return;
    }
    
    // Supplier IDs are UUIDs (strings), not numbers
    const id = String(supplierId);
    if (!id || id.trim() === '') {
      console.error('❌ Supplier ID is invalid:', supplierId);
      Alert.alert('Error', `Invalid supplier ID: "${supplierId}"`);
      return;
    }
    
    console.log('✅ Valid supplier ID for deletion:', id);

    Alert.alert(
      'Delete Supplier',
      `Are you sure you want to delete "${supplierName}"?\n\nThis will permanently remove:\n• All supplier accounts\n• All linked products\n• All order history\n\nThis action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Supplier',
          style: 'destructive',
          onPress: async () => {
            try {
              await backendService.deleteSupplier(id);
              Alert.alert('Success', 'Supplier deleted successfully', [
                { text: 'OK', onPress: () => router.back() }
              ]);
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete supplier');
            }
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
          <Ionicons name="close" size={28} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit Supplier</Text>
        <Pressable onPress={handleSave}>
          <Ionicons name="checkmark" size={28} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        {!formLoaded ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading supplier...</Text>
          </View>
        ) : (
        <View style={styles.form}>
          <View style={styles.logoSection}>
            <Pressable style={styles.logoPlaceholder} onPress={handlePickLogo}>
              {logoUri ? (
                <Image source={{ uri: logoUri }} style={styles.logoImage} />
              ) : (
                <>
                  <Ionicons name="camera" size={32} color={COLORS.textMuted} />
                  <Text style={styles.logoText}>Tap to add logo</Text>
                </>
              )}
            </Pressable>
            {logoUri && (
              <Pressable 
                style={styles.removeLogoButton}
                onPress={() => setLogoUri(null)}
              >
                <Ionicons name="close-circle" size={24} color={COLORS.error} />
              </Pressable>
            )}
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Supplier Color</Text>
            <Text style={styles.helpText}>Color badge shown next to ingredients from this supplier</Text>
            <View style={styles.colorGrid}>
              {SUPPLIER_COLORS.map((hex) => (
                <Pressable
                  key={hex}
                  onPress={() => setSupplierColor(supplierColor === hex ? null : hex)}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: hex },
                    supplierColor === hex && styles.colorSwatchSelected,
                  ]}
                >
                  {supplierColor === hex && (
                    <Ionicons name="checkmark" size={16} color="#fff" style={styles.colorCheck} />
                  )}
                </Pressable>
              ))}
            </View>
            {supplierColor && (
              <Pressable onPress={() => setSupplierColor(null)} style={styles.clearColorButton}>
                <Text style={styles.clearColorText}>Clear color</Text>
              </Pressable>
            )}
          </View>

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

          <CountryRegionPicker
            label="Country"
            selectedCountry={countryCode}
            selectedRegion={regionCode}
            onCountryChange={setCountryCode}
            onRegionChange={setRegionCode}
            required={true}
          />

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

          <Pressable style={styles.deleteButton} onPress={handleDelete}>
            <Ionicons name="trash" size={20} color={COLORS.error} />
            <Text style={styles.deleteButtonText}>Delete Supplier</Text>
          </Pressable>
        </View>
        )}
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
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorSwatchSelected: {
    borderColor: COLORS.foreground,
  },
  colorCheck: {
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  clearColorButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  clearColorText: {
    fontSize: 14,
    color: COLORS.textMuted,
    textDecorationLine: 'underline',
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
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.error + '15',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.error,
    marginTop: 12,
  },
  deleteButtonText: {
    color: COLORS.error,
    fontSize: 16,
    fontWeight: '600',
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
  logoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
  },
  removeLogoButton: {
    position: 'absolute',
    top: 0,
    right: '50%',
    marginRight: -60,
    backgroundColor: COLORS.background,
    borderRadius: 15,
    padding: 2,
  },
  loadingContainer: {
    padding: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
});

