import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';
import { CountryRegionPicker } from '../src/components/CountryRegionPicker';

export default function CreateSupplierScreen() {
  const router = useRouter();
  const [supplierName, setSupplierName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [regionCode, setRegionCode] = useState<string | undefined>(undefined);
  const [orderCutTime, setOrderCutTime] = useState('14:00');
  const [notes, setNotes] = useState('');
  const [logoUri, setLogoUri] = useState<string | null>(null);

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

  const handleCreate = async () => {
    if (!supplierName.trim()) {
      Alert.alert('Validation Error', 'Supplier name is required');
      return;
    }

    try {
      // Get full country name from code (matches CountryRegionPicker list)
      const countries: Record<string, string> = {
        'AF': 'Afghanistan', 'AL': 'Albania', 'DZ': 'Algeria', 'AR': 'Argentina',
        'AU': 'Australia', 'AT': 'Austria', 'BE': 'Belgium', 'BR': 'Brazil',
        'BG': 'Bulgaria', 'CA': 'Canada', 'CL': 'Chile', 'CN': 'China',
        'CO': 'Colombia', 'HR': 'Croatia', 'CY': 'Cyprus', 'CZ': 'Czech Republic',
        'DK': 'Denmark', 'EG': 'Egypt', 'EE': 'Estonia', 'FI': 'Finland',
        'FR': 'France', 'DE': 'Germany', 'GR': 'Greece', 'HU': 'Hungary',
        'IS': 'Iceland', 'IN': 'India', 'ID': 'Indonesia', 'IE': 'Ireland',
        'IL': 'Israel', 'IT': 'Italy', 'JP': 'Japan', 'KE': 'Kenya',
        'LV': 'Latvia', 'LT': 'Lithuania', 'LU': 'Luxembourg', 'MY': 'Malaysia',
        'MT': 'Malta', 'MX': 'Mexico', 'NL': 'Netherlands', 'NZ': 'New Zealand',
        'NG': 'Nigeria', 'NO': 'Norway', 'PL': 'Poland', 'PT': 'Portugal',
        'RO': 'Romania', 'RU': 'Russia', 'SA': 'Saudi Arabia', 'SG': 'Singapore',
        'SK': 'Slovakia', 'SI': 'Slovenia', 'ZA': 'South Africa', 'KR': 'South Korea',
        'ES': 'Spain', 'SE': 'Sweden', 'CH': 'Switzerland', 'TW': 'Taiwan',
        'TH': 'Thailand', 'TR': 'Turkey', 'UA': 'Ukraine', 'AE': 'United Arab Emirates',
        'GB': 'United Kingdom', 'US': 'United States', 'VN': 'Vietnam'
      };
      const countryName = countries[countryCode] || countryCode;
      
      const supplierData = {
        name: supplierName,
        notes: `Email: ${email}, Phone: ${phone}, Address: ${address}, Country: ${countryName}, Region: ${regionCode || ''}, Order Cut Time: ${orderCutTime}, Notes: ${notes}`,
        logo_uri: logoUri,
      };

      console.log('Creating supplier:', supplierData);

      const result = await backendService.createSupplier(supplierData);
      console.log('✅ Supplier created:', result);

      Alert.alert(
        'Supplier Created!',
        `"${supplierName}" has been saved to the database`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      console.error('❌ Failed to create supplier:', error);
      Alert.alert('Error', error.message || 'Failed to create supplier');
    }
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
              placeholder="123 Main St, City"
              placeholderTextColor={COLORS.textMuted}
              value={address}
              onChangeText={setAddress}
              multiline
              numberOfLines={3}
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

