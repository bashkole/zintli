"""
Contract tests for order reports API
Task T007: Contract test order reports API
"""
import json
from decimal import Decimal
from datetime import date, timedelta
from django.test import TestCase
from django.urls import reverse
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework import status
from cookbook.models import ShoppingListRecipe, Space, Recipe, Food, Unit


class OrderReportsContractTests(TestCase):
    """Contract tests for order reports API endpoints"""
    
    def setUp(self):
        """Set up test data"""
        self.client = APIClient()
        
        # Create test user
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )
        
        # Create test space
        self.space = Space.objects.create(
            name='Test Space',
            created_by=self.user
        )
        
        # Create test recipe
        self.recipe = Recipe.objects.create(
            name='Test Recipe',
            created_by=self.user,
            space=self.space
        )
        
        # Create test shopping lists with different statuses
        self.draft_order = ShoppingListRecipe.objects.create(
            name='Draft Order',
            recipe=self.recipe,
            created_by=self.user,
            space=self.space,
            status='draft',
            subtotal=Decimal('100.00'),
            tax_amount=Decimal('20.00'),
            total=Decimal('120.00'),
            supplier_name='Supplier A'
        )
        
        self.submitted_order = ShoppingListRecipe.objects.create(
            name='Submitted Order',
            recipe=self.recipe,
            created_by=self.user,
            space=self.space,
            status='submitted',
            subtotal=Decimal('200.00'),
            tax_amount=Decimal('40.00'),
            total=Decimal('240.00'),
            supplier_name='Supplier B'
        )
        
        self.approved_order = ShoppingListRecipe.objects.create(
            name='Approved Order',
            recipe=self.recipe,
            created_by=self.user,
            space=self.space,
            status='approved',
            subtotal=Decimal('300.00'),
            tax_amount=Decimal('60.00'),
            total=Decimal('360.00'),
            supplier_name='Supplier A'
        )
        
        self.completed_order = ShoppingListRecipe.objects.create(
            name='Completed Order',
            recipe=self.recipe,
            created_by=self.user,
            space=self.space,
            status='completed',
            subtotal=Decimal('400.00'),
            tax_amount=Decimal('80.00'),
            total=Decimal('480.00'),
            supplier_name='Supplier B'
        )
        
        # Authenticate client
        self.client.force_authenticate(user=self.user)
    
    def test_reports_basic_success(self):
        """Test basic order reports API call"""
        url = reverse('order-reports')
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('summary', response.data)
        self.assertIn('by_status', response.data)
        self.assertIn('by_supplier', response.data)
        self.assertIn('top_items', response.data)
    
    def test_reports_with_date_range(self):
        """Test reports with specific date range"""
        url = reverse('order-reports')
        
        params = {
            'period_start': '2024-01-01',
            'period_end': '2024-12-31'
        }
        
        response = self.client.get(url, params)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('period', response.data)
        self.assertEqual(response.data['period']['start'], '2024-01-01')
        self.assertEqual(response.data['period']['end'], '2024-12-31')
    
    def test_reports_with_status_filter(self):
        """Test reports filtered by status"""
        url = reverse('order-reports')
        
        params = {
            'status': 'completed'
        }
        
        response = self.client.get(url, params)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('summary', response.data)
        # Should only include completed orders
        self.assertEqual(response.data['summary']['order_count'], 1)
    
    def test_reports_with_supplier_filter(self):
        """Test reports filtered by supplier"""
        url = reverse('order-reports')
        
        params = {
            'supplier': 'Supplier A'
        }
        
        response = self.client.get(url, params)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('summary', response.data)
        # Should include 2 orders from Supplier A
        self.assertEqual(response.data['summary']['order_count'], 2)
    
    def test_reports_with_group_by(self):
        """Test reports with group_by parameter"""
        url = reverse('order-reports')
        
        params = {
            'group_by': 'month'
        }
        
        response = self.client.get(url, params)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('grouped_data', response.data)
    
    def test_reports_with_export_format(self):
        """Test reports with CSV export format"""
        url = reverse('order-reports')
        
        params = {
            'export': 'csv'
        }
        
        response = self.client.get(url, params)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response['Content-Type'], 'text/csv')
    
    def test_reports_summary_calculations(self):
        """Test that summary calculations are correct"""
        url = reverse('order-reports')
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        summary = response.data['summary']
        self.assertEqual(summary['order_count'], 4)
        self.assertEqual(summary['total_gross'], '1000.00')  # Sum of all subtotals
        self.assertEqual(summary['total_tax'], '200.00')     # Sum of all tax amounts
        self.assertEqual(summary['total_net'], '1200.00')    # Sum of all totals
        self.assertEqual(summary['average_order_value'], '300.00')  # Average of totals
    
    def test_reports_by_status_breakdown(self):
        """Test status breakdown in reports"""
        url = reverse('order-reports')
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        by_status = response.data['by_status']
        self.assertEqual(by_status['draft'], 1)
        self.assertEqual(by_status['submitted'], 1)
        self.assertEqual(by_status['approved'], 1)
        self.assertEqual(by_status['completed'], 1)
        self.assertEqual(by_status['cancelled'], 0)
    
    def test_reports_by_supplier_breakdown(self):
        """Test supplier breakdown in reports"""
        url = reverse('order-reports')
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        by_supplier = response.data['by_supplier']
        self.assertEqual(len(by_supplier), 2)
        
        # Find Supplier A and Supplier B
        supplier_a = next(s for s in by_supplier if s['supplier'] == 'Supplier A')
        supplier_b = next(s for s in by_supplier if s['supplier'] == 'Supplier B')
        
        self.assertEqual(supplier_a['order_count'], 2)
        self.assertEqual(supplier_a['total'], '480.00')  # 120 + 360
        
        self.assertEqual(supplier_b['order_count'], 2)
        self.assertEqual(supplier_b['total'], '720.00')  # 240 + 480
    
    def test_reports_invalid_date_range(self):
        """Test reports with invalid date range"""
        url = reverse('order-reports')
        
        params = {
            'period_start': '2024-01-01',
            'period_end': '2020-12-31'  # End before start
        }
        
        response = self.client.get(url, params)
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
    
    def test_reports_date_range_too_large(self):
        """Test reports with date range exceeding 1 year"""
        url = reverse('order-reports')
        
        params = {
            'period_start': '2020-01-01',
            'period_end': '2025-12-31'  # More than 1 year
        }
        
        response = self.client.get(url, params)
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
    
    def test_reports_invalid_group_by(self):
        """Test reports with invalid group_by parameter"""
        url = reverse('order-reports')
        
        params = {
            'group_by': 'invalid'
        }
        
        response = self.client.get(url, params)
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
    
    def test_reports_invalid_export_format(self):
        """Test reports with invalid export format"""
        url = reverse('order-reports')
        
        params = {
            'export': 'invalid'
        }
        
        response = self.client.get(url, params)
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
    
    def test_reports_unauthorized_access(self):
        """Test accessing reports without authentication"""
        self.client.force_authenticate(user=None)
        
        url = reverse('order-reports')
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
