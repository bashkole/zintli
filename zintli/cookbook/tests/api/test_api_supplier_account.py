import json

import pytest
from django.contrib import auth
from django.urls import reverse
from django_scopes import scopes_disabled

from cookbook.models import SupplierAccount, Supermarket, Organization, Site

LIST_URL = 'api:supplieraccount-list'
DETAIL_URL = 'api:supplieraccount-detail'


@pytest.fixture()
def supermarket_1(space_1):
    return Supermarket.objects.create(name='Test Supermarket', space=space_1)


@pytest.fixture()
def organization_1(space_1, u1_s1):
    return Organization.objects.create(name='Test Organization', created_by=auth.get_user(u1_s1))


@pytest.fixture()
def site_1(organization_1, space_1, u1_s1):
    return Site.objects.create(
        name='Test Site',
        organization=organization_1,
        space=space_1,
        created_by=auth.get_user(u1_s1),
        country='Germany',
        address='Test Address'
    )


@pytest.fixture()
def obj_1(supermarket_1, organization_1, site_1, space_1, u1_s1):
    return SupplierAccount.objects.create(
        supermarket=supermarket_1,
        account_number='TEST-001',
        account_barcode='2000000000001',
        organization=organization_1,
        site=site_1,
        space=space_1,
        created_by=auth.get_user(u1_s1)
    )


@pytest.mark.parametrize("arg", [
    ['a_u', 403],
    ['g1_s1', 403],
    ['u1_s1', 200],
    ['a1_s1', 200],
])
def test_list_permission(arg, request):
    c = request.getfixturevalue(arg[0])
    assert c.get(reverse(LIST_URL)).status_code == arg[1]


def test_list_space(obj_1, u1_s1, u1_s2, space_2):
    assert len(json.loads(u1_s1.get(reverse(LIST_URL)).content)['results']) == 1
    assert len(json.loads(u1_s2.get(reverse(LIST_URL)).content)['results']) == 0


@pytest.mark.parametrize("arg", [
    ['a_u', 403],
    ['g1_s1', 403],
    ['u1_s1', 200],
    ['a1_s1', 200],
])
def test_update_permission(arg, request, obj_1):
    c = request.getfixturevalue(arg[0])
    r = c.patch(reverse(DETAIL_URL, args={obj_1.id}), {'account_number': 'TEST-002'}, content_type='application/json')
    assert r.status_code == arg[1]


@pytest.mark.parametrize("arg", [
    ['a_u', 403],
    ['g1_s1', 403],
    ['u1_s1', 204],
    ['a1_s1', 204],
])
def test_delete_permission(arg, request, obj_1):
    c = request.getfixturevalue(arg[0])
    r = c.delete(reverse(DETAIL_URL, args={obj_1.id}))
    assert r.status_code == arg[1]


def test_create_supplier_account(supermarket_1, organization_1, site_1, u1_s1, space_1):
    r = u1_s1.post(reverse(LIST_URL), data={
        'supermarket': supermarket_1.id,
        'account_number': 'NEW-001',
        'account_barcode': '2000000000002',
        'site': site_1.id,
        'credit_limit': '1000.00',
        'payment_terms': 'Net 30',
        'is_active': True
    }, content_type='application/json')
    
    assert r.status_code == 201
    response_data = json.loads(r.content)
    assert response_data['account_number'] == 'NEW-001'
    assert response_data['account_barcode'] == '2000000000002'
    assert response_data['site'] == site_1.id
    assert response_data['organization'] == organization_1.id


def test_create_supplier_account_without_site(supermarket_1, organization_1, u1_s1, space_1):
    """Test creating supplier account without site (should still work)"""
    r = u1_s1.post(reverse(LIST_URL), data={
        'supermarket': supermarket_1.id,
        'account_number': 'NO-SITE-001',
        'account_barcode': '2000000000003',
        'credit_limit': '500.00',
        'payment_terms': 'Net 15',
        'is_active': True
    }, content_type='application/json')
    
    assert r.status_code == 201
    response_data = json.loads(r.content)
    assert response_data['account_number'] == 'NO-SITE-001'
    assert response_data['site'] is None
    assert response_data['organization'] == organization_1.id


def test_create_supplier_account_duplicate_fails(supermarket_1, organization_1, site_1, u1_s1, space_1):
    """Test that creating duplicate account numbers fails"""
    # Create first account
    u1_s1.post(reverse(LIST_URL), data={
        'supermarket': supermarket_1.id,
        'account_number': 'DUP-001',
        'account_barcode': '2000000000004',
        'site': site_1.id,
        'is_active': True
    }, content_type='application/json')
    
    # Try to create duplicate
    r = u1_s1.post(reverse(LIST_URL), data={
        'supermarket': supermarket_1.id,
        'account_number': 'DUP-001',  # Same account number
        'account_barcode': '2000000000005',  # Different barcode
        'site': site_1.id,
        'is_active': True
    }, content_type='application/json')
    
    assert r.status_code == 400  # Should fail due to unique constraint


def test_filter_by_supermarket(supermarket_1, organization_1, site_1, u1_s1, space_1):
    """Test filtering supplier accounts by supermarket"""
    # Create account for supermarket_1
    u1_s1.post(reverse(LIST_URL), data={
        'supermarket': supermarket_1.id,
        'account_number': 'FILTER-001',
        'account_barcode': '2000000000006',
        'site': site_1.id,
        'is_active': True
    }, content_type='application/json')
    
    # Filter by supermarket
    r = u1_s1.get(f"{reverse(LIST_URL)}?supermarket={supermarket_1.id}")
    assert r.status_code == 200
    response_data = json.loads(r.content)
    assert len(response_data['results']) == 1
    assert response_data['results'][0]['account_number'] == 'FILTER-001'
