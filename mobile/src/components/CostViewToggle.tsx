import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../constants/colors';
import { CostViewMode } from '../types';

interface CostViewToggleProps {
  value: CostViewMode;
  onChange: (mode: CostViewMode) => void;
  style?: any;
}

export function CostViewToggle({ value, onChange, style }: CostViewToggleProps) {
  return (
    <View style={[styles.container, style]}>
      <Pressable
        style={[
          styles.option,
          styles.optionLeft,
          value === 'gross' && styles.optionActive,
        ]}
        onPress={() => onChange('gross')}
      >
        <Ionicons 
          name="cash-outline" 
          size={16} 
          color={value === 'gross' ? COLORS.background : COLORS.textSecondary} 
          style={styles.icon}
        />
        <View>
          <Text style={[
            styles.optionText,
            value === 'gross' && styles.optionTextActive,
          ]}>
            Gross
          </Text>
          <Text style={[
            styles.optionSubtext,
            value === 'gross' && styles.optionSubtextActive,
          ]}>
            No Tax
          </Text>
        </View>
      </Pressable>
      
      <Pressable
        style={[
          styles.option,
          styles.optionRight,
          value === 'net' && styles.optionActive,
        ]}
        onPress={() => onChange('net')}
      >
        <Ionicons 
          name="calculator-outline" 
          size={16} 
          color={value === 'net' ? COLORS.background : COLORS.textSecondary} 
          style={styles.icon}
        />
        <View>
          <Text style={[
            styles.optionText,
            value === 'net' && styles.optionTextActive,
          ]}>
            Net
          </Text>
          <Text style={[
            styles.optionSubtext,
            value === 'net' && styles.optionSubtextActive,
          ]}>
            With Tax
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 8,
  },
  optionLeft: {
    marginRight: 2,
  },
  optionRight: {
    marginLeft: 2,
  },
  optionActive: {
    backgroundColor: COLORS.primary,
  },
  icon: {
    marginRight: 4,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  optionTextActive: {
    color: COLORS.background,
  },
  optionSubtext: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  optionSubtextActive: {
    color: COLORS.background,
    opacity: 0.8,
  },
});

