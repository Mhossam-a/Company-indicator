# Company Indicator

Makes the **active company** impossible to miss in Frappe / ERPNext, for sites with more than one company.
Works on Frappe **v15 and v16**, with or without ERPNext. Display only: it changes no data, no doctype and no permission.

## What you get

1. **Company badge in the header** – the Company chosen in Session Defaults, each company in its own colour.
   Click it to open Session Defaults and switch company.
2. **Quick language switch** – a button next to the badge toggles **Arabic <-> English** in one click
   (no trip to Settings). The page reloads in the new language, RTL included.
3. **Company on every form that has one** (Journal Entry, invoices, payments, ...):
   - the Company field is highlighted;
   - a banner above the form shows the document's company;
   - if the document belongs to a company other than your session company, the banner turns orange and says so.

Where the badge sits: v15 top navbar; v16 has no top navbar, so it sits in each page header next to the page
actions. If neither is found, a small floating badge is used. It follows the language direction (right in LTR,
left in RTL).

## Install

```bash
bench get-app https://github.com/Mhossam-a/Company-indicator
bench --site <site> install-app company_indicator
bench build --app company_indicator
```

On Frappe Cloud: add the repo as an app, deploy, install on the site, then hard refresh (`Ctrl+Shift+R`).

## Notes

- The language switch only sets the **current user's** language (same idea as Frappe's own theme switch).
  Both `ar` and `en` must exist and be enabled in the **Language** list, otherwise you get a clear error.
- The badge reads `Company` from your user defaults (what Session Defaults saves), falling back to the
  system default company.
- Forms: only a field named `company` that links to the **Company** doctype is treated as the company field.

## Tests

`company_indicator/tests/test_api.py` covers the language rule and the whitelisted method with a fake `frappe`
(no bench needed). The header, banner and language button were checked in a browser harness with a stubbed
`frappe` (LTR, RTL, dark mode, error path). Doctype-free, so there is nothing to migrate.
