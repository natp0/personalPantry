import json
import logging

from django.conf import settings

from .imaging import normalize_box

logger = logging.getLogger(__name__)

MAX_DETECTIONS = 24

RESPONSE_SCHEMA = {
    "type": "object",
    "properties": {
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "category_slug": {"type": "string"},
                    "description": {"type": "string"},
                    "quantity_guess": {"type": "number"},
                    "quantity_unit": {
                        "type": "string",
                        "enum": ["count", "oz", "lb", "g", "kg"],
                    },
                    "box_2d": {
                        "type": "array",
                        "items": {"type": "integer"},
                        "minItems": 4,
                        "maxItems": 4,
                    },
                },
                "required": [
                    "name",
                    "category_slug",
                    "description",
                    "quantity_guess",
                    "quantity_unit",
                    "box_2d",
                ],
            },
        }
    },
    "required": ["items"],
}


class GeminiNotConfigured(Exception):
    pass


class GeminiIdentificationError(Exception):
    pass


# gemini-3.8-flash often returns 503 while it is busy. This one answered quickly.
FALLBACK_MODELS = ("gemini-3-flash-preview",)


def _models_to_try() -> list[str]:
    models = []
    for name in (settings.GEMINI_MODEL, *FALLBACK_MODELS):
        cleaned = (name or "").strip()
        if cleaned and cleaned not in models:
            models.append(cleaned)
    return models


def _try_another_model(exc: Exception) -> bool:
    status = getattr(exc, "status_code", None) or getattr(exc, "code", None)
    if status in {404, 408, 429, 500, 503, 504}:
        return True
    message = str(exc).upper()
    return any(
        token in message
        for token in ("UNAVAILABLE", "DEADLINE_EXCEEDED", "NOT_FOUND", "RESOURCE_EXHAUSTED")
    )


def parse_detections(payload, valid_slugs: set[str]) -> list[dict]:
    if isinstance(payload, str):
        payload = json.loads(payload)
    if isinstance(payload, list):
        items = payload
    elif isinstance(payload, dict):
        items = payload.get("items", [])
    else:
        raise GeminiIdentificationError(
            "Photo identification returned an unreadable result. Try the photo again."
        )
    if not isinstance(items, list):
        raise GeminiIdentificationError(
            "Photo identification returned an unreadable result. Try the photo again."
        )

    detections = []
    for item in items:
        if len(detections) >= MAX_DETECTIONS:
            break
        if not isinstance(item, dict):
            continue
        name = str(item.get("name", "")).strip()
        box = normalize_box(item.get("box_2d", item.get("box")))
        if not name or box is None:
            continue
        slug = str(item.get("category_slug", "")).strip().lower()
        unit = _unit(item.get("quantity_unit"))
        detections.append(
            {
                "name": name[:200],
                "category_slug": slug if slug in valid_slugs else "",
                "description": str(item.get("description", "")).strip()[:2000],
                "quantity_guess": _quantity(item.get("quantity_guess"), unit),
                "quantity_unit": unit,
                "box_2d": list(box),
            }
        )
    return detections


def identify_products(
    image_bytes: bytes,
    mime_type: str,
    categories: list[tuple[str, str]],
) -> list[dict]:
    api_key = settings.GEMINI_API_KEY
    if not api_key:
        raise GeminiNotConfigured(
            "Photo identification is not configured. Add GEMINI_API_KEY to the server environment."
        )

    from google import genai
    from google.genai import types

    category_lines = "\n".join(f"- {slug}: {name}" for slug, name in categories)
    prompt = (
        "You are cataloging products stored in a home: a kitchen, pantry, freezer, bathroom, or garage.\n"
        "List each distinct food, drink, personal-care, or household product you can see.\n"
        "Skip empty shelves, price tags, and products you cannot actually see.\n"
        "Use a short name such as \"Bananas\" or \"Canned black beans\".\n"
        "category_slug must be exactly one of these slugs:\n"
        f"{category_lines}\n"
        "description is one sentence a household member would understand.\n"
        "quantity_guess is the amount you can see. "
        "quantity_unit is \"count\" for separate items such as cans or bananas. "
        "Use \"oz\", \"lb\", \"g\", or \"kg\" when the package shows a weight. "
        "Use 1 and \"count\" when you cannot tell.\n"
        "box_2d is [ymin, xmin, ymax, xmax], integers from 0 to 1000, "
        "covering that product in the image. 0 is the top or left edge and 1000 is the bottom or right edge."
    )

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=60_000),
    )
    contents = [
        types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
        prompt,
    ]
    config = types.GenerateContentConfig(
        temperature=0.2,
        response_mime_type="application/json",
        response_json_schema=RESPONSE_SCHEMA,
    )
    models = _models_to_try()
    last_error = None
    for index, model in enumerate(models):
        try:
            response = client.models.generate_content(
                model=model,
                contents=contents,
                config=config,
            )
            payload = json.loads(response.text or "")
            return parse_detections(payload, {slug for slug, _name in categories})
        except GeminiIdentificationError:
            raise
        except Exception as exc:
            last_error = exc
            if index < len(models) - 1 and _try_another_model(exc):
                logger.warning("Gemini model %s was unavailable; trying another.", model)
                continue
            logger.exception("Gemini household identification failed")
            raise GeminiIdentificationError(
                "Photo identification failed. Check the connection and try again."
            ) from exc

    raise GeminiIdentificationError(
        "Photo identification failed. Check the connection and try again."
    ) from last_error


def _quantity(value, unit: str) -> float:
    if isinstance(value, str):
        try:
            value = float(value.strip())
        except ValueError:
            return 1
    if isinstance(value, bool) or not isinstance(value, (int, float)) or value < 0:
        return 1
    rounded = round(float(value), 2)
    if unit == "count":
        return float(round(rounded))
    return rounded


_UNIT_ALIASES = {
    "pound": "lb",
    "pounds": "lb",
    "ounce": "oz",
    "ounces": "oz",
    "gram": "g",
    "grams": "g",
    "kilogram": "kg",
    "kilograms": "kg",
    "each": "count",
    "items": "count",
}


def _unit(value) -> str:
    unit = str(value or "").strip().lower()
    unit = _UNIT_ALIASES.get(unit, unit)
    if unit in {"count", "oz", "lb", "g", "kg"}:
        return unit
    return "count"
