import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../../src/constants/colors';
import backendService, { AuthenticationError } from '../../src/services/backend-api';
import { navigationEmitter } from '../../src/utils/navigation';

export default function ShoppingScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [shoppingLists, setShoppingLists] = useState<any[]>([]);

  useEffect(() => {
    loadShoppingLists();
  }, []);

  const loadShoppingLists = async () => {
    // If redirect is in progress, don't try to load data
    if (navigationEmitter.isRedirectingToLogin()) {
      console.log('🚪 Redirect in progress, skipping shopping list load');
      return;
    }

    try {
      console.log('🛒 Loading shopping lists from database...');
      const lists = await backendService.getShoppingLists();
      
      // If redirect started during the API call, stop processing
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect started during load, stopping');
        return;
      }
      
      console.log('📦 Loaded shopping lists:', lists?.length || 0);
      console.log('Shopping lists data:', lists);
      setShoppingLists(Array.isArray(lists) ? lists : []);
    } catch (error) {
      // Check if it's an authentication error - if so, stop execution (redirect is handling it)
      if (error instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping shopping list load');
        return; // Stop execution, redirect is in progress
      }
      
      console.error('❌ Failed to load shopping lists:', error);
      setShoppingLists([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadShoppingLists();
    setRefreshing(false);
  };
  
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Shopping Lists</Text>
        <View style={styles.headerButtons}>
          <Pressable 
            style={styles.scanButton}
            onPress={() => router.push({
              pathname: '/barcode-scanner',
              params: { mode: 'remove' }
            })}
          >
            <Ionicons name="barcode-outline" size={22} color={COLORS.primary} />
          </Pressable>
          <Pressable 
            style={styles.addButton}
            onPress={() => router.push('/shopping-list-new')}
          >
            <Ionicons name="add" size={24} color={COLORS.background} />
          </Pressable>
        </View>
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
        {shoppingLists.length > 0 ? (
          <View style={styles.listsContainer}>
            {shoppingLists.map((list) => (
              <View key={list.id} style={styles.listCard}>
                <View style={styles.listHeader}>
                  <Ionicons name="cart" size={20} color={COLORS.primary} />
                  <View style={styles.listInfo}>
                    <Text style={styles.listName}>{list.name}</Text>
                    <Text style={styles.listSupplier}>{list.supplier}</Text>
                  </View>
                  <View style={styles.listBadge}>
                    <Text style={styles.listItemCount}>
                      {(typeof list.itemCount === 'number'
                        ? list.itemCount
                        : Array.isArray(list.items)
                          ? list.items.length
                          : list.items || 0
                      )} items
                    </Text>
                  </View>
                </View>
                <Pressable 
                  style={styles.viewButton}
                  onPress={() => router.push({
                    pathname: '/shopping-list-detail',
                    params: { id: list.id }
                  })}
                >
                  <Text style={styles.viewButtonText}>View List</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="cart-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No shopping lists</Text>
            <Text style={styles.emptySubtext}>
              Create a shopping list from your recipes
            </Text>
            <Pressable 
              style={styles.emptyButton}
              onPress={() => router.push('/shopping-list-new')}
            >
              <Ionicons name="add-circle" size={20} color={COLORS.foreground} />
              <Text style={styles.emptyButtonText}>Create List</Text>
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
  headerButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  scanButton: {
    backgroundColor: COLORS.primary + '20',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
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
  emptyState: {
    alignItems: 'center',
    paddingVertical: 100,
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
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 12,
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  listsContainer: {
    gap: 12,
  },
  listCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  listInfo: {
    flex: 1,
  },
  listName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  listSupplier: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  listBadge: {
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  listItemCount: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary + '15',
    paddingVertical: 12,
    borderRadius: 8,
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

