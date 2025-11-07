import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

interface PerformanceMetric {
  id: string;
  supplier: {
    name: string;
  };
  location: {
    name: string;
  };
  period: string;
  deliveryTime?: number;
  qualityScore?: number;
  reliability?: number;
  totalOrders: number;
  onTimeOrders: number;
  createdAt: string;
}

export default function SupplierPerformanceScreen() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'month' | 'quarter' | 'year'>('month');

  useEffect(() => {
    loadPerformanceMetrics();
  }, [selectedPeriod]);

  const loadPerformanceMetrics = async () => {
    try {
      setLoading(true);
      // This would call the new supplier management API
      const response = await backendService.getPerformanceMetrics({ 
        period: selectedPeriod === 'month' ? '2024-12' : 
               selectedPeriod === 'quarter' ? '2024-Q4' : '2024'
      });
      setMetrics(response.data || []);
    } catch (error) {
      console.error('Failed to load performance metrics:', error);
      Alert.alert('Error', 'Failed to load performance metrics');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPerformanceMetrics();
    setRefreshing(false);
  };

  const getPerformanceColor = (score: number, type: 'reliability' | 'quality' | 'delivery') => {
    if (type === 'delivery') {
      // Lower delivery time is better
      if (score <= 2) return COLORS.success;
      if (score <= 5) return COLORS.warning;
      return COLORS.error;
    } else {
      // Higher scores are better for reliability and quality
      if (score >= 90) return COLORS.success;
      if (score >= 70) return COLORS.warning;
      return COLORS.error;
    }
  };

  const formatPeriod = (period: string) => {
    if (period.includes('Q')) {
      return period.replace('Q', 'Q');
    }
    if (period.includes('-')) {
      const [year, month] = period.split('-');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                         'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${monthNames[parseInt(month) - 1]} ${year}`;
    }
    return period;
  };

  const getPerformanceIcon = (type: 'reliability' | 'quality' | 'delivery') => {
    switch (type) {
      case 'reliability': return 'checkmark-circle-outline';
      case 'quality': return 'star-outline';
      case 'delivery': return 'time-outline';
      default: return 'help-circle-outline';
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Supplier Performance</Text>
        <Pressable onPress={() => router.push('/performance-settings')}>
          <Ionicons name="settings-outline" size={24} color={COLORS.primary} />
        </Pressable>
      </View>

      {/* Period Filter */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'month', label: 'This Month' },
            { key: 'quarter', label: 'This Quarter' },
            { key: 'year', label: 'This Year' }
          ].map((tab) => (
            <Pressable
              key={tab.key}
              style={[
                styles.filterTab,
                selectedPeriod === tab.key && styles.filterTabActive
              ]}
              onPress={() => setSelectedPeriod(tab.key as any)}
            >
              <Text style={[
                styles.filterTabText,
                selectedPeriod === tab.key && styles.filterTabTextActive
              ]}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading performance data...</Text>
          </View>
        ) : metrics.length > 0 ? (
          metrics.map((metric) => (
            <View key={metric.id} style={styles.metricCard}>
              <View style={styles.metricHeader}>
                <View style={styles.supplierInfo}>
                  <Text style={styles.supplierName}>{metric.supplier.name}</Text>
                  <Text style={styles.locationName}>{metric.location.name}</Text>
                  <Text style={styles.periodText}>{formatPeriod(metric.period)}</Text>
                </View>
                <View style={styles.overallScore}>
                  <Text style={styles.overallScoreText}>
                    {metric.reliability ? `${Math.round(metric.reliability)}%` : 'N/A'}
                  </Text>
                  <Text style={styles.overallScoreLabel}>Overall</Text>
                </View>
              </View>

              <View style={styles.metricsGrid}>
                {/* Reliability */}
                <View style={styles.metricItem}>
                  <View style={styles.metricHeader}>
                    <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.primary} />
                    <Text style={styles.metricLabel}>Reliability</Text>
                  </View>
                  <Text style={[
                    styles.metricValue,
                    { color: metric.reliability ? getPerformanceColor(metric.reliability, 'reliability') : COLORS.textMuted }
                  ]}>
                    {metric.reliability ? `${Math.round(metric.reliability)}%` : 'N/A'}
                  </Text>
                  <Text style={styles.metricSubtext}>
                    {metric.onTimeOrders}/{metric.totalOrders} on time
                  </Text>
                </View>

                {/* Quality Score */}
                <View style={styles.metricItem}>
                  <View style={styles.metricHeader}>
                    <Ionicons name="star-outline" size={20} color={COLORS.accent} />
                    <Text style={styles.metricLabel}>Quality</Text>
                  </View>
                  <Text style={[
                    styles.metricValue,
                    { color: metric.qualityScore ? getPerformanceColor(metric.qualityScore, 'quality') : COLORS.textMuted }
                  ]}>
                    {metric.qualityScore ? `${metric.qualityScore.toFixed(1)}/10` : 'N/A'}
                  </Text>
                  <Text style={styles.metricSubtext}>
                    Average rating
                  </Text>
                </View>

                {/* Delivery Time */}
                <View style={styles.metricItem}>
                  <View style={styles.metricHeader}>
                    <Ionicons name="time-outline" size={20} color={COLORS.info} />
                    <Text style={styles.metricLabel}>Delivery Time</Text>
                  </View>
                  <Text style={[
                    styles.metricValue,
                    { color: metric.deliveryTime ? getPerformanceColor(metric.deliveryTime, 'delivery') : COLORS.textMuted }
                  ]}>
                    {metric.deliveryTime ? `${metric.deliveryTime.toFixed(1)} days` : 'N/A'}
                  </Text>
                  <Text style={styles.metricSubtext}>
                    Average delivery
                  </Text>
                </View>

                {/* Total Orders */}
                <View style={styles.metricItem}>
                  <View style={styles.metricHeader}>
                    <Ionicons name="receipt-outline" size={20} color={COLORS.textMuted} />
                    <Text style={styles.metricLabel}>Total Orders</Text>
                  </View>
                  <Text style={styles.metricValue}>
                    {metric.totalOrders}
                  </Text>
                  <Text style={styles.metricSubtext}>
                    This period
                  </Text>
                </View>
              </View>

              <View style={styles.metricFooter}>
                <Pressable 
                  style={styles.detailsButton}
                  onPress={() => router.push({
                    pathname: '/supplier-performance-detail',
                    params: { 
                      supplierId: metric.supplier.name,
                      locationId: metric.location.name,
                      period: metric.period
                    }
                  })}
                >
                  <Text style={styles.detailsButtonText}>View Details</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="analytics-outline" size={64} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No performance data</Text>
            <Text style={styles.emptySubtitle}>
              Performance metrics will appear here once you have orders and deliveries
            </Text>
            <Pressable 
              style={styles.createButton}
              onPress={() => router.push('/orders')}
            >
              <Text style={styles.createButtonText}>View Orders</Text>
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
  filterContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: COLORS.backgroundLight,
  },
  filterTabActive: {
    backgroundColor: COLORS.primary,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterTabTextActive: {
    color: COLORS.background,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
  metricCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  supplierInfo: {
    flex: 1,
  },
  supplierName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 4,
  },
  locationName: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  periodText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  overallScore: {
    alignItems: 'center',
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  overallScoreText: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  overallScoreLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  metricItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 4,
  },
  metricSubtext: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  metricFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.background,
  },
});
