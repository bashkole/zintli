#!/usr/bin/env python3
"""
Simple test script to verify site creation works
"""
import requests
import json

# Test configuration
BASE_URL = "http://localhost:18080"
API_URL = f"{BASE_URL}/ai/v1"

def test_site_creation():
    """Test creating a site"""
    
    # First, we need to authenticate and get a token
    # For this test, we'll assume we have a valid token
    # In a real test, you'd authenticate first
    
    headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE'  # Replace with actual token
    }
    
    # Test data for creating a site
    site_data = {
        'name': 'Test Site',
        'organization': 1,  # Assuming organization with ID 1 exists
        'address': '123 Test Street, Test City, 12345',
        'country': 'US',
        'region': 'CA',
        'is_active': True
    }
    
    print("Testing site creation...")
    print(f"URL: {API_URL}/site/")
    print(f"Data: {json.dumps(site_data, indent=2)}")
    
    try:
        response = requests.post(
            f"{API_URL}/site/",
            headers=headers,
            json=site_data
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 201:
            print("✅ Site creation test PASSED")
            response_data = response.json()
            print(f"Created site with ID: {response_data.get('id')}")
            return True
        else:
            print("❌ Site creation test FAILED")
            return False
            
    except Exception as e:
        print(f"❌ Test failed with exception: {e}")
        return False

def test_sites_list():
    """Test listing sites"""
    
    headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE'  # Replace with actual token
    }
    
    print("\nTesting sites list...")
    print(f"URL: {API_URL}/site/")
    
    try:
        response = requests.get(
            f"{API_URL}/site/",
            headers=headers
        )
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            sites = response.json()
            print(f"✅ Sites list test PASSED - Found {len(sites.get('results', []))} sites")
            return True
        else:
            print(f"❌ Sites list test FAILED - {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Sites list test failed with exception: {e}")
        return False

def test_organizations_list():
    """Test listing organizations"""
    
    headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE'  # Replace with actual token
    }
    
    print("\nTesting organizations list...")
    print(f"URL: {API_URL}/organization/")
    
    try:
        response = requests.get(
            f"{API_URL}/organization/",
            headers=headers
        )
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            orgs = response.json()
            print(f"✅ Organizations list test PASSED - Found {len(orgs.get('results', []))} organizations")
            if orgs.get('results'):
                print(f"First organization: {orgs['results'][0]}")
            return True
        else:
            print(f"❌ Organizations list test FAILED - {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Organizations list test failed with exception: {e}")
        return False

if __name__ == "__main__":
    print("🧪 Running Site Creation Tests")
    print("=" * 50)
    
    # Note: These tests require valid authentication tokens
    # In a real scenario, you'd authenticate first to get a token
    
    print("⚠️  Note: These tests require valid authentication tokens")
    print("   To run these tests:")
    print("   1. Get a valid auth token from the API")
    print("   2. Replace 'YOUR_TOKEN_HERE' in the script")
    print("   3. Ensure test data (organization) exists")
    print()
    
    # Uncomment these lines to run actual tests with valid tokens:
    # test_organizations_list()
    # test_sites_list()
    # test_site_creation()
    
    print("✅ Test script ready - update tokens to run actual tests")