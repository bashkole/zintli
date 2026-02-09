import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import React from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import COLORS from '../../src/constants/colors';
import backendService, { AuthenticationError } from '../../src/services/backend-api';
import { SkeletonCard } from '../../src/components/SkeletonCard';
import { navigationEmitter } from '../../src/utils/navigation';

export default function OrdersScreen() {
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'draft' | 'submitted' | 'approved' | 'completed'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, [selectedFilter]);

  // Reload when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadOrders();
    }, [])
  );

  const loadOrders = async () => {
    // If redirect is in progress, don't try to load data
    if (navigationEmitter.isRedirectingToLogin()) {
      console.log('🚪 Redirect in progress, skipping order load');
      return;
    }

    setLoading(true);
    try {
      console.log('📋 Loading orders from database...');
      
      // Use the proper orders endpoint (with fallback to shopping lists)
      const response = await backendService.getOrders({ 
        status: selectedFilter === 'all' ? undefined : selectedFilter.toUpperCase() 
      });
      
      // If redirect started during the API call, stop processing
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect started during load, stopping');
        setLoading(false);
        return;
      }
      
      const ordersData = response.data || [];
      console.log('✅ Loaded orders:', ordersData.length);
      
      // Normalize order data format
      const normalizedOrders = Array.isArray(ordersData) ? ordersData.map((order: any) => ({
        id: order.id,
        name: order.name || `Order #${order.id}`,
        type: order.type || 'shopping_list',
        status: order.status?.toLowerCase() || determineStatus(order),
        supplier: order.supplier || order.supplierName || 'Mixed Suppliers',
        items: order.items || order.itemCount || 0,
        total: order.total || calculateTotal(order),
        created_at: order.created_at || order.createdAt,
        submitted_at: order.submitted_at || order.submittedAt || null,
        approved_at: order.approved_at || order.approvedAt || null,
      })) : [];
      
      setOrders(normalizedOrders);
    } catch (error) {
      // Check if it's an authentication error - if so, stop execution (redirect is handling it)
      if (error instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping order load');
        setLoading(false);
        return; // Stop execution, redirect is in progress
      }
      
      console.error('❌ Failed to load orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const determineStatus = (list: any): 'draft' | 'submitted' | 'approved' | 'completed' => {
    // For now, use heuristics - should be added to backend model
    if (list.status) return list.status;
    if (list.completed_at) return 'completed';
    if (list.approved_at) return 'approved';
    if (list.submitted_at) return 'submitted';
    return 'draft';
  };

  const calculateTotal = (list: any): number => {
    // Calculate total from entries if available
    if (list.entries && Array.isArray(list.entries)) {
      return list.entries.reduce((sum: number, entry: any) => {
        return sum + (entry.price || 0) * (entry.amount || 0);
      }, 0);
    }
    return 0;
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  // Filter orders by status
  const filteredOrders = orders.filter((order) => {
    if (selectedFilter === 'all') return true;
    return order.status === selectedFilter;
  });

  // Calculate status counts
  const statusCounts = {
    all: orders.length,
    draft: orders.filter(o => o.status === 'draft').length,
    submitted: orders.filter(o => o.status === 'submitted').length,
    approved: orders.filter(o => o.status === 'approved').length,
    completed: orders.filter(o => o.status === 'completed').length,
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return COLORS.textMuted;
      case 'submitted': return COLORS.warning;
      case 'approved': return COLORS.success;
      case 'completed': return COLORS.primary;
      default: return COLORS.textMuted;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'draft': return 'document-outline';
      case 'submitted': return 'send-outline';
      case 'approved': return 'checkmark-circle-outline';
      case 'completed': return 'checkmark-done-circle';
      default: return 'document-outline';
    }
  };

  const handleOrderAction = (order: any, action: 'submit' | 'approve' | 'complete' | 'cancel') => {
    Alert.alert(
      `${action.charAt(0).toUpperCase() + action.slice(1)} Order`,
      `Are you sure you want to ${action} order "${order.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              console.log(`📋 ${action} order ${order.id}...`);
              
              // Use specific API methods for each action
              switch (action) {
                case 'submit':
                  await backendService.submitOrder(order.id);
                  break;
                case 'approve':
                  await backendService.approveOrder(order.id);
                  break;
                case 'complete':
                  await backendService.completeOrder(order.id);
                  break;
                case 'cancel':
                  await backendService.cancelOrder(order.id);
                  break;
              }
              
              Alert.alert('Success', `Order ${action}ed successfully`);
              await loadOrders();
            } catch (error: any) {
              console.error(`❌ Failed to ${action} order:`, error);
              Alert.alert('Error', error.message || `Failed to ${action} order`);
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Orders</Text>
        <Pressable 
          style={styles.addButton}
          onPress={() => router.push('/shopping')}
        >
          <Ionicons name="add" size={24} color={COLORS.background} />
        </Pressable>
      </View>

      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Pressable 
              style={[styles.filterButton, selectedFilter === 'all' && styles.filterButtonActive]}
              onPress={() => setSelectedFilter('all')}
            >
              <Text style={[styles.filterText, selectedFilter === 'all' && styles.filterTextActive]}>
                All ({statusCounts.all})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterButton, selectedFilter === 'draft' && styles.filterButtonActive]}
              onPress={() => setSelectedFilter('draft')}
            >
              <Text style={[styles.filterText, selectedFilter === 'draft' && styles.filterTextActive]}>
                Draft ({statusCounts.draft})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterButton, selectedFilter === 'submitted' && styles.filterButtonActive]}
              onPress={() => setSelectedFilter('submitted')}
            >
              <Text style={[styles.filterText, selectedFilter === 'submitted' && styles.filterTextActive]}>
                Submitted ({statusCounts.submitted})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterButton, selectedFilter === 'approved' && styles.filterButtonActive]}
              onPress={() => setSelectedFilter('approved')}
            >
              <Text style={[styles.filterText, selectedFilter === 'approved' && styles.filterTextActive]}>
                Approved ({statusCounts.approved})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterButton, selectedFilter === 'completed' && styles.filterButtonActive]}
              onPress={() => setSelectedFilter('completed')}
            >
              <Text style={[styles.filterText, selectedFilter === 'completed' && styles.filterTextActive]}>
                Completed ({statusCounts.completed})
              </Text>
            </Pressable>
          </ScrollView>
        </View>

        {/* Orders List */}
        {loading ? (
          <View style={styles.ordersList}>
            {[1, 2, 3, 4, 5].map((i) => (
              <SkeletonCard key={i} height={120} style={{ marginBottom: 12 }} />
            ))}
          </View>
        ) : filteredOrders.length > 0 ? (
          <View style={styles.ordersList}>
            {filteredOrders.map((order) => (
              <Pressable 
                key={order.id} 
                style={styles.orderCard}
                onPress={() => router.push({
                  pathname: '/shopping-list-detail',
                  params: { id: order.id }
                })}
              >
                {/* Order Header */}
                <View style={styles.orderHeader}>
                  <View style={styles.orderIconBadge}>
                    <Ionicons 
                      name={getStatusIcon(order.status)} 
                      size={24} 
                      color={getStatusColor(order.status)} 
                    />
                  </View>
                  <View style={styles.orderMainInfo}>
                    <Text style={styles.orderName}>{order.name}</Text>
                    <Text style={styles.orderMeta}>
                      {order.supplier} • {order.items} items
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) + '20' }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
                      {order.status}
                    </Text>
                  </View>
                </View>

                {/* Order Details */}
                <View style={styles.orderDetails}>
                  <View style={styles.orderDetailRow}>
                    <Ionicons name="calendar-outline" size={14} color={COLORS.textMuted} />
                    <Text style={styles.orderDetailText}>
                      Created: {new Date(order.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  {order.total > 0 && (
                    <View style={styles.orderDetailRow}>
                      <Ionicons name="cash-outline" size={14} color={COLORS.textMuted} />
                      <Text style={styles.orderDetailText}>
                        Total: €{order.total.toFixed(2)}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Action Buttons */}
                <View style={styles.orderActions}>
                  {order.status === 'draft' && (
                    <Pressable 
                      style={styles.actionButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleOrderAction(order, 'submit');
                      }}
                    >
                      <Ionicons name="send" size={16} color={COLORS.primary} />
                      <Text style={styles.actionButtonText}>Submit</Text>
                    </Pressable>
                  )}
                  {order.status === 'submitted' && (
                    <>
                      <Pressable 
                        style={styles.actionButton}
                        onPress={(e) => {
                          e.stopPropagation();
                          handleOrderAction(order, 'approve');
                        }}
                      >
                        <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                        <Text style={styles.actionButtonText}>Approve</Text>
                      </Pressable>
                      <Pressable 
                        style={[styles.actionButton, styles.actionButtonDanger]}
                        onPress={(e) => {
                          e.stopPropagation();
                          handleOrderAction(order, 'cancel');
                        }}
                      >
                        <Ionicons name="close-circle" size={16} color={COLORS.error} />
                        <Text style={[styles.actionButtonText, styles.actionButtonDangerText]}>Cancel</Text>
                      </Pressable>
                    </>
                  )}
                  {order.status === 'approved' && (
                    <Pressable 
                      style={styles.actionButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleOrderAction(order, 'complete');
                      }}
                    >
                      <Ionicons name="checkmark-done" size={16} color={COLORS.primary} />
                      <Text style={styles.actionButtonText}>Complete</Text>
                    </Pressable>
                  )}
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={64} color={COLORS.textMuted} />
            <Text style={styles.emptyStateTitle}>
              {selectedFilter === 'all' ? 'No Orders Yet' : `No ${selectedFilter} Orders`}
            </Text>
            <Text style={styles.emptyStateText}>
              {selectedFilter === 'all' 
                ? 'Create a shopping list to generate orders'
                : `No orders in ${selectedFilter} status`}
            </Text>
            <Pressable 
              style={styles.emptyStateButton}
              onPress={() => router.push('/shopping')}
            >
              <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
              <Text style={styles.emptyStateButtonText}>Create Shopping List</Text>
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
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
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
  filterContainer: {
    marginBottom: 20,
  },
  filterButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.background,
  },
  ordersList: {
    gap: 12,
  },
  orderCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  orderIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderMainInfo: {
    flex: 1,
    gap: 4,
  },
  orderName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  orderMeta: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  orderDetails: {
    gap: 8,
    paddingLeft: 60,
  },
  orderDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderDetailText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  orderActions: {
    flexDirection: 'row',
    gap: 8,
    paddingLeft: 60,
    paddingTop: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.background,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionButtonDanger: {
    borderColor: COLORS.error + '40',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  actionButtonDangerText: {
    color: COLORS.error,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    gap: 16,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  emptyStateText: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  emptyStateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary + '15',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyStateButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

