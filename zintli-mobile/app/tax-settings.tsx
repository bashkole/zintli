import { View, Text, StyleSheet, ScrollView, Pressable, Alert, TextInput, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';
import { TaxRegion, TaxRate, TaxRateType, Site, TaxRateOverride } from '../src/types';
import backendService from '../src/services/backend';

export default function TaxSettingsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [taxRegions, setTaxRegions] = useState<TaxRegion[]>([]);
  const [currentRegion, setCurrentRegion] = useState<TaxRegion | null>(null);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingRate, setEditingRate] = useState<TaxRate | TaxRateOverride | null>(null);

  useEffect(() => {
    loadTaxConfiguration();
  }, []);

  const loadTaxConfiguration = async () => {
    setLoading(true);
    try {
      // Load tax regions, rates, and sites
      const [regions, rates, siteList] = await Promise.all([
        backendService.getTaxRegions(),
        backendService.getTaxRates(),
        backendService.getSites(),
      ]);

      setTaxRegions(regions);
      setTaxRates(rates);
      setSites(siteList);

      // Set current region (org default or first available)
      if (regions.length > 0) {
        setCurrentRegion(regions[0]);
      }
    } catch (error) {
      console.error('Failed to load tax configuration:', error);
      Alert.alert('Error', 'Failed to load tax settings');
    } finally {
      setLoading(false);
    }
  };

  const getTaxRateTypeLabel = (type: TaxRateType): string => {
    const labels: Record<TaxRateType, string> = {
      standard: 'Standard Rate',
      reduced: 'Reduced Rate',
      zero: 'Zero Rate',
      none: 'No Tax/Exempt',
    };
    return labels[type];
  };

  const getTaxRateTypeDescription = (type: TaxRateType): string => {
    const descriptions: Record<TaxRateType, string> = {
      standard: 'Normal VAT/Sales tax rate for most goods',
      reduced: 'Reduced rate for specific goods (food, books, etc.)',
      zero: 'Zero-rated but VAT/tax registered',
      none: 'Tax exempt or not applicable',
    };
    return descriptions[type];
  };

  const getRegionRates = (regionId: string, siteId?: string): TaxRate[] => {
    let rates = taxRates.filter(r => r.taxRegionId === regionId && r.isActive);

    // Apply site-specific overrides if site is selected
    if (siteId && selectedSite?.customTaxRates) {
      rates = rates.map(rate => {
        const override = selectedSite.customTaxRates?.find(
          o => o.rateType === rate.rateType && o.isActive
        );
        if (override) {
          return {
            ...rate,
            ratePercentage: override.ratePercentage,
            rateName: override.rateName,
          };
        }
        return rate;
      });
    }

    return rates;
  };

  const handleEditRate = (rate: TaxRate) => {
    setEditingRate(rate);
    setEditModalVisible(true);
  };

  const handleSaveRate = async () => {
    if (!editingRate) return;

    try {
      if (selectedSite) {
        // Save as site override
        await backendService.saveSiteTaxOverride(selectedSite.id, editingRate as TaxRateOverride);
        Alert.alert('Success', `Tax rate override saved for ${selectedSite.name}`);
      } else {
        // Save as regional rate
        await backendService.updateTaxRate(editingRate as TaxRate);
        Alert.alert('Success', 'Tax rate updated successfully');
      }
      setEditModalVisible(false);
      setEditingRate(null);
      loadTaxConfiguration();
    } catch (error) {
      console.error('Failed to save tax rate:', error);
      Alert.alert('Error', 'Failed to save tax rate');
    }
  };

  const handleRemoveOverride = async (siteId: string, rateType: TaxRateType) => {
    Alert.alert(
      'Remove Override',
      'This will revert to the regional tax rate for this location. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await backendService.removeSiteTaxOverride(siteId, rateType);
              Alert.alert('Success', 'Override removed');
              loadTaxConfiguration();
            } catch (error) {
              console.error('Failed to remove override:', error);
              Alert.alert('Error', 'Failed to remove override');
            }
          },
        },
      ]
    );
  };

  const currentRates = currentRegion ? getRegionRates(currentRegion.id, selectedSite?.id) : [];

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Tax Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle" size={20} color={COLORS.primary} />
          <Text style={styles.infoBannerText}>
            Configure country-wide default tax rates. You can override rates for specific locations below.
          </Text>
        </View>

        {/* Region Selector */}
        {taxRegions.length > 1 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tax Region</Text>
            <View style={styles.regionSelector}>
              {taxRegions.map((region) => (
                <Pressable
                  key={region.id}
                  style={[
                    styles.regionOption,
                    currentRegion?.id === region.id && styles.regionOptionActive,
                  ]}
                  onPress={() => setCurrentRegion(region)}
                >
                  <Text style={[
                    styles.regionOptionText,
                    currentRegion?.id === region.id && styles.regionOptionTextActive,
                  ]}>
                    {region.displayName}
                  </Text>
                  {region.state && (
                    <Text style={styles.regionOptionSubtext}>
                      {region.state}, {region.country}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Site Filter (for overrides) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          <Text style={styles.sectionDescription}>
            Select a location to configure site-specific tax rates
          </Text>
          <View style={styles.siteSelector}>
            <Pressable
              style={[
                styles.siteOption,
                !selectedSite && styles.siteOptionActive,
              ]}
              onPress={() => setSelectedSite(null)}
            >
              <Ionicons 
                name="globe-outline" 
                size={20} 
                color={!selectedSite ? COLORS.primary : COLORS.textSecondary} 
              />
              <Text style={[
                styles.siteOptionText,
                !selectedSite && styles.siteOptionTextActive,
              ]}>
                Default (Regional Rates)
              </Text>
            </Pressable>
            
            {sites.map((site) => (
              <Pressable
                key={site.id}
                style={[
                  styles.siteOption,
                  selectedSite?.id === site.id && styles.siteOptionActive,
                ]}
                onPress={() => setSelectedSite(site)}
              >
                <Ionicons 
                  name="location" 
                  size={20} 
                  color={selectedSite?.id === site.id ? COLORS.primary : COLORS.textSecondary} 
                />
                <Text style={[
                  styles.siteOptionText,
                  selectedSite?.id === site.id && styles.siteOptionTextActive,
                ]}>
                  {site.name}
                </Text>
                {site.customTaxRates && site.customTaxRates.length > 0 && (
                  <View style={styles.overrideBadge}>
                    <Text style={styles.overrideBadgeText}>Override</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </View>

        {/* Tax Rates */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tax Rates</Text>
            {selectedSite && (
              <Text style={styles.sectionSubtitle}>
                Overrides for {selectedSite.name}
              </Text>
            )}
          </View>

          {(['standard', 'reduced', 'zero', 'none'] as TaxRateType[]).map((rateType) => {
            const rate = currentRates.find(r => r.rateType === rateType);
            const hasOverride = selectedSite?.customTaxRates?.some(
              o => o.rateType === rateType && o.isActive
            );

            return (
              <View key={rateType} style={styles.rateCard}>
                <View style={styles.rateHeader}>
                  <View style={styles.rateInfo}>
                    <View style={styles.rateTitleRow}>
                      <Text style={styles.rateTitle}>
                        {getTaxRateTypeLabel(rateType)}
                      </Text>
                      {hasOverride && (
                        <View style={styles.overrideIndicator}>
                          <Ionicons name="flash" size={12} color={COLORS.accent} />
                          <Text style={styles.overrideIndicatorText}>Custom</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.rateDescription}>
                      {getTaxRateTypeDescription(rateType)}
                    </Text>
                    {rate && (
                      <Text style={styles.rateDetail}>
                        {rate.rateName}: {rate.ratePercentage.toFixed(2)}%
                      </Text>
                    )}
                  </View>
                  <View style={styles.rateActions}>
                    <Text style={styles.ratePercentage}>
                      {rate ? `${rate.ratePercentage.toFixed(1)}%` : 'Not Set'}
                    </Text>
                    {rate && (
                      <Pressable
                        style={styles.editButton}
                        onPress={() => handleEditRate(rate)}
                      >
                        <Ionicons name="pencil" size={18} color={COLORS.primary} />
                      </Pressable>
                    )}
                    {hasOverride && selectedSite && (
                      <Pressable
                        style={styles.removeButton}
                        onPress={() => handleRemoveOverride(selectedSite.id, rateType)}
                      >
                        <Ionicons name="close-circle" size={18} color={COLORS.accent} />
                      </Pressable>
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Help Section */}
        <View style={styles.section}>
          <View style={styles.helpCard}>
            <Ionicons name="help-circle-outline" size={24} color={COLORS.primary} />
            <View style={styles.helpContent}>
              <Text style={styles.helpTitle}>Understanding Tax Rates</Text>
              <Text style={styles.helpText}>
                • <Text style={styles.helpBold}>Standard</Text>: Default rate for most goods and services
              </Text>
              <Text style={styles.helpText}>
                • <Text style={styles.helpBold}>Reduced</Text>: Lower rate for specific items (e.g., food, books)
              </Text>
              <Text style={styles.helpText}>
                • <Text style={styles.helpBold}>Zero</Text>: 0% rate but still VAT/tax registered
              </Text>
              <Text style={styles.helpText}>
                • <Text style={styles.helpBold}>None</Text>: Tax exempt or not applicable
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Edit Rate Modal */}
      <Modal
        visible={editModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setEditModalVisible(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedSite ? 'Edit Location Override' : 'Edit Tax Rate'}
              </Text>
              <Pressable onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.foreground} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Rate Type</Text>
                <Text style={styles.formValue}>
                  {editingRate && getTaxRateTypeLabel(editingRate.rateType)}
                </Text>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Rate Name</Text>
                <TextInput
                  style={styles.formInput}
                  value={editingRate?.rateName || ''}
                  onChangeText={(text) => setEditingRate(prev => 
                    prev ? { ...prev, rateName: text } : null
                  )}
                  placeholder="e.g., Standard VAT"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Rate Percentage</Text>
                <View style={styles.percentageInput}>
                  <TextInput
                    style={styles.formInput}
                    value={editingRate?.ratePercentage.toString() || ''}
                    onChangeText={(text) => {
                      const num = parseFloat(text) || 0;
                      setEditingRate(prev => 
                        prev ? { ...prev, ratePercentage: num } : null
                      );
                    }}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={COLORS.textMuted}
                  />
                  <Text style={styles.percentageSymbol}>%</Text>
                </View>
              </View>

              {selectedSite && (
                <View style={styles.infoBox}>
                  <Ionicons name="information-circle" size={16} color={COLORS.primary} />
                  <Text style={styles.infoBoxText}>
                    This will override the regional rate for {selectedSite.name} only
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.modalFooter}>
              <Pressable
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.modalButtonTextSecondary}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={handleSaveRate}
              >
                <Text style={styles.modalButtonTextPrimary}>Save</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    backgroundColor: COLORS.backgroundLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  content: {
    flex: 1,
  },
  infoBanner: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary + '10',
    padding: 16,
    margin: 16,
    borderRadius: 12,
    gap: 12,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.primary,
    lineHeight: 20,
  },
  section: {
    padding: 16,
    marginBottom: 8,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  sectionDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  regionSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  regionOption: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.backgroundLight,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  regionOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  regionOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  regionOptionTextActive: {
    color: COLORS.primary,
  },
  regionOptionSubtext: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  siteSelector: {
    gap: 8,
  },
  siteOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 12,
  },
  siteOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  siteOptionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  siteOptionTextActive: {
    color: COLORS.primary,
  },
  overrideBadge: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  overrideBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.background,
  },
  rateCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  rateInfo: {
    flex: 1,
  },
  rateTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  rateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  overrideIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent + '20',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  overrideIndicatorText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.accent,
  },
  rateDescription: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  rateDetail: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  rateActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ratePercentage: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  editButton: {
    padding: 4,
  },
  removeButton: {
    padding: 4,
  },
  helpCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  helpContent: {
    flex: 1,
  },
  helpTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 8,
  },
  helpText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 4,
  },
  helpBold: {
    fontWeight: '600',
    color: COLORS.foreground,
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
  modalBody: {
    padding: 24,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  formValue: {
    fontSize: 16,
    color: COLORS.foreground,
    padding: 12,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 8,
  },
  formInput: {
    fontSize: 16,
    color: COLORS.foreground,
    backgroundColor: COLORS.backgroundLight,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  percentageInput: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  percentageSymbol: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
    marginLeft: -40,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary + '10',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primary,
    lineHeight: 18,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 24,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonSecondary: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalButtonPrimary: {
    backgroundColor: COLORS.primary,
  },
  modalButtonTextSecondary: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  modalButtonTextPrimary: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.background,
  },
});

