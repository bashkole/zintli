from fastapi import APIRouter, Query

from app.core.deps import CurrentUser
from app.data.vat_rates import get_rates_for_country

router = APIRouter(prefix="/tax-rates", tags=["tax-rates"])


@router.get("")
def list_tax_rates(
    current_user: CurrentUser,
    country: str = Query(..., description="ISO 3166-1 alpha-2 country code (e.g. NL)"),
    region: str | None = Query(None, description="Region/state code (optional)"),
):
    """Return VAT/tax rates for a country. Uses static table when no DB tax config exists."""
    rates = get_rates_for_country(country, region)
    return rates
