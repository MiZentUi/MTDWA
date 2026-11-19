from datetime import date
import re

from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator


PHONE_PATTERN = r"^\+375 \(29\) \d{3}-\d{2}-\d{2}$"

phone_validator = RegexValidator(
    regex=PHONE_PATTERN,
    message="Номер телефона должен быть в формате +375 (29) XXX-XX-XX.",
)

LR3_URL_PATTERN = re.compile(r"^https?://.+\.(?:php|html)$", re.IGNORECASE)
LR3_PHONE_ALLOWED_PATTERN = re.compile(r"^[+\d\s()\-]+$")
LR3_PHONE_NORMALIZED_PATTERN = re.compile(r"^(?:\+375|80)\d{9}$")


def is_valid_lr3_url(value: str) -> bool:
    return bool(LR3_URL_PATTERN.fullmatch(value.strip()))


def is_valid_lr3_phone(value: str) -> bool:
    value = value.strip()
    if not value or not LR3_PHONE_ALLOWED_PATTERN.fullmatch(value):
        return False
    normalized = re.sub(r"[\s()\-]", "", value)
    return bool(LR3_PHONE_NORMALIZED_PATTERN.fullmatch(normalized))


def contact_phone_validator(value: str):
    if not is_valid_lr3_phone(value):
        raise ValidationError(
            "Телефон должен начинаться с +375 или 8 и содержать 9 цифр "
            "после кода страны/оператора."
        )


def contact_url_validator(value: str):
    if value and not is_valid_lr3_url(value):
        raise ValidationError(
            "URL должен начинаться с http:// или https:// и заканчиваться на .php или .html."
        )


def validate_adult(value: date):
    today = date.today()
    age = today.year - value.year - ((today.month, today.day) < (value.month, value.day))
    if age < 18:
        raise ValidationError("Возраст должен быть не менее 18 лет.")
