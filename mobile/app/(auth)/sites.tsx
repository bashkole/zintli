import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../../src/constants/colors';
import backendService from '../../src/services/backend-api';
import { SkeletonCard } from '../../src/components/SkeletonCard';
import { safeGoBack } from '../../src/utils/navigation';

export default function SitesScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Load sites from API - no hardcoded data
  const [sites, setSites] = useState<any[]>([]);

  useEffect(() => {
    loadSites();
  }, []);

  const loadSites = async () => {
    setLoading(true);
    try {
      console.log('📍 Loading sites from database...');
      const sitesData = await backendService.getSites();
      console.log('📦 Loaded sites:', sitesData?.length || 0);
      console.log('📍 Sites data:', sitesData);
      setSites(Array.isArray(sitesData) ? sitesData : []);
    } catch (error) {
      console.error('Failed to load sites:', error);
      setSites([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSites();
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

  const addressDisplay = (addr: unknown): string => {
    if (addr == null) return '';
    if (typeof addr === 'string') return addr;
    if (typeof addr === 'object' && addr !== null && 'raw' in addr && typeof (addr as { raw: string }).raw === 'string') {
      return (addr as { raw: string }).raw;
    }
    return '';
  };

  const addressParts = (addr: unknown): { country?: string; city?: string; region?: string } => {
    if (addr == null || typeof addr !== 'object') return {};
    const a = addr as Record<string, unknown>;
    return {
      country: typeof a.country === 'string' ? a.country : undefined,
      city: typeof a.city === 'string' ? a.city : undefined,
      region: typeof a.region === 'string' ? a.region : undefined,
    };
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(router)}>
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
          sites.map((site) => {
            const parts = addressParts(site.address);
            const siteActive = site.isActive ?? site.active;
            const siteLocationDisplay = [parts.city ?? site.city, parts.country ?? site.country].filter(Boolean).join(', ') || addressDisplay(site.address) || '—';
            return (
            <Pressable
              key={site.id}
              style={styles.siteCard}
              onPress={() => {
                const isActive = site.isActive ?? site.active ?? true;
                return router.push({
                  pathname: '/edit-site',
                  params: {
                    id: site.id,
                    name: site.name,
                    address: addressDisplay(site.address),
                    city: parts.city ?? site.city ?? '',
                    country_code: parts.country ?? site.country ?? '',
                    region_code: parts.region ?? site.region ?? '',
                    postal_code: (site.address as Record<string, unknown>)?.postalCode as string ?? '',
                    tax_region: site.tax_region ?? '',
                    vat_rate: site.vat_rate ?? '',
                    active: String(isActive),
                  },
                });
              }}
            >
              <View style={styles.siteHeader}>
                <View style={styles.siteIcon}>
                  <Ionicons 
                    name="location" 
                    size={24} 
                    color={siteActive ? COLORS.primary : COLORS.textMuted} 
                  />
                </View>
                <View style={styles.siteInfo}>
                  <View style={styles.siteNameRow}>
                    <Text style={styles.siteName}>{site.name}</Text>
                    {siteActive && (
                      <View style={styles.activeBadge}>
                        <Text style={styles.activeBadgeText}>Active</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.siteDetailRow}>
                    <Ionicons name="business-outline" size={14} color={COLORS.textMuted} />
                    <Text style={styles.siteAddress}>{addressDisplay(site.address)}</Text>
                  </View>
                  <View style={styles.siteDetailRow}>
                    <Ionicons name="location-outline" size={14} color={COLORS.textMuted} />
                    <Text style={styles.siteLocation}>{siteLocationDisplay}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </View>

              <View style={styles.siteFooter}>
                <View style={styles.taxInfo}>
                  <Ionicons name="receipt-outline" size={14} color={COLORS.accent} />
                  <Text style={styles.taxLabel}>
                    {getVATLabel(site.vat_rate ?? '')} ({site.tax_region ?? '—'})
                  </Text>
                </View>
              </View>
            </Pressable>
            );
          })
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
    paddingBottom: 80,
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


