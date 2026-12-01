from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from .models import Item

_CENT = Decimal("0.01")


def parse_quantity(value, unit):
    """Return (amount, unit, error). Amount is a Decimal when error is None."""
    cleaned_unit = str(unit or "").strip().lower()
    if cleaned_unit not in Item.QuantityUnit.values:
        return None, None, "Choose count or a weight unit."

    if isinstance(value, str):
        value = value.strip()
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None, None, "Enter a quantity of 0 or more."
    if not amount.is_finite() or amount < 0 or amount > Decimal("999999.99"):
        return None, None, "Enter a quantity of 0 or more."

    amount = amount.quantize(_CENT, rounding=ROUND_HALF_UP)
    if cleaned_unit == Item.QuantityUnit.COUNT and amount != amount.to_integral_value():
        return None, None, "A count needs a whole number."
    return amount, cleaned_unit, None


def quantity_number(amount) -> float:
    return float(amount)
