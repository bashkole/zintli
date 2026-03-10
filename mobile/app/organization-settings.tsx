import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';
import { useAuth } from '../src/stores/auth';

export default function OrganizationSettingsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const isSuperUser =
    (user as any)?.isSuperUser === true ||
    (typeof (user as any)?.email === 'string' &&
      (user as any).email.toLowerCase().trim() === 'admin@zintli.app');
  const preselectedOrgId = (params.orgId as string) || '';
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<any | null>(null);
  const [usersCount, setUsersCount] = useState<number>(0);

  // Form fields
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('Restaurant');
  const [country, setCountry] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadOrganizations();
  }, []);

  useEffect(() => {
    if (selectedOrg) {
      backendService.getUsers().then((users) => setUsersCount(Array.isArray(users) ? users.length : 0));
    }
  }, [selectedOrg?.id]);

  const loadOrganizations = async () => {
    const orgs = await backendService.getOrganizations();
    setOrganizations(orgs);
    if (orgs.length > 0) {
      const toSelect = preselectedOrgId
        ? orgs.find((o) => String(o.id).toLowerCase() === preselectedOrgId.toLowerCase())
        : null;
      selectOrganization(toSelect || orgs[0]);
    }
    const users = await backendService.getUsers();
    setUsersCount(Array.isArray(users) ? users.length : 0);
  };

  const selectOrganization = (org: any) => {
    setSelectedOrg(org);
    setOrgName(org.name || '');
    setOrgType(org.type || 'Restaurant');
    setCountry(org.country || '');
  };

  const handleSave = async () => {
    if (!selectedOrg) {
      Alert.alert('Error', 'Please select an organization');
      return;
    }

    if (isSuperUser && !orgName.trim()) {
      Alert.alert('Validation Error', 'Organization name is required');
      return;
    }

    setLoading(true);

    try {
      const updatedOrg: Record<string, any> = {
        type: orgType,
        country: country.trim() || undefined,
        domain: country.trim() || undefined,
      };
      if (isSuperUser) {
        updatedOrg.name = orgName.trim();
      }

      await backendService.updateOrganization(selectedOrg.id, updatedOrg);

      Alert.alert(
        'Settings Saved',
        'Organization details updated successfully',
        [{ text: 'OK', onPress: () => loadOrganizations() }]
      );
    } catch (error) {
      console.error('Failed to update organization:', error);
      Alert.alert('Error', 'Failed to save organization settings');
    } finally {
      setLoading(false);
    }
  };

  const orgTypes = ['Restaurant', 'Hotel', 'Catering', 'Multi-site'];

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
          {organizations.length > 1 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Organization</Text>
              <View style={styles.orgSelector}>
                {organizations.map((org) => (
                  <Pressable
                    key={org.id}
                    style={[
                      styles.orgOption,
                      selectedOrg?.id === org.id && styles.orgOptionActive
                    ]}
                    onPress={() => selectOrganization(org)}
                  >
                    <Ionicons 
                      name={selectedOrg?.id === org.id ? "radio-button-on" : "radio-button-off"} 
                      size={20} 
                      color={selectedOrg?.id === org.id ? COLORS.primary : COLORS.textMuted} 
                    />
                    <Text style={[
                      styles.orgOptionText,
                      selectedOrg?.id === org.id && styles.orgOptionTextActive
                    ]}>
                      {org.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Organization Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Organization Details</Text>
            <Text style={styles.sectionSubtitle}>
              Edit your organization information
            </Text>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Organization Name {isSuperUser ? '*' : '(super admin only)'}</Text>
              <TextInput
                style={[styles.input, !isSuperUser && styles.inputDisabled]}
                placeholder="Enter organization name"
                placeholderTextColor={COLORS.textMuted}
                value={orgName}
                onChangeText={setOrgName}
                editable={isSuperUser}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Organization Type *</Text>
              <View style={styles.typeSelector}>
                {orgTypes.map((type) => (
                  <Pressable
                    key={type}
                    style={[
                      styles.typeOption,
                      orgType === type && styles.typeOptionActive
                    ]}
                    onPress={() => setOrgType(type)}
                  >
                    <Text style={[
                      styles.typeOptionText,
                      orgType === type && styles.typeOptionTextActive
                    ]}>
                      {type}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Country (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Netherlands, United States"
                placeholderTextColor={COLORS.textMuted}
                value={country}
                onChangeText={setCountry}
              />
              <Text style={styles.helpText}>
                This determines the default tax region for your sites
              </Text>
            </View>
          </View>

          {/* Sites Summary */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sites</Text>
            <View style={styles.statsCard}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{selectedOrg?.sites_count || 0}</Text>
                <Text style={styles.statLabel}>Total Sites</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{usersCount}</Text>
                <Text style={styles.statLabel}>Total Users</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{selectedOrg?.recipes_count || 0}</Text>
                <Text style={styles.statLabel}>Total Recipes</Text>
              </View>
            </View>

            <Pressable 
              style={styles.manageSitesButton}
              onPress={() => router.push('/(auth)/sites')}
            >
              <Ionicons name="location-outline" size={20} color={COLORS.primary} />
              <Text style={styles.manageSitesText}>Manage Sites</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
            </Pressable>

            <Pressable 
              style={styles.manageSitesButton}
              onPress={() => router.push('/(auth)/users')}
            >
              <Ionicons name="people-outline" size={20} color={COLORS.primary} />
              <Text style={styles.manageSitesText}>Manage Users</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
            </Pressable>
          </View>

          <Pressable 
            style={[styles.saveButton, loading && styles.saveButtonDisabled]} 
            onPress={handleSave}
            disabled={loading}
          >
            <Text style={styles.saveButtonText}>
              {loading ? 'Saving...' : 'Save Changes'}
            </Text>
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
  inputContainer: {
    gap: 6,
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
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.foreground,
  },
  inputDisabled: {
    backgroundColor: COLORS.border + '30',
    color: COLORS.textMuted,
  },
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeOption: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.backgroundLight,
  },
  typeOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '15',
  },
  typeOptionText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  typeOptionTextActive: {
    color: COLORS.primary,
  },
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  manageSitesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.backgroundLight,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  manageSitesText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
});

