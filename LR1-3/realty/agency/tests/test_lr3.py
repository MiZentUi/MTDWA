import json
from decimal import Decimal

from django.contrib.staticfiles import finders
from django.core.exceptions import ValidationError
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from agency.models import Contact, Property
from agency.validators import is_valid_lr3_phone, is_valid_lr3_url

from .base import BaseDataMixin


class LR3ContactDataMixin(BaseDataMixin):
    def setUp(self):
        super().setUp()
        for index in range(1, 13):
            Contact.objects.create(
                full_name=f"Сотрудник {index:02d}",
                description=f"Описание работ {index:02d}",
                phone="+375 (29) 111-22-33",
                email=f"employee{index}@realty.example",
                photo_path=f"agency/img/contacts/avatar-{index:02d}.svg",
                sort_order=index,
            )
        self.contact = Contact.objects.first()


class LR3RoutesTests(LR3ContactDataMixin):
    def test_new_routes_render(self):
        cases = {
            "realty:contacts-table": "Добавить сотрудника",
            "realty:js-lab": "JS-лаборатория",
        }
        for route_name, fragment in cases.items():
            with self.subTest(route=route_name):
                response = self.client.get(reverse(route_name))
                self.assertEqual(response.status_code, 200)
                self.assertContains(response, fragment)

        response = self.client.get(reverse("realty:radio-builder"))
        self.assertEqual(response.status_code, 302)
        self.assertEqual(response["Location"], reverse("realty:js-lab") + "#radio-builder")

    def test_home_contains_slider_theme_and_scroll_story(self):
        response = self.client.get(reverse("realty:home"))
        self.assertEqual(response.status_code, 200)
        for fragment in (
            'id="banner-slider"',
            'data-slider-track',
            'data-slider-pagination',
            'data-slider-counter',
            'id="theme-toggle"',
            'data-scroll-story',
            'agency/js/slider.js',
            'agency/js/scroll-animation.js',
        ):
            self.assertContains(response, fragment)

    def test_contact_table_contains_required_controls(self):
        response = self.client.get(reverse("realty:contacts-table"))
        self.assertContains(response, "data-select-all")
        self.assertContains(response, "data-sort-button")
        self.assertContains(response, "data-filter-form")
        self.assertContains(response, "data-pagination")
        self.assertContains(response, "data-contact-form")
        self.assertContains(response, "data-table-preloader")
        self.assertContains(response, 'name="csrfmiddlewaretoken"')

    def test_radio_builder_has_persistence_hooks(self):
        response = self.client.get(reverse("realty:js-lab"))
        for fragment in (
            "data-builder-toggle",
            "data-builder-panel",
            "data-builder-add",
            "data-builder-delete-selected",
            "data-builder-code",
            "agency/js/radio-builder.js",
        ):
            self.assertContains(response, fragment)

    def test_exam_demos_page_contains_runner_and_sandbox(self):
        response = self.client.get(reverse("realty:js-lab"))
        for fragment in (
            'id="exam-demos"',
            'data-demo-run="all"',
            'data-demo-run="dom"',
            "data-demo-status",
            "data-demo-output",
            "data-demo-sandbox",
            'id="exam-age-table"',
            'id="exam-list"',
            'id="exam-attr"',
            'id="exam-style"',
            'id="exam-text"',
            'id="exam-link"',
            "agency/js/test.js",
        ):
            self.assertContains(response, fragment)

    def test_static_lr3_assets_are_found(self):
        for path in (
            "agency/css/lr3.css",
            "agency/js/ui.js",
            "agency/js/theme.js",
            "agency/js/slider.js",
            "agency/js/contacts-table.js",
            "agency/js/radio-builder.js",
            "agency/js/birthdate.js",
            "agency/js/residents.js",
            "agency/js/api-demo.js",
            "agency/js/chart-series.js",
            "agency/js/test.js",
            "agency/js/scroll-animation.js",
            "agency/js/property-list.js",
            "agency/audio/greeting-ru.mp3",
            "agency/vendor/chart.umd.min.js",
            "agency/vendor/chartjs-plugin-annotation.min.js",
            "agency/img/houses/house-1.svg",
        ):
            with self.subTest(path=path):
                self.assertIsNotNone(finders.find(path))


class LR3ContactsApiTests(LR3ContactDataMixin):
    def test_get_returns_server_contacts(self):
        response = self.client.get(reverse("realty:api-contacts"))
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["count"], 12)
        self.assertGreaterEqual(len(payload["results"]), 10)
        first = payload["results"][0]
        for key in ("id", "full_name", "description", "phone", "email", "photo", "photo_url"):
            self.assertIn(key, first)

    def test_post_creates_contact_with_valid_data(self):
        payload = {
            "full_name": "Новиков Пётр Ильич",
            "description": "Агент по загородной недвижимости",
            "phone": "+375 (33) 765-43-21",
            "email": "novikov@realty.example",
            "photo_url": "https://realty.example/photo/novikov.html",
        }
        response = self.client.post(
            reverse("realty:api-contacts"),
            data=json.dumps(payload),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body["full_name"], payload["full_name"])
        self.assertTrue(Contact.objects.filter(pk=body["id"]).exists())

    def test_post_rejects_invalid_url_and_phone(self):
        payload = {
            "full_name": "Ошибкин Иван",
            "description": "Тестовая запись",
            "phone": "12345",
            "email": "bad-email",
            "photo_url": "ftp://site.ru/photo.gif",
        }
        response = self.client.post(
            reverse("realty:api-contacts"),
            data=json.dumps(payload),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)
        errors = response.json()["errors"]
        self.assertIn("phone", errors)
        self.assertIn("photo_url", errors)
        self.assertIn("email", errors)
        self.assertFalse(Contact.objects.filter(full_name=payload["full_name"]).exists())

    def test_post_requires_all_fields(self):
        response = self.client.post(
            reverse("realty:api-contacts"),
            data=json.dumps({}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            set(response.json()["errors"]),
            {"full_name", "description", "phone", "email", "photo_url"},
        )


class LR3ValidationTests(TestCase):
    def test_phone_variants(self):
        for value in (
            "80291112233",
            "8 (029) 1112233",
            "+375 (29) 111-22-33",
            "+375 (29) 111 22 33",
            "+375291112233",
        ):
            with self.subTest(phone=value):
                self.assertTrue(is_valid_lr3_phone(value))

        for value in ("123", "+375 (29) 111-22-3", "phone", "+375 (29) 111-22-333"):
            with self.subTest(phone=value):
                self.assertFalse(is_valid_lr3_phone(value))

    def test_url_variants(self):
        for value in (
            "http://site.ru/photo.php",
            "https://site.ru/photo.html",
            "HTTPS://SITE.RU/PHOTO.HTML",
        ):
            with self.subTest(url=value):
                self.assertTrue(is_valid_lr3_url(value))

        for value in ("site.ru/photo.html", "ftp://site.ru/photo.html", "http://site.ru/photo.jpg"):
            with self.subTest(url=value):
                self.assertFalse(is_valid_lr3_url(value))

    def test_model_validators(self):
        contact = Contact(
            full_name="Тест",
            description="Описание",
            phone="+375 (29) 111 22 33",
            email="test@realty.example",
            photo_url="https://realty.example/photo.html",
        )
        contact.full_clean()

        contact.phone = "12345"
        with self.assertRaises(ValidationError):
            contact.full_clean()

        contact.phone = "+375 (29) 111-22-33"
        contact.photo_url = "https://realty.example/photo.jpg"
        with self.assertRaises(ValidationError):
            contact.full_clean()


class LR3PropertyPaginationTests(LR3ContactDataMixin):
    def setUp(self):
        super().setUp()
        for index in range(2, 11):
            Property.objects.create(
                title=f"Объект для пагинации {index}",
                property_type=self.property_type,
                owner=self.owner,
                deal_kind=Property.DEAL_SALE,
                status=Property.STATUS_AVAILABLE,
                city="Витебск",
                address=f"ул. Тестовая, {index}",
                description="Объект для проверки постраничной навигации.",
                rooms=2,
                area_sqm=Decimal("48.00"),
                price=Decimal("90000.00") + index,
                published_at=timezone.now(),
            )

    def test_default_page_size_is_three(self):
        response = self.client.get(reverse("realty:property-list"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.context["properties"]), 3)
        self.assertEqual(response.context["paginator"].num_pages, 4)
        self.assertContains(response, 'class="pagination"')

    def test_per_page_option_is_limited_to_allowed_values(self):
        response = self.client.get(reverse("realty:property-list"), {"per_page": "6"})
        self.assertEqual(len(response.context["properties"]), 6)
        self.assertContains(response, "data-per-page")
        self.assertContains(response, "agency/js/property-list.js")

        response = self.client.get(reverse("realty:property-list"), {"per_page": "99"})
        self.assertEqual(len(response.context["properties"]), 3)
        self.assertEqual(response.context["current_per_page"], 3)
