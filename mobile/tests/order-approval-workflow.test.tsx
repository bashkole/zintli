/**
 * Integration tests for order approval workflow in mobile app
 * Task T009: Integration test order approval workflow in mobile app tests
 */

import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import OrdersScreen from '../app/(tabs)/orders';
import { BackendAPIService } from '../src/services/backend-api';

// Mock dependencies
jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
}));

jest.mock('../src/services/backend-api', () => ({
  BackendAPIService: jest.fn(),
}));

jest.mock('react-native', () => ({
  ...jest.requireActual('react-native'),
  Alert: {
    alert: jest.fn(),
  },
}));

describe('Order Approval Workflow Integration Tests', () => {
  let mockRouter: any;
  let mockBackendService: any;

  beforeEach(() => {
    mockRouter = {
      push: jest.fn(),
      back: jest.fn(),
    };
    (useRouter as jest.Mock).mockReturnValue(mockRouter);

    mockBackendService = {
      getShoppingListRecipes: jest.fn(),
      submitOrder: jest.fn(),
      approveOrder: jest.fn(),
      completeOrder: jest.fn(),
      cancelOrder: jest.fn(),
      getUserPermissions: jest.fn(),
    };
    (BackendAPIService as jest.Mock).mockImplementation(() => mockBackendService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should show approval actions only for managers', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'submitted',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getUserPermissions.mockResolvedValue({
      can_approve_orders: true,
      role: 'manager',
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeTruthy();
      expect(getByTestId('cancel-order-1')).toBeTruthy();
    });
  });

  it('should hide approval actions for regular users', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'submitted',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getUserPermissions.mockResolvedValue({
      can_approve_orders: false,
      role: 'user',
    });

    const { queryByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(queryByTestId('approve-order-1')).toBeNull();
      expect(queryByTestId('cancel-order-1')).toBeNull();
    });
  });

  it('should approve order and show approver information', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'submitted',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
    };

    const approvedOrder = {
      ...mockOrder,
      status: 'approved',
      approved_at: '2024-01-15T11:00:00Z',
      approved_by: { id: 1, username: 'manager', first_name: 'John', last_name: 'Doe' },
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getUserPermissions.mockResolvedValue({
      can_approve_orders: true,
      role: 'manager',
    });
    mockBackendService.approveOrder.mockResolvedValue(approvedOrder);

    const { getByTestId, getByText } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeTruthy();
    });

    // Press approve button
    const approveButton = getByTestId('approve-order-1');
    fireEvent.press(approveButton);

    await waitFor(() => {
      expect(mockBackendService.approveOrder).toHaveBeenCalledWith(1);
      expect(getByText('Approved by John Doe')).toBeTruthy();
      expect(getByText('Jan 15, 2024 at 11:00 AM')).toBeTruthy();
    });
  });

  it('should handle approval permission denied', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'submitted',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getUserPermissions.mockResolvedValue({
      can_approve_orders: false,
      role: 'user',
    });
    mockBackendService.approveOrder.mockRejectedValue(new Error('Permission denied'));

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeNull();
    });
  });

  it('should handle approval failure gracefully', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'submitted',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getUserPermissions.mockResolvedValue({
      can_approve_orders: true,
      role: 'manager',
    });
    mockBackendService.approveOrder.mockRejectedValue(new Error('Order already approved'));

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeTruthy();
    });

    // Press approve button
    const approveButton = getByTestId('approve-order-1');
    fireEvent.press(approveButton);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'Order already approved',
        [{ text: 'OK' }]
      );
    });
  });

  it('should show approval confirmation dialog', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'submitted',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getUserPermissions.mockResolvedValue({
      can_approve_orders: true,
      role: 'manager',
    });

    // Mock Alert.alert to simulate user confirmation
    Alert.alert.mockImplementation((title, message, buttons) => {
      const confirmButton = buttons.find(b => b.text === 'Approve');
      if (confirmButton && confirmButton.onPress) {
        confirmButton.onPress();
      }
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeTruthy();
    });

    // Press approve button
    const approveButton = getByTestId('approve-order-1');
    fireEvent.press(approveButton);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Approve Order',
        'Are you sure you want to approve this order?',
        expect.arrayContaining([
          expect.objectContaining({ text: 'Approve' }),
          expect.objectContaining({ text: 'Cancel' }),
        ])
      );
    });
  });

  it('should cancel approval when user declines', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'submitted',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getUserPermissions.mockResolvedValue({
      can_approve_orders: true,
      role: 'manager',
    });

    // Mock Alert.alert to simulate user cancellation
    Alert.alert.mockImplementation((title, message, buttons) => {
      const cancelButton = buttons.find(b => b.text === 'Cancel');
      if (cancelButton && cancelButton.onPress) {
        cancelButton.onPress();
      }
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeTruthy();
    });

    // Press approve button
    const approveButton = getByTestId('approve-order-1');
    fireEvent.press(approveButton);

    await waitFor(() => {
      expect(mockBackendService.approveOrder).not.toHaveBeenCalled();
    });
  });

  it('should show approval timestamp in correct format', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:30:00Z',
      approved_by: { id: 1, username: 'manager', first_name: 'John', last_name: 'Doe' },
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);

    const { getByText } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByText('Jan 15, 2024 at 11:30 AM')).toBeTruthy();
      expect(getByText('Approved by John Doe')).toBeTruthy();
    });
  });

  it('should handle approval for orders with different currencies', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'submitted',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      currency: 'USD',
      submitted_at: '2024-01-15T10:00:00Z',
    };

    const approvedOrder = {
      ...mockOrder,
      status: 'approved',
      approved_at: '2024-01-15T11:00:00Z',
      approved_by: { id: 1, username: 'manager' },
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getUserPermissions.mockResolvedValue({
      can_approve_orders: true,
      role: 'manager',
    });
    mockBackendService.approveOrder.mockResolvedValue(approvedOrder);

    const { getByTestId, getByText } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeTruthy();
    });

    // Press approve button
    const approveButton = getByTestId('approve-order-1');
    fireEvent.press(approveButton);

    await waitFor(() => {
      expect(getByText('$120.00')).toBeTruthy();
      expect(mockBackendService.approveOrder).toHaveBeenCalledWith(1);
    });
  });

  it('should refresh order list after approval', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'submitted',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
    };

    const approvedOrder = {
      ...mockOrder,
      status: 'approved',
      approved_at: '2024-01-15T11:00:00Z',
      approved_by: { id: 1, username: 'manager' },
    };

    mockBackendService.getShoppingListRecipes
      .mockResolvedValueOnce([mockOrder])
      .mockResolvedValueOnce([approvedOrder]);
    mockBackendService.getUserPermissions.mockResolvedValue({
      can_approve_orders: true,
      role: 'manager',
    });
    mockBackendService.approveOrder.mockResolvedValue(approvedOrder);

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeTruthy();
    });

    // Press approve button
    const approveButton = getByTestId('approve-order-1');
    fireEvent.press(approveButton);

    await waitFor(() => {
      expect(mockBackendService.getShoppingListRecipes).toHaveBeenCalledTimes(2);
    });
  });
});
