import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../../src/constants/colors';
import { SkeletonCard } from '../../src/components/SkeletonCard';

export default function SitesScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Mock sites - will come from backend
  const [sites, setSites] = useState([
    { 
      id: 1, 
      name: 'Main Kitchen', 
      address: 'Downtown Location',
      city: 'New York',
      country: 'USA',
      tax_region: 'New York',
      vat_rate: 'standard', // 'standard', 'reduced', 'zero'
      active: true 
    },
    { 
      id: 2, 
      name: 'Branch Kitchen', 
      address: 'Uptown Location',
      city: 'New York',
      country: 'USA',
      tax_region: 'New York',
      vat_rate: 'standard',
      active: true 
    },
    { 
      id: 3, 
      name: 'Catering Unit', 
      address: 'Event Center',
      city: 'Brooklyn',
      country: 'USA',
      tax_region: 'New York',
      vat_rate: 'standard',
      active: false 
    },
  ]);

  const onRefresh = async () => {
    setRefreshing(true);
    // TODO: Load from backend
    console.log('📍 Loading sites...');
    setRefreshing(false);
  };

  const getVATLabel = (vatRate: string) => {
    switch (vatRate) {
      case 'standard': return 'Standard VAT';
      case 'reduced': return 'Reduced VAT';
      case 'zero': return 'Zero VAT';
      default: return 'No VAT';
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Sites & Locations</Text>
        <Pressable 
          style={styles.addButton}
          onPress={() => router.push('/create-site')}
        >
          <Ionicons name="add" size={28} color={COLORS.background} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={20} color={COLORS.primary} />
          <Text style={styles.infoText}>
            Manage your organization's physical locations. Each site can have specific tax settings and configurations.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>All Sites ({sites.length})</Text>

        {loading ? (
          <View style={{ gap: 12 }}>
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} height={120} />
            ))}
          </View>
        ) : sites.length > 0 ? (
          sites.map((site) => (
            <Pressable
              key={site.id}
              style={styles.siteCard}
              onPress={() => router.push({
                pathname: '/edit-site',
                params: { 
                  id: site.id,
                  name: site.name,
                  address: site.address,
                  city: site.city,
                  country: site.country,
                  tax_region: site.tax_region,
                  vat_rate: site.vat_rate,
                  active: site.active
                }
              })}
            >
              <View style={styles.siteHeader}>
                <View style={styles.siteIcon}>
                  <Ionicons 
                    name="location" 
                    size={24} 
                    color={site.active ? COLORS.primary : COLORS.textMuted} 
                  />
                </View>
                <View style={styles.siteInfo}>
                  <View style={styles.siteNameRow}>
                    <Text style={styles.siteName}>{site.name}</Text>
                    {site.active && (
                      <View style={styles.activeBadge}>
                        <Text style={styles.activeBadgeText}>Active</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.siteDetailRow}>
                    <Ionicons name="business-outline" size={14} color={COLORS.textMuted} />
                    <Text style={styles.siteAddress}>{site.address}</Text>
                  </View>
                  <View style={styles.siteDetailRow}>
                    <Ionicons name="location-outline" size={14} color={COLORS.textMuted} />
                    <Text style={styles.siteLocation}>{site.city}, {site.country}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </View>

              <View style={styles.siteFooter}>
                <View style={styles.taxInfo}>
                  <Ionicons name="receipt-outline" size={14} color={COLORS.accent} />
                  <Text style={styles.taxLabel}>
                    {getVATLabel(site.vat_rate)} ({site.tax_region})
                  </Text>
                </View>
              </View>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="location-outline" size={64} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No sites yet</Text>
            <Text style={styles.emptySubtext}>
              Create your first site location
            </Text>
            <Pressable 
              style={styles.createButton}
              onPress={() => router.push('/create-site')}
            >
              <Ionicons name="add-circle" size={20} color={COLORS.background} />
              <Text style={styles.createButtonText}>Create Site</Text>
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
  addButton: {
    backgroundColor: COLORS.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
  },
  infoCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.primary + '15',
    padding: 14,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.foreground,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 16,
  },
  siteCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  siteHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  siteIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  siteInfo: {
    flex: 1,
    gap: 6,
  },
  siteNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  siteName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  activeBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.background,
    textTransform: 'uppercase',
  },
  siteDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  siteAddress: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  siteLocation: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  siteFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  taxInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taxLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.accent,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 8,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.background,
  },
});

