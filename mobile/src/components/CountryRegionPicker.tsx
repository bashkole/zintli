import { View, Text, Pressable, StyleSheet, Modal, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import COLORS from '../constants/colors';

export interface CountryOption {
  code: string;
  name: string;
  regions?: RegionOption[];
}

export interface RegionOption {
  code: string;
  name: string;
}

interface CountryRegionPickerProps {
  label: string;
  selectedCountry?: string;
  selectedRegion?: string;
  onCountryChange: (country: string) => void;
  onRegionChange: (region?: string) => void;
  required?: boolean;
  style?: any;
}

const COUNTRIES: CountryOption[] = [
  { code: 'AF', name: 'Afghanistan' },
  { code: 'AL', name: 'Albania' },
  { code: 'DZ', name: 'Algeria' },
  { code: 'AR', name: 'Argentina' },
  { code: 'AU', name: 'Australia' },
  { code: 'AT', name: 'Austria' },
  { code: 'BE', name: 'Belgium' },
  { code: 'BR', name: 'Brazil' },
  { code: 'BG', name: 'Bulgaria' },
  {
    code: 'CA',
    name: 'Canada',
    regions: [
      { code: 'AB', name: 'Alberta' },
      { code: 'BC', name: 'British Columbia' },
      { code: 'MB', name: 'Manitoba' },
      { code: 'NB', name: 'New Brunswick' },
      { code: 'NL', name: 'Newfoundland and Labrador' },
      { code: 'NS', name: 'Nova Scotia' },
      { code: 'ON', name: 'Ontario' },
      { code: 'PE', name: 'Prince Edward Island' },
      { code: 'QC', name: 'Quebec' },
      { code: 'SK', name: 'Saskatchewan' },
    ],
  },
  { code: 'CL', name: 'Chile' },
  { code: 'CN', name: 'China' },
  { code: 'CO', name: 'Colombia' },
  { code: 'HR', name: 'Croatia' },
  { code: 'CY', name: 'Cyprus' },
  { code: 'CZ', name: 'Czech Republic' },
  { code: 'DK', name: 'Denmark' },
  { code: 'EG', name: 'Egypt' },
  { code: 'EE', name: 'Estonia' },
  { code: 'FI', name: 'Finland' },
  { code: 'FR', name: 'France' },
  { code: 'DE', name: 'Germany' },
  { code: 'GR', name: 'Greece' },
  { code: 'HU', name: 'Hungary' },
  { code: 'IS', name: 'Iceland' },
  { code: 'IN', name: 'India' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'IE', name: 'Ireland' },
  { code: 'IL', name: 'Israel' },
  { code: 'IT', name: 'Italy' },
  { code: 'JP', name: 'Japan' },
  { code: 'KE', name: 'Kenya' },
  { code: 'LV', name: 'Latvia' },
  { code: 'LT', name: 'Lithuania' },
  { code: 'LU', name: 'Luxembourg' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'MT', name: 'Malta' },
  { code: 'MX', name: 'Mexico' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'NO', name: 'Norway' },
  { code: 'PL', name: 'Poland' },
  { code: 'PT', name: 'Portugal' },
  { code: 'RO', name: 'Romania' },
  { code: 'RU', name: 'Russia' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'SG', name: 'Singapore' },
  { code: 'SK', name: 'Slovakia' },
  { code: 'SI', name: 'Slovenia' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'KR', name: 'South Korea' },
  { code: 'ES', name: 'Spain' },
  { code: 'SE', name: 'Sweden' },
  { code: 'CH', name: 'Switzerland' },
  { code: 'TW', name: 'Taiwan' },
  { code: 'TH', name: 'Thailand' },
  { code: 'TR', name: 'Turkey' },
  { code: 'UA', name: 'Ukraine' },
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'GB', name: 'United Kingdom' },
  {
    code: 'US',
    name: 'United States',
    regions: [
      { code: 'AL', name: 'Alabama' },
      { code: 'AK', name: 'Alaska' },
      { code: 'AZ', name: 'Arizona' },
      { code: 'AR', name: 'Arkansas' },
      { code: 'CA', name: 'California' },
      { code: 'CO', name: 'Colorado' },
      { code: 'CT', name: 'Connecticut' },
      { code: 'DE', name: 'Delaware' },
      { code: 'FL', name: 'Florida' },
      { code: 'GA', name: 'Georgia' },
      { code: 'HI', name: 'Hawaii' },
      { code: 'ID', name: 'Idaho' },
      { code: 'IL', name: 'Illinois' },
      { code: 'IN', name: 'Indiana' },
      { code: 'IA', name: 'Iowa' },
      { code: 'KS', name: 'Kansas' },
      { code: 'KY', name: 'Kentucky' },
      { code: 'LA', name: 'Louisiana' },
      { code: 'ME', name: 'Maine' },
      { code: 'MD', name: 'Maryland' },
      { code: 'MA', name: 'Massachusetts' },
      { code: 'MI', name: 'Michigan' },
      { code: 'MN', name: 'Minnesota' },
      { code: 'MS', name: 'Mississippi' },
      { code: 'MO', name: 'Missouri' },
      { code: 'MT', name: 'Montana' },
      { code: 'NE', name: 'Nebraska' },
      { code: 'NV', name: 'Nevada' },
      { code: 'NH', name: 'New Hampshire' },
      { code: 'NJ', name: 'New Jersey' },
      { code: 'NM', name: 'New Mexico' },
      { code: 'NY', name: 'New York' },
      { code: 'NC', name: 'North Carolina' },
      { code: 'ND', name: 'North Dakota' },
      { code: 'OH', name: 'Ohio' },
      { code: 'OK', name: 'Oklahoma' },
      { code: 'OR', name: 'Oregon' },
      { code: 'PA', name: 'Pennsylvania' },
      { code: 'RI', name: 'Rhode Island' },
      { code: 'SC', name: 'South Carolina' },
      { code: 'SD', name: 'South Dakota' },
      { code: 'TN', name: 'Tennessee' },
      { code: 'TX', name: 'Texas' },
      { code: 'UT', name: 'Utah' },
      { code: 'VT', name: 'Vermont' },
      { code: 'VA', name: 'Virginia' },
      { code: 'WA', name: 'Washington' },
      { code: 'WV', name: 'West Virginia' },
      { code: 'WI', name: 'Wisconsin' },
      { code: 'WY', name: 'Wyoming' },
    ],
  },
  { code: 'VN', name: 'Vietnam' },
];

export function CountryRegionPicker({
  label,
  selectedCountry,
  selectedRegion,
  onCountryChange,
  onRegionChange,
  required = false,
  style,
}: CountryRegionPickerProps) {
  const [showCountryModal, setShowCountryModal] = useState(false);
  const [showRegionModal, setShowRegionModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  console.log('🌍 CountryRegionPicker rendered');
  console.log('   Total countries available:', COUNTRIES.length);
  console.log('   Selected country:', selectedCountry);
  console.log('   Modal visible:', showCountryModal);

  const currentCountry = COUNTRIES.find(c => c.code === selectedCountry);
  const currentRegion = currentCountry?.regions?.find(r => r.code === selectedRegion);
  const hasRegions = currentCountry?.regions && currentCountry.regions.length > 0;

  const filteredCountries = COUNTRIES.filter(country =>
    country.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    country.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  console.log('🔍 Search query:', searchQuery);
  console.log('📋 Filtered countries:', filteredCountries.length);

  const handleCountrySelect = (countryCode: string) => {
    console.log('✅ Country selected:', countryCode);
    onCountryChange(countryCode);
    onRegionChange(undefined); // Reset region when country changes
    setShowCountryModal(false);
    setSearchQuery('');
  };

  const handleRegionSelect = (regionCode: string) => {
    onRegionChange(regionCode);
    setShowRegionModal(false);
  };

  return (
    <View style={[styles.container, style]}>
      {/* Country Selector */}
      <View style={styles.fieldContainer}>
        <Text style={styles.label}>
          {label} {required && <Text style={styles.required}>*</Text>}
        </Text>
        <Pressable
          style={styles.selector}
          onPress={() => {
            console.log('🖱️ Country selector pressed!');
            console.log('   Opening modal...');
            setShowCountryModal(true);
          }}
        >
          <Ionicons name="flag-outline" size={20} color={COLORS.textSecondary} />
          <Text style={[styles.selectorText, !selectedCountry && styles.placeholder]}>
            {currentCountry ? currentCountry.name : 'Select country'}
          </Text>
          <Ionicons name="chevron-down" size={20} color={COLORS.textMuted} />
        </Pressable>
      </View>

      {/* Region Selector (if applicable) */}
      {hasRegions && (
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>State/Province</Text>
          <Pressable
            style={styles.selector}
            onPress={() => setShowRegionModal(true)}
          >
            <Ionicons name="location-outline" size={20} color={COLORS.textSecondary} />
            <Text style={[styles.selectorText, !selectedRegion && styles.placeholder]}>
              {currentRegion ? currentRegion.name : 'Select state/province'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={COLORS.textMuted} />
          </Pressable>
          <Text style={styles.helpText}>
            Required for US/Canada to determine correct tax rates
          </Text>
        </View>
      )}

      {/* Country Modal */}
      <Modal
        visible={showCountryModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCountryModal(false)}
        onShow={() => console.log('✅ Modal SHOWN')}
        onDismiss={() => console.log('❌ Modal DISMISSED')}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setShowCountryModal(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Country</Text>
              <Pressable onPress={() => setShowCountryModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.foreground} />
              </Pressable>
            </View>

            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search countries..."
                placeholderTextColor={COLORS.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <ScrollView style={styles.optionsList}>
              {filteredCountries.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No countries found</Text>
                  <Text style={styles.emptySubtext}>Try a different search term</Text>
                </View>
              ) : (
                filteredCountries.map((country, index) => {
                  if (index === 0) {
                    console.log('🗺️ Rendering first country:', country.name);
                  }
                  return (
                    <Pressable
                      key={country.code}
                      style={[
                        styles.option,
                        selectedCountry === country.code && styles.optionActive,
                      ]}
                      onPress={() => handleCountrySelect(country.code)}
                    >
                      <Text style={styles.optionText}>{country.name}</Text>
                      <Text style={styles.optionSubtext}>{country.code}</Text>
                      {selectedCountry === country.code && (
                        <Ionicons name="checkmark" size={20} color={COLORS.primary} />
                      )}
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      {/* Region Modal */}
      {hasRegions && (
        <Modal
          visible={showRegionModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowRegionModal(false)}
        >
          <Pressable 
            style={styles.modalOverlay}
            onPress={() => setShowRegionModal(false)}
          >
            <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select State/Province</Text>
                <Pressable onPress={() => setShowRegionModal(false)}>
                  <Ionicons name="close" size={24} color={COLORS.foreground} />
                </Pressable>
              </View>

              <ScrollView style={styles.optionsList}>
                {currentCountry?.regions?.map((region) => (
                  <Pressable
                    key={region.code}
                    style={[
                      styles.option,
                      selectedRegion === region.code && styles.optionActive,
                    ]}
                    onPress={() => handleRegionSelect(region.code)}
                  >
                    <Text style={styles.optionText}>{region.name}</Text>
                    <Text style={styles.optionSubtext}>{region.code}</Text>
                    {selectedRegion === region.code && (
                      <Ionicons name="checkmark" size={20} color={COLORS.primary} />
                    )}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  fieldContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  required: {
    color: COLORS.accent,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  selectorText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.foreground,
  },
  placeholder: {
    color: COLORS.textMuted,
  },
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: -4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    margin: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.foreground,
  },
  optionsList: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    minHeight: 400,  // Ensure scrollview has height
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 12,
    marginBottom: 10,
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 64,  // Tall enough to see and tap
  },
  optionActive: {
    backgroundColor: COLORS.primary + '15',
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
    marginRight: 8,
  },
  optionSubtext: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginRight: 12,
    minWidth: 32,
    textAlign: 'right',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});

