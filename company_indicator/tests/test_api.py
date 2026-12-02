import unittest
from unittest import mock

import frappe

from company_indicator.api import SWITCHABLE_LANGUAGES, set_my_language, validate_language


class TestValidateLanguage(unittest.TestCase):
	def test_arabic_and_english_when_enabled(self):
		for language in SWITCHABLE_LANGUAGES:
			validate_language(language, True)  # must not raise

	def test_other_language_refused(self):
		with self.assertRaises(frappe.ValidationError):
			validate_language("fr", True)

	def test_empty_language_refused(self):
		with self.assertRaises(frappe.ValidationError):
			validate_language("", True)

	def test_missing_language_record_refused(self):
		with self.assertRaises(frappe.ValidationError):
			validate_language("ar", None)

	def test_disabled_language_refused(self):
		with self.assertRaises(frappe.ValidationError):
			validate_language("ar", False)


class TestSetMyLanguage(unittest.TestCase):
	def setUp(self):
		self.db = mock.Mock()
		self.clear = mock.Mock()
		self.patches = [
			mock.patch.object(frappe, "db", self.db),
			mock.patch.object(frappe, "clear_cache", self.clear),
			mock.patch.object(frappe, "session", frappe._dict(user="test@example.com")),
		]
		for p in self.patches:
			p.start()
			self.addCleanup(p.stop)

	def test_sets_only_the_current_user_and_clears_their_cache(self):
		self.db.get_value.return_value = 1
		self.assertEqual(set_my_language("ar"), "ar")
		self.db.set_value.assert_called_once_with(
			"User", "test@example.com", "language", "ar", update_modified=False
		)
		self.clear.assert_called_once_with(user="test@example.com")

	def test_nothing_written_for_unsupported_language(self):
		with self.assertRaises(frappe.ValidationError):
			set_my_language("fr")
		self.db.set_value.assert_not_called()

	def test_nothing_written_when_language_record_is_disabled(self):
		self.db.get_value.return_value = 0
		with self.assertRaises(frappe.ValidationError):
			set_my_language("ar")
		self.db.set_value.assert_not_called()

	def test_nothing_written_when_language_record_is_missing(self):
		self.db.get_value.return_value = None
		with self.assertRaises(frappe.ValidationError):
			set_my_language("en")
		self.db.set_value.assert_not_called()

	def test_guest_refused(self):
		with mock.patch.object(frappe, "session", frappe._dict(user="Guest")):
			with self.assertRaises(frappe.PermissionError):
				set_my_language("ar")
		self.db.set_value.assert_not_called()
