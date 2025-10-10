import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import COLORS from '../../src/constants/colors';
import { useRouter } from 'expo-router';
import { OfflineBanner } from '../../src/components/OfflineBanner';

export default function HomeScreen() {
  const router = useRouter();

  // Mock data - will come from backend
  const organizationName = "Guekos House";
  const userName = "Admin User";
  const userRole = "Admin";
  const activeShoppingLists = 3;
  const monthlySpending = [
    { month: 'Jan', amount: 12500 },
    { month: 'Feb', amount: 13200 },
    { month: 'Mar', amount: 11800 },
    { month: 'Apr', amount: 14100 },
  ];

  // Site selector
  const [sites, setSites] = useState([
    { id: 1, name: 'Main Kitchen', address: 'Downtown Location', active: true },
    { id: 2, name: 'Branch Kitchen', address: 'Uptown Location', active: false },
    { id: 3, name: 'Catering Unit', address: 'Event Center', active: false },
  ]);
  const [activeSite, setActiveSite] = useState(sites.find(s => s.active) || sites[0]);
  const [showSiteSelector, setShowSiteSelector] = useState(false);

  const handleSiteChange = (site: typeof activeSite) => {
    setActiveSite(site);
    setSites(sites.map(s => ({ ...s, active: s.id === site.id })));
    setShowSiteSelector(false);
    console.log('🏢 Active site changed to:', site.name);
    Alert.alert('Site Changed', `Now viewing data for: ${site.name}`);
  };

  // Calculate trend
  const calculateTrend = () => {
    if (monthlySpending.length < 2) return null;
    
    const current = monthlySpending[monthlySpending.length - 1].amount;
    const previous = monthlySpending[monthlySpending.length - 2].amount;
    const change = current - previous;
    const percentChange = (change / previous) * 100;
    
    return {
      amount: change,
      percent: percentChange,
      direction: change > 0 ? 'up' : 'down',
    };
  };

  const trend = calculateTrend();
  const average = monthlySpending.reduce((sum, m) => sum + m.amount, 0) / monthlySpending.length;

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

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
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
              <Text style={styles.infoValue}>{activeSite.name}</Text>
              <Text style={styles.siteAddress}>{activeSite.address}</Text>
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

          <View style={styles.chartContainer}>
            {monthlySpending.map((item, index) => {
              const maxAmount = Math.max(...monthlySpending.map(m => m.amount));
              const heightPercent = (item.amount / maxAmount) * 100;
              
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
                ${(monthlySpending[monthlySpending.length - 1].amount / 1000).toFixed(1)}k
              </Text>
            </View>
          </View>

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
                    site.id === activeSite.id && styles.siteOptionActive
                  ]}
                  onPress={() => handleSiteChange(site)}
                >
                  <View style={styles.siteOptionIcon}>
                    <Ionicons 
                      name={site.id === activeSite.id ? "radio-button-on" : "radio-button-off"} 
                      size={24} 
                      color={site.id === activeSite.id ? COLORS.primary : COLORS.textMuted} 
                    />
                  </View>
                  <View style={styles.siteOptionInfo}>
                    <Text style={[
                      styles.siteOptionName,
                      site.id === activeSite.id && styles.siteOptionNameActive
                    ]}>
                      {site.name}
                    </Text>
                    <Text style={styles.siteOptionAddress}>{site.address}</Text>
                  </View>
                  {site.id === activeSite.id && (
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
