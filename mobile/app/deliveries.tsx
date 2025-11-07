import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

interface Delivery {
  id: string;
  deliveryNumber: string;
  supplier: {
    name: string;
  };
  location: {
    name: string;
  };
  status: 'PENDING' | 'IN_TRANSIT' | 'DELIVERED' | 'PARTIALLY_DELIVERED' | 'CANCELLED';
  deliveredAt?: string;
  receivedBy?: string;
  notes?: string;
  createdAt: string;
  deliveryLines: Array<{
    product: {
      name: string;
    };
    quantity: number;
    unitPrice: number;
  }>;
}

export default function DeliveriesScreen() {
  const router = useRouter();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'in_transit' | 'delivered'>('all');

  useEffect(() => {
    loadDeliveries();
  }, [filter]);

  const loadDeliveries = async () => {
    try {
      setLoading(true);
      // This would call the new supplier management API
      const response = await backendService.getDeliveries({ 
        status: filter === 'all' ? undefined : filter.toUpperCase().replace('_', '_')
      });
      setDeliveries(response.data || []);
    } catch (error) {
      console.error('Failed to load deliveries:', error);
      Alert.alert('Error', 'Failed to load deliveries');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDeliveries();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return COLORS.warning;
      case 'IN_TRANSIT': return COLORS.info;
      case 'DELIVERED': return COLORS.success;
      case 'PARTIALLY_DELIVERED': return COLORS.accent;
      case 'CANCELLED': return COLORS.error;
      default: return COLORS.textMuted;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING': return 'time-outline';
      case 'IN_TRANSIT': return 'car-outline';
      case 'DELIVERED': return 'checkmark-done-outline';
      case 'PARTIALLY_DELIVERED': return 'checkmark-circle-outline';
      case 'CANCELLED': return 'close-circle-outline';
      default: return 'help-circle-outline';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredDeliveries = deliveries.filter(delivery => {
    if (filter === 'all') return true;
    return delivery.status.toLowerCase().replace('_', '_') === filter;
  });

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Deliveries</Text>
        <Pressable onPress={() => router.push('/create-delivery')}>
          <Ionicons name="add" size={24} color={COLORS.primary} />
        </Pressable>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'all', label: 'All' },
            { key: 'pending', label: 'Pending' },
            { key: 'in_transit', label: 'In Transit' },
            { key: 'delivered', label: 'Delivered' }
          ].map((tab) => (
            <Pressable
              key={tab.key}
              style={[
                styles.filterTab,
                filter === tab.key && styles.filterTabActive
              ]}
              onPress={() => setFilter(tab.key as any)}
            >
              <Text style={[
                styles.filterTabText,
                filter === tab.key && styles.filterTabTextActive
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
            <Text style={styles.loadingText}>Loading deliveries...</Text>
          </View>
        ) : filteredDeliveries.length > 0 ? (
          filteredDeliveries.map((delivery) => (
            <Pressable
              key={delivery.id}
              style={styles.deliveryCard}
              onPress={() => router.push({
                pathname: '/delivery-detail',
                params: { id: delivery.id }
              })}
            >
              <View style={styles.deliveryHeader}>
                <View style={styles.deliveryInfo}>
                  <Text style={styles.deliveryNumber}>{delivery.deliveryNumber}</Text>
                  <Text style={styles.supplierName}>{delivery.supplier.name}</Text>
                  <Text style={styles.locationName}>{delivery.location.name}</Text>
                </View>
                <View style={styles.deliveryStatus}>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(delivery.status) + '20' }]}>
                    <Ionicons 
                      name={getStatusIcon(delivery.status) as any} 
                      size={16} 
                      color={getStatusColor(delivery.status)} 
                    />
                    <Text style={[styles.statusText, { color: getStatusColor(delivery.status) }]}>
                      {delivery.status.replace('_', ' ')}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.deliveryDetails}>
                <View style={styles.deliveryItem}>
                  <Ionicons name="calendar-outline" size={16} color={COLORS.textMuted} />
                  <Text style={styles.deliveryItemText}>
                    Created {formatDate(delivery.createdAt)}
                  </Text>
                </View>

                {delivery.deliveredAt && (
                  <View style={styles.deliveryItem}>
                    <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.success} />
                    <Text style={styles.deliveryItemText}>
                      Delivered {formatDateTime(delivery.deliveredAt)}
                    </Text>
                  </View>
                )}

                {delivery.receivedBy && (
                  <View style={styles.deliveryItem}>
                    <Ionicons name="person-outline" size={16} color={COLORS.textMuted} />
                    <Text style={styles.deliveryItemText}>
                      Received by {delivery.receivedBy}
                    </Text>
                  </View>
                )}

                <View style={styles.deliveryItem}>
                  <Ionicons name="cube-outline" size={16} color={COLORS.textMuted} />
                  <Text style={styles.deliveryItemText}>
                    {delivery.deliveryLines.length} item{delivery.deliveryLines.length !== 1 ? 's' : ''}
                  </Text>
                </View>

                {delivery.notes && (
                  <View style={styles.deliveryItem}>
                    <Ionicons name="document-text-outline" size={16} color={COLORS.textMuted} />
                    <Text style={styles.deliveryItemText} numberOfLines={1}>
                      {delivery.notes}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.deliveryFooter}>
                <Text style={styles.deliveryFooterText}>
                  Tap to view details
                </Text>
                <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
              </View>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="car-outline" size={64} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No deliveries found</Text>
            <Text style={styles.emptySubtitle}>
              {filter === 'all' 
                ? 'Create your first delivery to get started'
                : `No ${filter.replace('_', ' ')} deliveries found`
              }
            </Text>
            <Pressable 
              style={styles.createButton}
              onPress={() => router.push('/create-delivery')}
            >
              <Text style={styles.createButtonText}>Create Delivery</Text>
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
  deliveryCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  deliveryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  deliveryInfo: {
    flex: 1,
  },
  deliveryNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 4,
  },
  supplierName: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  locationName: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  deliveryStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deliveryDetails: {
    gap: 8,
    marginBottom: 12,
  },
  deliveryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deliveryItemText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    flex: 1,
  },
  deliveryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  deliveryFooterText: {
    fontSize: 12,
    color: COLORS.textMuted,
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
