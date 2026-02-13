"""
Static VAT/tax rates per country (ISO 3166-1 alpha-2).
Used when no database tax tables exist. Covers common EU and US rates.
"""

# Country code -> (tax_region_name, default_vat_rate, list of rates)
VAT_BY_COUNTRY: dict[str, tuple[str, str, list[dict]]] = {
    "NL": (
        "Netherlands",
        "standard",
        [
            {"rateType": "standard", "rateName": "Standard VAT", "ratePercentage": 21.0},
            {"rateType": "reduced", "rateName": "Reduced VAT", "ratePercentage": 9.0},
            {"rateType": "zero", "rateName": "Zero VAT", "ratePercentage": 0.0},
            {"rateType": "none", "rateName": "No VAT", "ratePercentage": 0.0},
        ],
    ),
    "DE": (
        "Germany",
        "standard",
        [
            {"rateType": "standard", "rateName": "Standard VAT", "ratePercentage": 19.0},
            {"rateType": "reduced", "rateName": "Reduced VAT", "ratePercentage": 7.0},
            {"rateType": "zero", "rateName": "Zero VAT", "ratePercentage": 0.0},
            {"rateType": "none", "rateName": "No VAT", "ratePercentage": 0.0},
        ],
    ),
    "FR": (
        "France",
        "standard",
        [
            {"rateType": "standard", "rateName": "Standard VAT", "ratePercentage": 20.0},
            {"rateType": "reduced", "rateName": "Reduced VAT", "ratePercentage": 10.0},
            {"rateType": "super_reduced", "rateName": "Super Reduced VAT", "ratePercentage": 5.5},
            {"rateType": "zero", "rateName": "Zero VAT", "ratePercentage": 0.0},
            {"rateType": "none", "rateName": "No VAT", "ratePercentage": 0.0},
        ],
    ),
    "ES": (
        "Spain",
        "standard",
        [
            {"rateType": "standard", "rateName": "Standard VAT", "ratePercentage": 21.0},
            {"rateType": "reduced", "rateName": "Reduced VAT", "ratePercentage": 10.0},
            {"rateType": "super_reduced", "rateName": "Super Reduced VAT", "ratePercentage": 4.0},
            {"rateType": "zero", "rateName": "Zero VAT", "ratePercentage": 0.0},
            {"rateType": "none", "rateName": "No VAT", "ratePercentage": 0.0},
        ],
    ),
    "IT": (
        "Italy",
        "standard",
        [
            {"rateType": "standard", "rateName": "Standard VAT", "ratePercentage": 22.0},
            {"rateType": "reduced", "rateName": "Reduced VAT", "ratePercentage": 10.0},
            {"rateType": "super_reduced", "rateName": "Super Reduced VAT", "ratePercentage": 5.0},
            {"rateType": "zero", "rateName": "Zero VAT", "ratePercentage": 0.0},
            {"rateType": "none", "rateName": "No VAT", "ratePercentage": 0.0},
        ],
    ),
    "BE": (
        "Belgium",
        "standard",
        [
            {"rateType": "standard", "rateName": "Standard VAT", "ratePercentage": 21.0},
            {"rateType": "reduced", "rateName": "Reduced VAT", "ratePercentage": 6.0},
            {"rateType": "super_reduced", "rateName": "Super Reduced VAT", "ratePercentage": 0.0},
            {"rateType": "zero", "rateName": "Zero VAT", "ratePercentage": 0.0},
            {"rateType": "none", "rateName": "No VAT", "ratePercentage": 0.0},
        ],
    ),
    "AT": (
        "Austria",
        "standard",
        [
            {"rateType": "standard", "rateName": "Standard VAT", "ratePercentage": 20.0},
            {"rateType": "reduced", "rateName": "Reduced VAT", "ratePercentage": 10.0},
            {"rateType": "super_reduced", "rateName": "Super Reduced VAT", "ratePercentage": 0.0},
            {"rateType": "zero", "rateName": "Zero VAT", "ratePercentage": 0.0},
            {"rateType": "none", "rateName": "No VAT", "ratePercentage": 0.0},
        ],
    ),
    "GB": (
        "United Kingdom",
        "standard",
        [
            {"rateType": "standard", "rateName": "Standard VAT", "ratePercentage": 20.0},
            {"rateType": "reduced", "rateName": "Reduced VAT", "ratePercentage": 5.0},
            {"rateType": "zero", "rateName": "Zero VAT", "ratePercentage": 0.0},
            {"rateType": "none", "rateName": "No VAT", "ratePercentage": 0.0},
        ],
    ),
    "US": (
        "United States",
        "standard",
        [
            {"rateType": "standard", "rateName": "Sales Tax (varies)", "ratePercentage": 0.0},
            {"rateType": "none", "rateName": "No Tax", "ratePercentage": 0.0},
        ],
    ),
}


def get_tax_region_and_vat(country_code: str | None) -> tuple[str | None, str | None]:
    """Return (tax_region_name, default_vat_rate) for a country, or (None, None)."""
    if not country_code:
        return None, None
    key = (country_code or "").upper().strip()[:2]
    entry = VAT_BY_COUNTRY.get(key)
    if not entry:
        return None, None
    return entry[0], entry[1]


def get_rates_for_country(country_code: str | None, region_code: str | None = None) -> list[dict]:
    """Return list of tax rates for a country. region_code ignored for static data."""
    if not country_code:
        return []
    key = (country_code or "").upper().strip()[:2]
    entry = VAT_BY_COUNTRY.get(key)
    if not entry:
        return []
    rates = entry[2]
    # Add taxRegion for mobile compat
    return [
        {
            **r,
            "taxRegion": {"countryCode": key, "stateCode": region_code or ""},
        }
        for r in rates
    ]
