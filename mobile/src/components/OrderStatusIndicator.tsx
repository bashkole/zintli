import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../constants/colors';

interface OrderStatusIndicatorProps {
  status: string;
  onStatusPress?: () => void;
  showTimestamp?: boolean;
  timestamp?: string;
  showProgress?: boolean;
  progress?: number;
  size?: 'small' | 'medium' | 'large';
}

type OrderStatus = 'draft' | 'submitted' | 'approved' | 'completed' | 'cancelled' | 'overdue';

interface StatusConfig {
  label: string;
  icon: string;
  color: string;
  backgroundColor: string;
  borderColor: string;
  progress: number;
}

/**
 * OrderStatusIndicator Component
 * Visual indicator for order status with progress tracking
 */
export default function OrderStatusIndicator({
  status,
  onStatusPress,
  showTimestamp = true,
  timestamp,
  showProgress = true,
  progress,
  size = 'medium',
}: OrderStatusIndicatorProps) {
  const getStatusConfig = (status: string): StatusConfig => {
    const configs: Record<OrderStatus, StatusConfig> = {
      draft: {
        label: 'Draft',
        icon: 'create-outline',
        color: COLORS.gray,
        backgroundColor: COLORS.lightGray,
        borderColor: COLORS.gray,
        progress: 20,
      },
      submitted: {
        label: 'Submitted',
        icon: 'send-outline',
        color: COLORS.warning,
        backgroundColor: COLORS.warningLight,
        borderColor: COLORS.warning,
        progress: 40,
      },
      approved: {
        label: 'Approved',
        icon: 'checkmark-circle-outline',
        color: COLORS.success,
        backgroundColor: COLORS.successLight,
        borderColor: COLORS.success,
        progress: 70,
      },
      completed: {
        label: 'Completed',
        icon: 'checkmark-done-circle',
        color: COLORS.success,
        backgroundColor: COLORS.successLight,
        borderColor: COLORS.success,
        progress: 100,
      },
      cancelled: {
        label: 'Cancelled',
        icon: 'close-circle-outline',
        color: COLORS.error,
        backgroundColor: COLORS.errorLight,
        borderColor: COLORS.error,
        progress: 0,
      },
      overdue: {
        label: 'Overdue',
        icon: 'alert-circle-outline',
        color: COLORS.error,
        backgroundColor: COLORS.errorLight,
        borderColor: COLORS.error,
        progress: 0,
      },
    };

    return configs[status as OrderStatus] || configs.draft;
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays}d ago`;
    }
  };

  const getSizeStyles = () => {
    const sizeConfigs = {
      small: {
        container: { padding: 8, borderRadius: 6 },
        icon: 16,
        text: 12,
        progress: 2,
      },
      medium: {
        container: { padding: 12, borderRadius: 8 },
        icon: 20,
        text: 14,
        progress: 3,
      },
      large: {
        container: { padding: 16, borderRadius: 10 },
        icon: 24,
        text: 16,
        progress: 4,
      },
    };
    return sizeConfigs[size];
  };

  const statusConfig = getStatusConfig(status);
  const sizeStyles = getSizeStyles();
  const currentProgress = progress !== undefined ? progress : statusConfig.progress;

  const renderProgressBar = () => {
    if (!showProgress) return null;

    return (
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${currentProgress}%`,
                backgroundColor: statusConfig.color,
              },
            ]}
          />
        </View>
        <Text style={styles.progressText}>{currentProgress}%</Text>
      </View>
    );
  };

  const renderTimestamp = () => {
    if (!showTimestamp || !timestamp) return null;

    return (
      <Text style={styles.timestamp}>
        {formatTimestamp(timestamp)}
      </Text>
    );
  };

  const renderStatusIcon = () => {
    return (
      <View style={styles.iconContainer}>
        <Ionicons
          name={statusConfig.icon as any}
          size={sizeStyles.icon}
          color={statusConfig.color}
        />
      </View>
    );
  };

  const renderStatusText = () => {
    return (
      <View style={styles.textContainer}>
        <Text style={[styles.statusLabel, { fontSize: sizeStyles.text }]}>
          {statusConfig.label}
        </Text>
        {renderTimestamp()}
      </View>
    );
  };

  const renderWorkflowSteps = () => {
    if (size === 'small') return null;

    const steps = [
      { key: 'draft', label: 'Draft', icon: 'create-outline' },
      { key: 'submitted', label: 'Submitted', icon: 'send-outline' },
      { key: 'approved', label: 'Approved', icon: 'checkmark-circle-outline' },
      { key: 'completed', label: 'Completed', icon: 'checkmark-done-circle' },
    ];

    const currentStepIndex = steps.findIndex(step => step.key === status);
    const isCompleted = status === 'completed' || status === 'cancelled';

    return (
      <View style={styles.workflowContainer}>
        {steps.map((step, index) => {
          const isActive = step.key === status;
          const isCompleted = index <= currentStepIndex;
          const isCancelled = status === 'cancelled' && step.key !== 'draft';

          return (
            <View key={step.key} style={styles.workflowStep}>
              <View
                style={[
                  styles.workflowIcon,
                  isActive && styles.workflowIconActive,
                  isCompleted && !isCancelled && styles.workflowIconCompleted,
                  isCancelled && styles.workflowIconCancelled,
                ]}
              >
                <Ionicons
                  name={step.icon as any}
                  size={16}
                  color={
                    isCancelled
                      ? COLORS.error
                      : isCompleted
                      ? COLORS.success
                      : COLORS.gray
                  }
                />
              </View>
              <Text
                style={[
                  styles.workflowLabel,
                  isActive && styles.workflowLabelActive,
                  isCompleted && !isCancelled && styles.workflowLabelCompleted,
                  isCancelled && styles.workflowLabelCancelled,
                ]}
              >
                {step.label}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  const containerStyle = [
    styles.container,
    {
      backgroundColor: statusConfig.backgroundColor,
      borderColor: statusConfig.borderColor,
      ...sizeStyles.container,
    },
  ];

  return (
    <TouchableOpacity
      style={containerStyle}
      onPress={onStatusPress}
      disabled={!onStatusPress}
    >
      <View style={styles.statusHeader}>
        {renderStatusIcon()}
        {renderStatusText()}
      </View>

      {renderProgressBar()}
      {renderWorkflowSteps()}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    marginVertical: 4,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
  },
  statusLabel: {
    fontWeight: '600',
    color: COLORS.darkGray,
  },
  timestamp: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 2,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: COLORS.lightGray,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.gray,
  },
  workflowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  workflowStep: {
    alignItems: 'center',
    flex: 1,
  },
  workflowIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  workflowIconActive: {
    backgroundColor: COLORS.primary,
  },
  workflowIconCompleted: {
    backgroundColor: COLORS.success,
  },
  workflowIconCancelled: {
    backgroundColor: COLORS.error,
  },
  workflowLabel: {
    fontSize: 10,
    color: COLORS.gray,
    textAlign: 'center',
  },
  workflowLabelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  workflowLabelCompleted: {
    color: COLORS.success,
    fontWeight: '500',
  },
  workflowLabelCancelled: {
    color: COLORS.error,
    fontWeight: '500',
  },
});
