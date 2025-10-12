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
  {
    code: 'NL',
    name: 'Netherlands',
  },
  {
    code: 'US',
    name: 'United States',
    regions: [
      { code: 'NY', name: 'New York' },
      { code: 'CA', name: 'California' },
      { code: 'TX', name: 'Texas' },
      { code: 'FL', name: 'Florida' },
      { code: 'IL', name: 'Illinois' },
      { code: 'PA', name: 'Pennsylvania' },
      { code: 'OH', name: 'Ohio' },
      { code: 'GA', name: 'Georgia' },
      { code: 'NC', name: 'North Carolina' },
      { code: 'MI', name: 'Michigan' },
    ],
  },
  {
    code: 'CA',
    name: 'Canada',
    regions: [
      { code: 'ON', name: 'Ontario' },
      { code: 'QC', name: 'Quebec' },
      { code: 'BC', name: 'British Columbia' },
      { code: 'AB', name: 'Alberta' },
      { code: 'MB', name: 'Manitoba' },
      { code: 'SK', name: 'Saskatchewan' },
    ],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
  },
  {
    code: 'DE',
    name: 'Germany',
  },
  {
    code: 'FR',
    name: 'France',
  },
  {
    code: 'ES',
    name: 'Spain',
  },
  {
    code: 'IT',
    name: 'Italy',
  },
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

  const currentCountry = COUNTRIES.find(c => c.code === selectedCountry);
  const currentRegion = currentCountry?.regions?.find(r => r.code === selectedRegion);
  const hasRegions = currentCountry?.regions && currentCountry.regions.length > 0;

  const filteredCountries = COUNTRIES.filter(country =>
    country.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    country.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCountrySelect = (countryCode: string) => {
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
          onPress={() => setShowCountryModal(true)}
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
              {filteredCountries.map((country) => (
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
              ))}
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
    flex: 1,
    paddingHorizontal: 16,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: COLORS.backgroundLight,
    gap: 12,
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
  },
  optionSubtext: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
});

