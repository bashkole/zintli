/**
 * Integration tests for order submission workflow in mobile app
 * Task T008: Integration test order submission workflow in mobile app tests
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

describe('Order Submission Workflow Integration Tests', () => {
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
    };
    (BackendAPIService as jest.Mock).mockImplementation(() => mockBackendService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should display orders with correct status indicators', async () => {
    const mockOrders = [
      {
        id: 1,
        name: 'Test Order 1',
        status: 'draft',
        subtotal: '100.00',
        tax_amount: '20.00',
        total: '120.00',
        submitted_at: null,
        approved_at: null,
        completed_at: null,
      },
      {
        id: 2,
        name: 'Test Order 2',
        status: 'submitted',
        subtotal: '200.00',
        tax_amount: '40.00',
        total: '240.00',
        submitted_at: '2024-01-15T10:00:00Z',
        approved_at: null,
        completed_at: null,
      },
    ];

    mockBackendService.getShoppingListRecipes.mockResolvedValue(mockOrders);

    const { getByText } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByText('Test Order 1')).toBeTruthy();
      expect(getByText('Test Order 2')).toBeTruthy();
      expect(getByText('Draft')).toBeTruthy();
      expect(getByText('Submitted')).toBeTruthy();
    });
  });

  it('should submit order successfully', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'draft',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.submitOrder.mockResolvedValue({
      ...mockOrder,
      status: 'submitted',
      submitted_at: '2024-01-15T10:00:00Z',
    });

    const { getByText, getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByText('Test Order')).toBeTruthy();
    });

    // Find and press submit button
    const submitButton = getByTestId('submit-order-1');
    fireEvent.press(submitButton);

    await waitFor(() => {
      expect(mockBackendService.submitOrder).toHaveBeenCalledWith(1);
      expect(getByText('Submitted')).toBeTruthy();
    });
  });

  it('should handle submit order failure gracefully', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'draft',
      subtotal: '0.00',
      tax_amount: '0.00',
      total: '0.00',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.submitOrder.mockRejectedValue(new Error('Order has no items'));

    const { getByText, getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByText('Test Order')).toBeTruthy();
    });

    // Find and press submit button
    const submitButton = getByTestId('submit-order-1');
    fireEvent.press(submitButton);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'Order has no items',
        [{ text: 'OK' }]
      );
    });
  });

  it('should display financial summary correctly', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'draft',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);

    const { getByText } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByText('€100.00')).toBeTruthy(); // Subtotal
      expect(getByText('€20.00')).toBeTruthy();  // Tax amount
      expect(getByText('€120.00')).toBeTruthy(); // Total
    });
  });

  it('should show approval actions for submitted orders', async () => {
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

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeTruthy();
      expect(getByTestId('cancel-order-1')).toBeTruthy();
    });
  });

  it('should approve order successfully', async () => {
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
    mockBackendService.approveOrder.mockResolvedValue({
      ...mockOrder,
      status: 'approved',
      approved_at: '2024-01-15T11:00:00Z',
      approved_by: { id: 1, username: 'manager' },
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('approve-order-1')).toBeTruthy();
    });

    // Find and press approve button
    const approveButton = getByTestId('approve-order-1');
    fireEvent.press(approveButton);

    await waitFor(() => {
      expect(mockBackendService.approveOrder).toHaveBeenCalledWith(1);
    });
  });

  it('should complete order successfully', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.completeOrder.mockResolvedValue({
      ...mockOrder,
      status: 'completed',
      completed_at: '2024-01-15T12:00:00Z',
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });

    // Find and press complete button
    const completeButton = getByTestId('complete-order-1');
    fireEvent.press(completeButton);

    await waitFor(() => {
      expect(mockBackendService.completeOrder).toHaveBeenCalledWith(1);
    });
  });

  it('should cancel order with reason', async () => {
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
    mockBackendService.cancelOrder.mockResolvedValue({
      ...mockOrder,
      status: 'cancelled',
      cancelled_at: '2024-01-15T11:30:00Z',
      rejected_reason: 'Budget exceeded',
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('cancel-order-1')).toBeTruthy();
    });

    // Find and press cancel button
    const cancelButton = getByTestId('cancel-order-1');
    fireEvent.press(cancelButton);

    // Mock user input for cancel reason
    Alert.alert.mockImplementation((title, message, buttons) => {
      const cancelButton = buttons.find(b => b.text === 'Cancel Order');
      if (cancelButton && cancelButton.onPress) {
        cancelButton.onPress();
      }
    });

    await waitFor(() => {
      expect(mockBackendService.cancelOrder).toHaveBeenCalledWith(1, 'Budget exceeded');
    });
  });

  it('should handle network errors gracefully', async () => {
    mockBackendService.getShoppingListRecipes.mockRejectedValue(new Error('Network error'));

    const { getByText } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByText('Error loading orders')).toBeTruthy();
    });
  });

  it('should refresh orders on pull to refresh', async () => {
    const mockOrders = [
      {
        id: 1,
        name: 'Test Order',
        status: 'draft',
        subtotal: '100.00',
        tax_amount: '20.00',
        total: '120.00',
      },
    ];

    mockBackendService.getShoppingListRecipes
      .mockResolvedValueOnce([mockOrders[0]])
      .mockResolvedValueOnce([mockOrders[0], { ...mockOrders[0], id: 2, name: 'New Order' }]);

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(mockBackendService.getShoppingListRecipes).toHaveBeenCalledTimes(1);
    });

    // Simulate pull to refresh
    const refreshControl = getByTestId('orders-refresh-control');
    fireEvent(refreshControl, 'refresh');

    await waitFor(() => {
      expect(mockBackendService.getShoppingListRecipes).toHaveBeenCalledTimes(2);
    });
  });
});
