#!/usr/bin/env python3
"""
Simple test script to verify supplier account creation works
"""
import requests
import json

# Test configuration
BASE_URL = "http://localhost:18080"
API_URL = f"{BASE_URL}/ai/v1"

def test_supplier_account_creation():
    """Test creating a supplier account"""
    
    # First, we need to authenticate and get a token
    # For this test, we'll assume we have a valid token
    # In a real test, you'd authenticate first
    
    headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE'  # Replace with actual token
    }
    
    # Test data for creating a supplier account
    account_data = {
        'supermarket': 1,  # Assuming supermarket with ID 1 exists
        'account_number': 'TEST-ACCOUNT-001',
        'account_barcode': '2000000000001',
        'site': 1,  # Assuming site with ID 1 exists
        'credit_limit': '1000.00',
        'payment_terms': 'Net 30',
        'is_active': True
    }
    
    print("Testing supplier account creation...")
    print(f"URL: {API_URL}/supplier-account/")
    print(f"Data: {json.dumps(account_data, indent=2)}")
    
    try:
        response = requests.post(
            f"{API_URL}/supplier-account/",
            headers=headers,
            json=account_data
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 201:
            print("✅ Supplier account creation test PASSED")
            return True
        else:
            print("❌ Supplier account creation test FAILED")
            return False
            
    except Exception as e:
        print(f"❌ Test failed with exception: {e}")
        return False

def test_sites_api():
    """Test loading sites from API"""
    
    headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE'  # Replace with actual token
    }
    
    print("\nTesting sites API...")
    print(f"URL: {API_URL}/site/")
    
    try:
        response = requests.get(
            f"{API_URL}/site/",
            headers=headers
        )
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            sites = response.json()
            print(f"✅ Sites API test PASSED - Found {len(sites.get('results', []))} sites")
            return True
        else:
            print(f"❌ Sites API test FAILED - {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Sites API test failed with exception: {e}")
        return False

if __name__ == "__main__":
    print("🧪 Running Supplier Account Tests")
    print("=" * 50)
    
    # Note: These tests require valid authentication tokens
    # In a real scenario, you'd authenticate first to get a token
    
    print("⚠️  Note: These tests require valid authentication tokens")
    print("   To run these tests:")
    print("   1. Get a valid auth token from the API")
    print("   2. Replace 'YOUR_TOKEN_HERE' in the script")
    print("   3. Ensure test data (supermarket, site) exists")
    print()
    
    # test_sites_api()
    # test_supplier_account_creation()
    
    print("✅ Test script ready - update tokens to run actual tests")
