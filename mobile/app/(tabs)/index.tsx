import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Modal, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import React, { useState, useEffect } from 'react';
import COLORS from '../../src/constants/colors';
import { useRouter, useFocusEffect } from 'expo-router';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../src/stores/auth';

function addressDisplay(addr: unknown): string {
  if (addr == null) return '';
  if (typeof addr === 'string') return addr;
  if (typeof addr === 'object' && addr !== null && 'raw' in addr) return (addr as { raw?: string }).raw ?? '';
  if (typeof addr === 'object' && addr !== null) {
    const o = addr as Record<string, unknown>;
    return [o.city, o.region, o.postalCode, o.country].filter(Boolean).join(', ') || '';
  }
  return '';
}

export default function HomeScreen() {
  const router = useRouter();
  const auth = useAuth();

  // Load from API/storage - no hardcoded data
  const [organizationName, setOrganizationName] = useState<string>('Loading...');
  const [userName, setUserName] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('');
  const [activeShoppingLists, setActiveShoppingLists] = useState<number>(0);
  const [monthlySpending, setMonthlySpending] = useState<Array<{month: string; amount: number}>>([]);

  // Site selector
  const [sites, setSites] = useState<Array<{id: number; name: string; address: string; active: boolean}>>([]);
  const [activeSite, setActiveSite] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showSiteSelector, setShowSiteSelector] = useState(false);

  // Sync activeSite with auth.currentSite
  useEffect(() => {
    if (auth.currentSite) {
      setActiveSite(auth.currentSite);
    }
  }, [auth.currentSite]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Reload data when screen comes into focus, but don't reset selected site
  useFocusEffect(
    React.useCallback(() => {
      loadSitesOnly();
    }, [])
  );

  const loadSitesOnly = async () => {
    try {
      // Load sites from API only - don't change active site
      const { default: backendService } = await import('../../src/services/backend-api');
      const sitesData = await backendService.getSites();
      console.log('📍 Dashboard refreshed sites:', sitesData?.length || 0);
      
      if (sitesData && sitesData.length > 0) {
        const toAddressString = (addr: any): string => {
          if (!addr) return '';
          if (typeof addr === 'string') return addr;
          return (addr.raw ?? [addr.city, addr.region, addr.postalCode, addr.country].filter(Boolean).join(', ')) || '';
        };
        const formattedSites = sitesData.map((site: any) => ({
          id: site.id || site.uuid,
          name: site.name || 'Unnamed Site',
          address: toAddressString(site.address),
          active: site.isActive ?? site.active ?? true,
        }));
        setSites(formattedSites);
        
        // Only set active site if none is currently selected
        if (!activeSite && !auth.currentSite) {
          setActiveSite(formattedSites[0]);
          auth.selectSite(formattedSites[0] as any);
        }
      }
    } catch (error) {
      console.error('Failed to refresh sites:', error);
    }
  };

  const loadDashboardData = async () => {
    try {
      // Load user info from storage
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        const displayName = user.name || user.first_name || user.username || user.email || 'Unknown User';
        const role = user.role?.name || user.role || 'User';
        setUserName(displayName);
        setUserRole(role);
      }

      // Load organization from storage
      const orgStr = await AsyncStorage.getItem('organization');
      if (orgStr) {
        const org = JSON.parse(orgStr);
        setOrganizationName(org.name || 'No Organization');
      } else {
        setOrganizationName('No Organization');
      }

      // Load sites from API
      const { default: backendService } = await import('../../src/services/backend-api');
      const sitesData = await backendService.getSites();
      console.log('📍 Dashboard loaded sites:', sitesData?.length || 0);
      
      if (sitesData && sitesData.length > 0) {
        const toAddressString = (addr: any): string => {
          if (!addr) return '';
          if (typeof addr === 'string') return addr;
          return (addr.raw ?? [addr.city, addr.region, addr.postalCode, addr.country].filter(Boolean).join(', ')) || '';
        };
        const formattedSites = sitesData.map((site: any) => ({
          id: site.id || site.uuid,
          name: site.name || 'Unnamed Site',
          address: toAddressString(site.address),
          active: site.isActive ?? site.active ?? true,
        }));
        setSites(formattedSites);
        
        // Use auth context's currentSite if available, otherwise load from storage
        if (auth.currentSite) {
          const foundSite = formattedSites.find((s: any) => s.id === auth.currentSite?.id);
          if (foundSite) {
            setActiveSite(foundSite);
          } else {
            setActiveSite(formattedSites[0]);
            auth.selectSite(formattedSites[0] as any);
          }
        } else {
          // Load from AsyncStorage as fallback
          const activeSiteStr = await AsyncStorage.getItem('currentSite');
          if (activeSiteStr) {
            const savedSite = JSON.parse(activeSiteStr);
            const foundSite = formattedSites.find((s: any) => s.id === savedSite.id);
            if (foundSite) {
              setActiveSite(foundSite);
              auth.selectSite(foundSite as any);
            } else {
              setActiveSite(formattedSites[0]);
              auth.selectSite(formattedSites[0] as any);
            }
          } else {
            setActiveSite(formattedSites[0]);
            auth.selectSite(formattedSites[0] as any);
          }
        }
      } else {
        setSites([]);
        setActiveSite(null);
      }

      setActiveShoppingLists(0);
      setMonthlySpending([]);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSitesOnly();
    setRefreshing(false);
  };

  const handleSiteChange = (site: typeof activeSite) => {
    if (!site) return;
    
    // Use auth context to properly persist the site selection
    auth.selectSite(site as any);
    setActiveSite(site);
    setSites(sites.map(s => ({ ...s, active: s.id === site.id })));
    setShowSiteSelector(false);
    console.log('🏢 Active site changed to:', site.name);
    Alert.alert('Site Changed', `Now viewing data for: ${site.name}`);
  };

  // Calculate trend
  const calculateTrend = () => {
    if (!monthlySpending || monthlySpending.length < 2) return null;
    
    const current = monthlySpending[monthlySpending.length - 1];
    const previous = monthlySpending[monthlySpending.length - 2];
    
    if (!current || !previous || typeof current.amount === 'undefined' || typeof previous.amount === 'undefined') {
      return null;
    }
    
    const change = current.amount - previous.amount;
    const percentChange = previous.amount !== 0 ? (change / previous.amount) * 100 : 0;
    
    return {
      amount: change,
      percent: percentChange,
      direction: change > 0 ? 'up' : 'down',
    };
  };

  const trend = calculateTrend();
  const average = (monthlySpending && monthlySpending.length > 0)
    ? monthlySpending.reduce((sum, m) => sum + (m?.amount || 0), 0) / monthlySpending.length 
    : 0;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <Text style={styles.headerSubtitle}>Welcome back!</Text>
        </View>
        <Pressable 
          style={styles.scanButton}
          onPress={() => router.push({
            pathname: '/barcode-scanner',
            params: { mode: 'add' }
          })}
        >
          <Ionicons name="barcode-outline" size={28} color={COLORS.primary} />
        </Pressable>
      </View>

      <OfflineBanner />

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
        {/* Organization Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="business" size={24} color={COLORS.primary} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Organization</Text>
              <Text style={styles.infoValue}>{organizationName}</Text>
            </View>
            <Pressable onPress={() => router.push('/(auth)/organizations')}>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* Active Site Selector */}
        <Pressable 
          style={styles.siteCard}
          onPress={() => setShowSiteSelector(true)}
        >
          <View style={styles.infoRow}>
            <Ionicons name="location" size={24} color={COLORS.accent} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Active Site</Text>
              <Text style={styles.infoValue}>{activeSite?.name || 'No Site Selected'}</Text>
              <Text style={styles.siteAddress}>{addressDisplay(activeSite?.address) || 'Configure sites in settings'}</Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={COLORS.textMuted} />
          </View>
        </Pressable>

        {/* User Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="person" size={24} color={COLORS.accent} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>User</Text>
              <Text style={styles.infoValue}>{userName}</Text>
              <Text style={styles.infoSubvalue}>Role: {userRole}</Text>
            </View>
            <Pressable onPress={() => router.push('/profile')}>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* Active Shopping Lists */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="cart" size={24} color={COLORS.primary} />
              <Text style={styles.cardTitle}>Active Shopping Lists</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{activeShoppingLists}</Text>
            </View>
          </View>
          
          <View style={styles.listItem}>
            <View style={styles.listDot} />
            <Text style={styles.listText}>Weekly Supplier Order - Produce</Text>
            <Text style={styles.listAmount}>$850</Text>
          </View>
          <View style={styles.listItem}>
            <View style={styles.listDot} />
            <Text style={styles.listText}>Monthly Supplier Order - Meat</Text>
            <Text style={styles.listAmount}>$1,240</Text>
          </View>
          <View style={styles.listItem}>
            <View style={styles.listDot} />
            <Text style={styles.listText}>Dry Goods Restock</Text>
            <Text style={styles.listAmount}>$430</Text>
          </View>

          <Pressable 
            style={styles.viewAllButton}
            onPress={() => router.push('/(tabs)/shopping')}
          >
            <Text style={styles.viewAllText}>View All Lists</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
          </Pressable>
        </View>

        {/* Monthly Expenditure Graph */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="trending-up" size={24} color={COLORS.accent} />
              <Text style={styles.cardTitle}>Monthly Expenditure</Text>
            </View>
            <View style={styles.cardHeaderRight}>
              {trend && (
                <View style={styles.trendBadge}>
                  <Ionicons 
                    name={trend.direction === 'up' ? 'trending-up' : 'trending-down'} 
                    size={16} 
                    color={trend.direction === 'up' ? COLORS.error : COLORS.primary} 
                  />
                  <Text style={[
                    styles.trendText,
                    { color: trend.direction === 'up' ? COLORS.error : COLORS.primary }
                  ]}>
                    {Math.abs(trend.percent).toFixed(1)}%
                  </Text>
                </View>
              )}
              <Text style={styles.cardSubtitle}>Last 4 months</Text>
            </View>
          </View>

          {monthlySpending && monthlySpending.length > 0 ? (
            <>
              <View style={styles.chartContainer}>
                {monthlySpending.map((item, index) => {
                  if (!item || typeof item.amount === 'undefined') return null;
                  
                  const amounts = monthlySpending.map(m => m?.amount || 0).filter(a => a > 0);
                  const maxAmount = amounts.length > 0 ? Math.max(...amounts) : 1;
                  const heightPercent = maxAmount > 0 ? (item.amount / maxAmount) * 100 : 0;
                  
                  return (
                    <View key={index} style={styles.chartBar}>
                      <View style={styles.barContainer}>
                        <View style={[styles.bar, { height: `${heightPercent}%` }]} />
                      </View>
                      <Text style={styles.barLabel}>{item.month}</Text>
                      <Text style={styles.barValue}>${(item.amount / 1000).toFixed(1)}k</Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.chartSummary}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Average</Text>
                  <Text style={styles.summaryValue}>
                    ${(average / 1000).toFixed(1)}k
                  </Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>This Month</Text>
                  <Text style={styles.summaryValue}>
                    ${((monthlySpending[monthlySpending.length - 1]?.amount || 0) / 1000).toFixed(1)}k
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.emptyChart}>
              <Ionicons name="bar-chart-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No spending data yet</Text>
              <Text style={styles.emptySubtext}>Data will appear once you start tracking expenses</Text>
            </View>
          )}

          {/* Insight Message */}
          {trend && (
            <View style={styles.insightCard}>
              <Ionicons name="bulb" size={20} color={COLORS.accent} />
              <View style={styles.insightContent}>
                <Text style={styles.insightText}>
                  {trend.direction === 'up' 
                    ? `Spending increased by ${Math.abs(trend.percent).toFixed(1)}% this month. Review supplier prices for savings opportunities.`
                    : `Great! Spending decreased by ${Math.abs(trend.percent).toFixed(1)}% this month.`}
                </Text>
              </View>
              <Pressable onPress={() => router.push('/(tabs)/suppliers')}>
                <Ionicons name="arrow-forward-circle" size={24} color={COLORS.accent} />
              </Pressable>
            </View>
          )}

          <Pressable 
            style={styles.viewAllButton}
            onPress={() => router.push('/(tabs)/reports')}
          >
            <Text style={styles.viewAllText}>View Full Reports</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.accent} />
          </Pressable>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <Pressable 
              style={styles.actionButton}
              onPress={() => router.push('/(tabs)/recipes')}
            >
              <Ionicons name="add-circle" size={32} color={COLORS.primary} />
              <Text style={styles.actionText}>New Recipe</Text>
            </Pressable>
            <Pressable 
              style={styles.actionButton}
              onPress={() => router.push('/(tabs)/ingredients')}
            >
              <Ionicons name="nutrition" size={32} color={COLORS.accent} />
              <Text style={styles.actionText}>Add Ingredient</Text>
            </Pressable>
            <Pressable 
              style={styles.actionButton}
              onPress={() => router.push('/(tabs)/shopping')}
            >
              <Ionicons name="list" size={32} color={COLORS.primary} />
              <Text style={styles.actionText}>Shopping List</Text>
            </Pressable>
            <Pressable 
              style={styles.actionButton}
              onPress={() => router.push('/(tabs)/production')}
            >
              <Ionicons name="restaurant" size={32} color={COLORS.accent} />
              <Text style={styles.actionText}>Production</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Site Selector Modal */}
      <Modal
        visible={showSiteSelector}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSiteSelector(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setShowSiteSelector(false)}
        >
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Active Site</Text>
              <Pressable onPress={() => setShowSiteSelector(false)}>
                <Ionicons name="close" size={28} color={COLORS.foreground} />
              </Pressable>
            </View>

            <ScrollView style={styles.siteList}>
              {sites.map((site) => (
                <Pressable
                  key={site.id}
                  style={[
                    styles.siteOption,
                    site.id === activeSite?.id && styles.siteOptionActive
                  ]}
                  onPress={() => handleSiteChange(site)}
                >
                  <View style={styles.siteOptionIcon}>
                    <Ionicons
                      name={site.id === activeSite?.id ? "radio-button-on" : "radio-button-off"}
                      size={24}
                      color={site.id === activeSite?.id ? COLORS.primary : COLORS.textMuted}
                    />
                  </View>
                  <View style={styles.siteOptionInfo}>
                    <Text style={[
                      styles.siteOptionName,
                      site.id === activeSite?.id && styles.siteOptionNameActive
                    ]}>
                      {site.name}
                    </Text>
                    <Text style={styles.siteOptionAddress}>{addressDisplay(site.address)}</Text>
                  </View>
                  {site.id === activeSite?.id && (
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeBadgeText}>Active</Text>
                    </View>
                  )}
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable 
                style={styles.manageSitesButton}
                onPress={() => {
                  setShowSiteSelector(false);
                  router.push('/(auth)/sites');
                }}
              >
                <Ionicons name="settings-outline" size={20} color={COLORS.primary} />
                <Text style={styles.manageSitesButtonText}>Manage All Sites</Text>
              </Pressable>

              <Pressable 
                style={styles.createSiteButton}
                onPress={() => {
                  setShowSiteSelector(false);
                  router.push('/create-site');
                }}
              >
                <Ionicons name="add-circle" size={20} color={COLORS.background} />
                <Text style={styles.createSiteButtonText}>Create New Site</Text>
              </Pressable>
            </View>
          </Pressable>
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
  scanButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.foreground,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 80,
    gap: 16,
  },
  infoCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  infoSubvalue: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  siteCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  siteAddress: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardHeaderRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  cardSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.background,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  trendText: {
    fontSize: 13,
    fontWeight: '700',
  },
  insightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.accent + '15',
    padding: 12,
    borderRadius: 8,
    marginTop: 4,
  },
  insightContent: {
    flex: 1,
  },
  insightText: {
    fontSize: 13,
    color: COLORS.foreground,
    lineHeight: 18,
  },
  badge: {
    backgroundColor: COLORS.primary,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.background,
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
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  siteList: {
    padding: 16,
  },
  siteOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  siteOptionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  siteOptionIcon: {
    marginRight: 12,
  },
  siteOptionInfo: {
    flex: 1,
  },
  siteOptionName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  siteOptionNameActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  siteOptionAddress: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  activeBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.background,
    textTransform: 'uppercase',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 8,
  },
  manageSitesButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  manageSitesButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  createSiteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
  },
  createSiteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.background,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  listDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  listText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.foreground,
  },
  listAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.accent,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 4,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 120,
    paddingVertical: 8,
  },
  chartBar: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barContainer: {
    width: '80%',
    height: 100,
    justifyContent: 'flex-end',
  },
  bar: {
    backgroundColor: COLORS.accent,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  barLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  barValue: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  chartSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  summaryItem: {
    alignItems: 'center',
  },
  emptyChart: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.foreground,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginTop: 8,
  },
  quickActions: {
    gap: 12,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.foreground,
  },
});
