import frappe
from frappe import _

# Only these two are offered by the quick switch in the header
SWITCHABLE_LANGUAGES = ("ar", "en")


def validate_language(language: str, enabled: bool | None):
	"""Pure rule, no database: what may the quick switch set?

	`enabled` is the Language record's `enabled` flag, or None when the record does not exist.
	"""
	if language not in SWITCHABLE_LANGUAGES:
		frappe.throw(_("Unsupported language: {0}").format(language), title=_("Switch language"))
	if enabled is None:
		frappe.throw(
			_("Language {0} does not exist on this site. Add it from the Language list first.").format(language),
			title=_("Switch language"),
		)
	if not enabled:
		frappe.throw(
			_("Language {0} is disabled. Enable it from the Language list first.").format(language),
			title=_("Switch language"),
		)


@frappe.whitelist(methods=["POST"])
def set_my_language(language: str):
	"""Set the language of the logged-in user only.

	Same approach as Frappe's own `switch_theme`: it only ever touches the current user, so it does not
	depend on write permission on the User doctype, which normal users do not always have.
	"""
	if frappe.session.user == "Guest":
		frappe.throw(_("Please log in first"), frappe.PermissionError)

	enabled = None
	if language in SWITCHABLE_LANGUAGES:
		value = frappe.db.get_value("Language", language, "enabled")  # None when the record is missing
		enabled = None if value is None else bool(value)
	validate_language(language, enabled)

	frappe.db.set_value("User", frappe.session.user, "language", language, update_modified=False)
	# boot info (including the language and its translations) is cached per user
	frappe.clear_cache(user=frappe.session.user)
	return language
