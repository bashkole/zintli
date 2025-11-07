import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../constants/colors';

interface OrderApprovalActionsProps {
  orderId: string;
  currentStatus: string;
  onStatusChange: (newStatus: string) => void;
  onActionComplete?: (action: string, result: any) => void;
  onActionError?: (action: string, error: string) => void;
  userRole?: string;
  isLoading?: boolean;
}

type OrderStatus = 'draft' | 'submitted' | 'approved' | 'completed' | 'cancelled';

interface ActionButton {
  action: string;
  label: string;
  icon: string;
  color: string;
  backgroundColor: string;
  requiresReason?: boolean;
  disabled?: boolean;
}

/**
 * OrderApprovalActions Component
 * Provides workflow actions for order approval process
 */
export default function OrderApprovalActions({
  orderId,
  currentStatus,
  onStatusChange,
  onActionComplete,
  onActionError,
  userRole = 'CDP/Cook',
  isLoading = false,
}: OrderApprovalActionsProps) {
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [reasonModalVisible, setReasonModalVisible] = useState(false);
  const [reasonText, setReasonText] = useState('');
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const getAvailableActions = (): ActionButton[] => {
    const actions: ActionButton[] = [];

    switch (currentStatus) {
      case 'draft':
        actions.push({
          action: 'submit',
          label: 'Submit for Approval',
          icon: 'send-outline',
          color: COLORS.white,
          backgroundColor: COLORS.primary,
        });
        break;

      case 'submitted':
        if (userRole === 'F&B Director' || userRole === 'Head Chef') {
          actions.push(
            {
              action: 'approve',
              label: 'Approve Order',
              icon: 'checkmark-circle-outline',
              color: COLORS.white,
              backgroundColor: COLORS.success,
            },
            {
              action: 'cancel',
              label: 'Reject Order',
              icon: 'close-circle-outline',
              color: COLORS.white,
              backgroundColor: COLORS.error,
              requiresReason: true,
            }
          );
        }
        break;

      case 'approved':
        actions.push({
          action: 'complete',
          label: 'Mark as Completed',
          icon: 'checkmark-done-outline',
          color: COLORS.white,
          backgroundColor: COLORS.success,
        });
        break;

      case 'completed':
        // No actions available for completed orders
        break;

      case 'cancelled':
        // No actions available for cancelled orders
        break;
    }

    return actions;
  };

  const handleAction = async (action: string) => {
    const actionConfig = getAvailableActions().find(a => a.action === action);
    if (!actionConfig) return;

    if (actionConfig.requiresReason) {
      setPendingAction(action);
      setReasonModalVisible(true);
      return;
    }

    await executeAction(action);
  };

  const executeAction = async (action: string, reason?: string) => {
    setActionLoading(action);

    try {
      const token = await getAuthToken();
      const endpoint = getActionEndpoint(action);
      
      const response = await fetch(
        `${process.env.EXPO_PUBLIC_API_URL}${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Token ${token}`,
          },
          body: JSON.stringify({
            ...(reason && { reason }),
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `${action} failed`);
      }

      const result = await response.json();
      
      // Update status based on action
      const newStatus = getNewStatus(action);
      onStatusChange(newStatus);
      onActionComplete?.(action, result);
      
      Alert.alert('Success', `${action.charAt(0).toUpperCase() + action.slice(1)} completed successfully`);
    } catch (error) {
      console.error(`${action} error:`, error);
      onActionError?.(action, error.message);
      Alert.alert('Action Failed', error.message || `Failed to ${action} order`);
    } finally {
      setActionLoading(null);
    }
  };

  const getActionEndpoint = (action: string): string => {
    const endpoints = {
      submit: `/api/shopping-list/${orderId}/submit/`,
      approve: `/api/shopping-list/${orderId}/approve/`,
      complete: `/api/shopping-list/${orderId}/complete/`,
      cancel: `/api/shopping-list/${orderId}/cancel/`,
    };
    return endpoints[action] || '';
  };

  const getNewStatus = (action: string): OrderStatus => {
    const statusMap = {
      submit: 'submitted',
      approve: 'approved',
      complete: 'completed',
      cancel: 'cancelled',
    };
    return statusMap[action] || currentStatus;
  };

  const getAuthToken = async (): Promise<string> => {
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const token = await AsyncStorage.default.getItem('token');
      if (!token) throw new Error('No authentication token found');
      return token;
    } catch (error) {
      throw new Error('Authentication required');
    }
  };

  const handleReasonSubmit = () => {
    if (!pendingAction) return;
    
    setReasonModalVisible(false);
    executeAction(pendingAction, reasonText);
    setPendingAction(null);
    setReasonText('');
  };

  const handleReasonCancel = () => {
    setReasonModalVisible(false);
    setPendingAction(null);
    setReasonText('');
  };

  const availableActions = getAvailableActions();

  if (availableActions.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.noActionsContainer}>
          <Ionicons name="checkmark-circle" size={32} color={COLORS.gray} />
          <Text style={styles.noActionsText}>
            No actions available for this order status
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order Actions</Text>
      
      <View style={styles.actionsContainer}>
        {availableActions.map((action) => (
          <TouchableOpacity
            key={action.action}
            style={[
              styles.actionButton,
              { backgroundColor: action.backgroundColor },
              (actionLoading === action.action || isLoading) && styles.actionButtonDisabled,
            ]}
            onPress={() => handleAction(action.action)}
            disabled={actionLoading === action.action || isLoading || action.disabled}
          >
            {actionLoading === action.action ? (
              <ActivityIndicator size="small" color={action.color} />
            ) : (
              <Ionicons name={action.icon as any} size={20} color={action.color} />
            )}
            <Text style={[styles.actionText, { color: action.color }]}>
              {action.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Reason Modal */}
      <Modal
        visible={reasonModalVisible}
        transparent
        animationType="slide"
        onRequestClose={handleReasonCancel}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Provide Reason</Text>
            <Text style={styles.modalSubtitle}>
              Please provide a reason for this action:
            </Text>
            
            <TextInput
              style={styles.reasonInput}
              placeholder="Enter reason..."
              value={reasonText}
              onChangeText={setReasonText}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={handleReasonCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleReasonSubmit}
                disabled={!reasonText.trim()}
              >
                <Text style={styles.submitButtonText}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    marginVertical: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.darkGray,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  actionsContainer: {
    padding: 16,
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  actionText: {
    fontSize: 16,
    fontWeight: '600',
  },
  noActionsContainer: {
    alignItems: 'center',
    padding: 32,
  },
  noActionsText: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.darkGray,
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: COLORS.gray,
    marginBottom: 16,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: COLORS.lightGray,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.darkGray,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.white,
  },
});
