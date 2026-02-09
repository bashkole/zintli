import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import COLORS from '../../src/constants/colors';
import { CostViewToggle } from '../../src/components/CostViewToggle';
import { SiteFilter } from '../../src/components/SiteFilter';
import { CostViewMode, Site } from '../../src/types';
import backendService, { AuthenticationError } from '../../src/services/backend-api';
import { navigationEmitter } from '../../src/utils/navigation';

export default function ReportsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<CostViewMode>('gross');
  const [selectedSiteId, setSelectedSiteId] = useState<string | undefined>(undefined);
  const [sites, setSites] = useState<Site[]>([]);
  const [sitesLoading, setSitesLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setSitesLoading(true);
    backendService
      .getSites()
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setSites(
          list.map((loc: any) => ({
            id: String(loc.id),
            name: loc.name ?? '',
            organizationId: String(loc.organizationId ?? loc.organization_id ?? ''),
            address: typeof loc.address === 'string' ? loc.address : (loc.address?.raw ?? ''),
            phone: loc.phone ?? '',
            email: loc.email ?? '',
            timezone: loc.timezone ?? 'UTC',
            currency: loc.currency ?? 'USD',
            isActive: loc.isActive ?? loc.is_active ?? true,
            createdAt: loc.createdAt ? new Date(loc.createdAt) : new Date(),
            updatedAt: loc.updatedAt ? new Date(loc.updatedAt) : new Date(),
          }))
        );
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to load sites for reports:', err);
          setSites([]);
        }
      })
      .finally(() => {
        if (!cancelled) setSitesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Report data state
  const [costSummary, setCostSummary] = useState<any>(null);
  const [expenseAnalytics, setExpenseAnalytics] = useState<any>(null);

  useEffect(() => {
    loadReports();
  }, [selectedSiteId]);

  const loadReports = async () => {
    // If redirect is in progress, don't try to load data
    if (navigationEmitter.isRedirectingToLogin()) {
      console.log('🚪 Redirect in progress, skipping report load');
      return;
    }

    setLoading(true);
    console.log('📊 Loading reports for site:', selectedSiteId || 'All Sites');
    
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30); // Last 30 days

      const [summary, expenses] = await Promise.all([
        backendService.getCostSummary({
          siteId: selectedSiteId,
          startDate,
          endDate,
        }),
        backendService.getExpenseAnalytics({
          siteId: selectedSiteId,
          startDate,
          endDate,
        }),
      ]);

      // If redirect started during the API call, stop processing
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect started during load, stopping');
        setLoading(false);
        return;
      }

      setCostSummary(summary);
      setExpenseAnalytics(expenses);
    } catch (error) {
      // Check if it's an authentication error - if so, stop execution (redirect is handling it)
      if (error instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping report load');
        setLoading(false);
        return; // Stop execution, redirect is in progress
      }
      
      console.error('Failed to load reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  // Get the appropriate cost value based on view mode
  const getCostValue = (costBreakdown: any) => {
    if (!costBreakdown) return 0;
    return viewMode === 'gross' ? costBreakdown.grossCost : costBreakdown.netCost;
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Reports & Analytics</Text>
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
        {/* Filters Section */}
        <View style={styles.filtersSection}>
          <CostViewToggle
            value={viewMode}
            onChange={setViewMode}
            style={styles.costToggle}
          />
          <SiteFilter
            sites={sites}
            selectedSiteId={selectedSiteId}
            onSiteChange={setSelectedSiteId}
            style={styles.siteFilter}
          />
        </View>

        {/* Info Badge */}
        <View style={styles.infoBadge}>
          <Ionicons name="information-circle" size={16} color={COLORS.primary} />
          <Text style={styles.infoBadgeText}>
            {viewMode === 'gross' 
              ? 'Gross: Costs without taxes'
              : 'Net: Costs with taxes included'}
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingState}>
            <Ionicons name="hourglass-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.loadingText}>Loading reports...</Text>
          </View>
        ) : costSummary ? (
          <>
            {/* Key Metrics Grid */}
            <View style={styles.metricsGrid}>
              <View style={styles.metricCard}>
                <Ionicons name="trending-up" size={24} color={COLORS.primary} />
                <Text style={styles.metricValue}>
                  {formatCurrency(costSummary.totalRevenue?.value || 0)}
                </Text>
                <Text style={styles.metricLabel}>Total Revenue</Text>
              </View>
              
              <View style={styles.metricCard}>
                <Ionicons name="calculator" size={24} color={COLORS.accent} />
                <Text style={styles.metricValue}>
                  {formatCurrency(getCostValue(costSummary.totalCosts))}
                </Text>
                <Text style={styles.metricLabel}>
                  Total Costs {viewMode === 'gross' ? '(AP)' : '(EP)'}
                </Text>
              </View>
              
              <View style={styles.metricCard}>
                <Ionicons name="stats-chart" size={24} color={COLORS.primary} />
                <Text style={styles.metricValue}>
                  {formatPercentage(
                    viewMode === 'gross' 
                      ? costSummary.profitMargin?.gross || 0
                      : costSummary.profitMargin?.net || 0
                  )}
                </Text>
                <Text style={styles.metricLabel}>Profit Margin</Text>
              </View>
              
              <View style={styles.metricCard}>
                <Ionicons name="receipt" size={24} color={COLORS.accent} />
                <Text style={styles.metricValue}>{costSummary.orders || 0}</Text>
                <Text style={styles.metricLabel}>Orders</Text>
              </View>
            </View>

            {/* Tax Analysis (Net view only) */}
            {viewMode === 'net' && costSummary.totalCosts && (
              <View style={styles.taxCard}>
                <View style={styles.taxHeader}>
                  <Ionicons name="calculator-outline" size={20} color={COLORS.accent} />
                  <Text style={styles.taxTitle}>Tax Analysis</Text>
                </View>
                <View style={styles.taxStats}>
                  <View style={styles.taxStat}>
                    <Text style={styles.taxStatLabel}>Gross (No Tax)</Text>
                    <Text style={styles.taxStatValue}>
                      {formatCurrency(costSummary.totalCosts.grossCost)}
                    </Text>
                  </View>
                  <View style={styles.taxStat}>
                    <Text style={styles.taxStatLabel}>Tax Amount</Text>
                    <Text style={styles.taxStatValue}>
                      {formatCurrency(costSummary.totalCosts.taxAmount)}
                    </Text>
                  </View>
                  <View style={styles.taxStat}>
                    <Text style={styles.taxStatLabel}>Net (With Tax)</Text>
                    <Text style={styles.taxStatValue}>
                      {formatCurrency(costSummary.totalCosts.netCost)}
                    </Text>
                  </View>
                </View>
                <Text style={styles.taxNote}>
                  Average tax rate: {formatPercentage(costSummary.totalCosts.taxRate)}
                </Text>
              </View>
            )}

            {/* Expense Categories */}
            {expenseAnalytics?.categories && expenseAnalytics.categories.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Expenses by Category</Text>
                {expenseAnalytics.categories.map((category: any, index: number) => (
                  <View key={index} style={styles.categoryCard}>
                    <View style={styles.categoryHeader}>
                      <Text style={styles.categoryName}>{category.category}</Text>
                      <Text style={styles.categoryAmount}>
                        {formatCurrency(getCostValue(category.spend))}
                      </Text>
                    </View>
                    <View style={styles.categoryBar}>
                      <View 
                        style={[
                          styles.categoryBarFill, 
                          { width: `${category.percentage}%` }
                        ]} 
                      />
                    </View>
                    <Text style={styles.categoryPercentage}>
                      {formatPercentage(category.percentage)} of total
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Budget Variance */}
            {expenseAnalytics?.budgetAmount && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Budget Status</Text>
                <View style={styles.budgetCard}>
                  <View style={styles.budgetRow}>
                    <Text style={styles.budgetLabel}>Budget</Text>
                    <Text style={styles.budgetValue}>
                      {formatCurrency(expenseAnalytics.budgetAmount)}
                    </Text>
                  </View>
                  <View style={styles.budgetRow}>
                    <Text style={styles.budgetLabel}>Actual Spend</Text>
                    <Text style={styles.budgetValue}>
                      {formatCurrency(getCostValue(expenseAnalytics.totalSpend))}
                    </Text>
                  </View>
                  <View style={styles.budgetRow}>
                    <Text style={[
                      styles.budgetLabel,
                      getCostValue(expenseAnalytics.varianceAmount) > 0 && styles.budgetLabelOver
                    ]}>
                      Variance
                    </Text>
                    <Text style={[
                      styles.budgetValue,
                      styles.budgetValueVariance,
                      getCostValue(expenseAnalytics.varianceAmount) > 0 && styles.budgetValueOver
                    ]}>
                      {getCostValue(expenseAnalytics.varianceAmount) > 0 ? '+' : ''}
                      {formatCurrency(getCostValue(expenseAnalytics.varianceAmount))}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="analytics-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No data yet</Text>
            <Text style={styles.emptySubtext}>
              Start creating recipes and production orders to see analytics
            </Text>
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
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    backgroundColor: COLORS.backgroundLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 80,
    gap: 16,
  },
  filtersSection: {
    gap: 12,
    marginBottom: 8,
  },
  costToggle: {
    marginBottom: 8,
  },
  siteFilter: {
    marginBottom: 8,
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '10',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 8,
  },
  infoBadgeText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '500',
  },
  loadingState: {
    alignItems: 'center',
    paddingVertical: 80,
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 8,
  },
  metricCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  metricLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  taxCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  taxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  taxTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  taxStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  taxStat: {
    alignItems: 'center',
  },
  taxStatLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  taxStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.accent,
  },
  taxNote: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  section: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 12,
  },
  categoryCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  categoryAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  categoryBar: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  categoryBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  categoryPercentage: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  budgetCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  budgetLabelOver: {
    color: COLORS.accent,
    fontWeight: '600',
  },
  budgetValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  budgetValueVariance: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  budgetValueOver: {
    color: COLORS.accent,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});

