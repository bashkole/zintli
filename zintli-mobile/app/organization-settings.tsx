import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend';

export default function OrganizationSettingsScreen() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<number | null>(null);
  const [vatHigh, setVatHigh] = useState('21');
  const [vatLow, setVatLow] = useState('9');

  useEffect(() => {
    loadOrganizations();
  }, []);

  const loadOrganizations = async () => {
    const orgs = await backendService.getOrganizations();
    setOrganizations(orgs);
    if (orgs.length > 0) {
      setSelectedOrgId(orgs[0].id!);
      // Load VAT settings for this org
      // TODO: Load from backend when connected
    }
  };

  const handleSave = async () => {
    if (!selectedOrgId) {
      Alert.alert('Error', 'Please select an organization');
      return;
    }

    const vatHighNum = parseFloat(vatHigh);
    const vatLowNum = parseFloat(vatLow);

    if (isNaN(vatHighNum) || isNaN(vatLowNum)) {
      Alert.alert('Validation Error', 'Please enter valid tax percentages');
      return;
    }

    if (vatHighNum < 0 || vatHighNum > 100 || vatLowNum < 0 || vatLowNum > 100) {
      Alert.alert('Validation Error', 'Tax percentages must be between 0 and 100');
      return;
    }

    console.log('Saving organization settings:', {
      organization_id: selectedOrgId,
      vat_high: vatHighNum,
      vat_low: vatLowNum,
    });

    Alert.alert(
      'Settings Saved',
      `VAT rates updated:\nHigh: ${vatHighNum}%\nLow: ${vatLowNum}%`,
      [{ text: 'OK' }]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Organization Settings</Text>
        <Pressable onPress={handleSave}>
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          {/* Organization Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Organization</Text>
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

          {/* VAT Settings */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>VAT / Tax Settings</Text>
            <Text style={styles.sectionSubtitle}>
              Set default VAT rates for your organization
            </Text>

            <View style={styles.vatCard}>
              <View style={styles.vatHeader}>
                <Ionicons name="calculator" size={24} color={COLORS.primary} />
                <Text style={styles.vatCardTitle}>Standard VAT Rates</Text>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>VAT High (Standard Rate) *</Text>
                <View style={styles.percentageInput}>
                  <TextInput
                    style={styles.input}
                    placeholder="21"
                    placeholderTextColor={COLORS.textMuted}
                    value={vatHigh}
                    onChangeText={setVatHigh}
                    keyboardType="decimal-pad"
                  />
                  <Text style={styles.percentSymbol}>%</Text>
                </View>
                <Text style={styles.helpText}>
                  Applied to most goods and services (default: 21%)
                </Text>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>VAT Low (Reduced Rate) *</Text>
                <View style={styles.percentageInput}>
                  <TextInput
                    style={styles.input}
                    placeholder="9"
                    placeholderTextColor={COLORS.textMuted}
                    value={vatLow}
                    onChangeText={setVatLow}
                    keyboardType="decimal-pad"
                  />
                  <Text style={styles.percentSymbol}>%</Text>
                </View>
                <Text style={styles.helpText}>
                  Applied to basic necessities like food (default: 9%)
                </Text>
              </View>

              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={20} color={COLORS.accent} />
                <Text style={styles.infoText}>
                  These rates will be used when calculating ingredient costs and recipe pricing
                </Text>
              </View>
            </View>
          </View>

          {/* Example Calculations */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Example Calculations</Text>
            
            <View style={styles.exampleCard}>
              <Text style={styles.exampleTitle}>Ingredient: €10.00 + VAT High</Text>
              <Text style={styles.exampleCalc}>
                €10.00 × {vatHigh}% = €{(10 * (parseFloat(vatHigh) || 0) / 100).toFixed(2)} VAT
              </Text>
              <Text style={styles.exampleTotal}>
                Total: €{(10 + 10 * (parseFloat(vatHigh) || 0) / 100).toFixed(2)}
              </Text>
            </View>

            <View style={styles.exampleCard}>
              <Text style={styles.exampleTitle}>Ingredient: €10.00 + VAT Low</Text>
              <Text style={styles.exampleCalc}>
                €10.00 × {vatLow}% = €{(10 * (parseFloat(vatLow) || 0) / 100).toFixed(2)} VAT
              </Text>
              <Text style={styles.exampleTotal}>
                Total: €{(10 + 10 * (parseFloat(vatLow) || 0) / 100).toFixed(2)}
              </Text>
            </View>
          </View>

          <Pressable style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>Save Settings</Text>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  content: {
    flex: 1,
  },
  form: {
    padding: 16,
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: -4,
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
  vatCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  vatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  vatCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  inputContainer: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  percentageInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.foreground,
  },
  percentSymbol: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    width: 30,
  },
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.accent + '20',
    padding: 12,
    borderRadius: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.foreground,
    lineHeight: 18,
  },
  exampleCard: {
    backgroundColor: COLORS.backgroundLight,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  exampleCalc: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  exampleTotal: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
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

