// Company Indicator
//
//  1. Header badge: the Company chosen in Session Defaults, always visible. Click it to change it.
//  2. Quick language switch (Arabic <-> English) next to it, no trip to Settings.
//  3. Forms that have a Company link field (Journal Entry, invoices, ...): the field is highlighted and a
//     banner shows which company the document belongs to, in a warning colour if it is not your session company.
//
// Everything here is display only. It changes no data, no doctype and no permission, and every part
// is wrapped so that a failure is logged to the console and never blocks the page.
//
// Works on Frappe v15 and v16, which have different layouts:
//   v15: top navbar          -> header.navbar ul.navbar-nav
//   v16: no top navbar, every page has its own header -> .page-head .standard-items-section
// The header is flex based, so it sits on the right in LTR and on the left in RTL.
// If neither place is found a small floating badge is used instead.
(function () {
	const BADGE_ID = "company-indicator-badge";
	const STYLE_ID = "company-indicator-style";
	const BANNER_CLASS = "ci-company-banner";
	const FIELD_CLASS = "ci-company-field";
	const WARN_HUE = 28; // orange, used when a document is from another company than the session

	const ICON_BUILDING =
		'<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" ' +
		'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
		'<path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>' +
		'<path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01"/></svg>';
	const ICON_CHEVRON =
		'<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" ' +
		'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
	const ICON_GLOBE =
		'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" ' +
		'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
		'<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/></svg>';
	const ICON_WARN =
		'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" ' +
		'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
		'<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v5"/><path d="M12 18v.01"/></svg>';

	const CSS = `
		/* ---------- header group ---------- */
		#${BADGE_ID} { --ci-h: 210; flex-shrink: 0; gap: 8px; }
		#${BADGE_ID}.company-indicator-inline { margin-inline-end: 8px; }
		#${BADGE_ID}.company-indicator-floating {
			position: fixed; bottom: 12px; inset-inline-end: 12px; z-index: 1030;
			padding: 4px; border-radius: 999px; background: var(--card-bg, #fff);
			box-shadow: var(--shadow-base, 0 2px 8px rgba(0,0,0,.18));
		}
		#${BADGE_ID} a { text-decoration: none; }

		#${BADGE_ID} .ci-pill {
			display: inline-flex; align-items: center; gap: 8px; height: 30px;
			max-width: 250px; padding: 0 10px 0 4px; border-radius: 999px; cursor: pointer;
			white-space: nowrap; font-size: var(--text-sm, 12px); font-weight: 600; line-height: 1;
			color: var(--text-color, #1f272e);
			background: hsla(var(--ci-h), 70%, 50%, 0.10);
			border: 1px solid hsla(var(--ci-h), 70%, 50%, 0.35);
			transition: background-color .15s ease, border-color .15s ease;
		}
		#${BADGE_ID} .ci-pill:hover {
			background: hsla(var(--ci-h), 70%, 50%, 0.18);
			border-color: hsla(var(--ci-h), 70%, 50%, 0.6);
		}
		#${BADGE_ID} .ci-avatar {
			display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
			width: 22px; height: 22px; border-radius: 50%; color: #fff;
			background: hsl(var(--ci-h), 58%, 46%);
		}
		#${BADGE_ID} .company-name { overflow: hidden; text-overflow: ellipsis; }
		#${BADGE_ID} .ci-chevron { opacity: .55; flex-shrink: 0; display: inline-flex; }

		#${BADGE_ID} .ci-lang {
			display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 11px;
			border-radius: 999px; cursor: pointer; white-space: nowrap;
			font-size: var(--text-sm, 12px); font-weight: 600; line-height: 1;
			color: var(--text-muted, #525252); background: transparent;
			border: 1px solid var(--border-color, #d1d8dd);
			transition: background-color .15s ease, color .15s ease, border-color .15s ease;
		}
		#${BADGE_ID} .ci-lang:hover {
			color: var(--text-color, #1f272e); background: var(--control-bg, rgba(127,127,127,.12));
		}
		#${BADGE_ID} .ci-lang.ci-busy { opacity: .5; pointer-events: none; }
		#${BADGE_ID} .ci-pill:focus-visible, #${BADGE_ID} .ci-lang:focus-visible {
			outline: 2px solid hsl(var(--ci-h), 70%, 50%); outline-offset: 2px;
		}
		@media (max-width: 767px) {
			#${BADGE_ID} { gap: 6px; }
			#${BADGE_ID} .ci-pill { max-width: 150px; }
			#${BADGE_ID} .ci-lang-text { display: none; }
			#${BADGE_ID} .ci-lang { padding: 0 8px; }
		}

		/* ---------- forms with a Company field ---------- */
		.${BANNER_CLASS} {
			--ci-h: 210; display: flex; align-items: center; gap: 8px;
			margin: 0 0 12px; padding: 7px 12px; border-radius: var(--border-radius-md, 8px);
			font-size: var(--text-sm, 12px); color: var(--text-color, #1f272e);
			background: hsla(var(--ci-h), 70%, 50%, 0.09);
			border: 1px solid hsla(var(--ci-h), 70%, 50%, 0.3);
			border-inline-start: 4px solid hsl(var(--ci-h), 65%, 48%);
		}
		.${BANNER_CLASS} .ci-banner-icon { display: inline-flex; color: hsl(var(--ci-h), 60%, 42%); flex-shrink: 0; }
		[data-theme="dark"] .${BANNER_CLASS} .ci-banner-icon { color: hsl(var(--ci-h), 80%, 72%); }
		.${BANNER_CLASS} .ci-banner-text { font-weight: 600; }
		.${BANNER_CLASS}.ci-mismatch { background: hsla(var(--ci-h), 90%, 50%, 0.13); }

		.${FIELD_CLASS} {
			--ci-h: 210; padding: 6px 8px 2px; border-radius: var(--border-radius-md, 8px);
			background: hsla(var(--ci-h), 70%, 50%, 0.08);
			border-inline-start: 3px solid hsl(var(--ci-h), 65%, 48%);
		}
		.${FIELD_CLASS} .control-label { font-weight: 700; color: var(--text-color, #1f272e); }
		.${FIELD_CLASS} .control-value, .${FIELD_CLASS} input.input-with-feedback { font-weight: 600; }
	`;

	// ---------------------------------------------------------------- helpers

	function safely(label, fn) {
		try {
			return fn();
		} catch (e) {
			console.warn("company_indicator:", label, e);
		}
	}

	function inject_style() {
		if (document.getElementById(STYLE_ID)) return;
		const style = document.createElement("style");
		style.id = STYLE_ID;
		style.textContent = CSS;
		document.head.appendChild(style);
	}

	// stable hue 0-359 from the company name, so each company keeps its own colour
	function hue_for(name) {
		let h = 0;
		for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
		return h;
	}

	function current_company() {
		const from_defaults = frappe.defaults && frappe.defaults.get_user_default("Company");
		if (from_defaults) return from_defaults;
		return (frappe.boot && frappe.boot.sysdefaults && frappe.boot.sysdefaults.company) || "";
	}

	function current_language() {
		return (frappe.boot && frappe.boot.lang) || "en";
	}

	function open_session_defaults() {
		if (frappe.ui.toolbar && typeof frappe.ui.toolbar.setup_session_defaults === "function") {
			frappe.ui.toolbar.setup_session_defaults();
		}
	}

	// ---------------------------------------------------------------- language switch

	// the button offers the other language; Arabic <-> English only
	function language_target() {
		return current_language().startsWith("ar")
			? { code: "en", label: "English", title: __("Switch to English") }
			: { code: "ar", label: "العربية", title: __("Switch to Arabic") };
	}

	function switch_language($btn) {
		const target = language_target();
		$btn.addClass("ci-busy");
		frappe.call({
			method: "company_indicator.api.set_my_language",
			type: "POST",
			args: { language: target.code },
			callback: () => window.location.reload(),
			error: () => {
				$btn.removeClass("ci-busy");
				frappe.show_alert({ message: __("Could not switch the language"), indicator: "red" });
			},
		});
	}

	// ---------------------------------------------------------------- header badge

	// returns { $parent, kind } for the place the badge should live in right now
	function find_target() {
		const $nav = $("header.navbar ul.navbar-nav").first();
		if ($nav.length) return { $parent: $nav, kind: "navbar" };

		// v16 keeps one .page-head per opened page in the DOM, only the current one is visible
		const $head = $(".page-head:visible .standard-items-section").first();
		if ($head.length) return { $parent: $head, kind: "page-head" };

		return { $parent: $("body"), kind: "floating" };
	}

	function paint($badge, company) {
		$badge.css("--ci-h", hue_for(company));
		$badge.find(".company-name").text(company);
		const label = company + " — " + __("Session Defaults");
		$badge.find(".ci-pill").attr({ title: label, "aria-label": label });
	}

	function activate_on_key($el, fn) {
		$el.on("keydown", (e) => {
			if (e.key === "Enter" || e.key === " ") {
				e.preventDefault();
				fn();
			}
		});
	}

	function make_badge(company, kind) {
		const cls = kind === "floating" ? "company-indicator-floating" : "company-indicator-inline";
		const tag = kind === "navbar" ? "li" : "div";
		const $badge = $(`<${tag} class="d-flex align-items-center ${cls}" id="${BADGE_ID}"></${tag}>`);

		const $pill = $(
			`<a class="ci-pill" role="button" tabindex="0">` +
				`<span class="ci-avatar">${ICON_BUILDING}</span>` +
				`<span class="company-name"></span><span class="ci-chevron">${ICON_CHEVRON}</span></a>`
		);
		$pill.on("click", open_session_defaults);
		activate_on_key($pill, open_session_defaults);

		const target = language_target();
		const $lang = $(
			`<a class="ci-lang" role="button" tabindex="0">${ICON_GLOBE}<span class="ci-lang-text"></span></a>`
		);
		$lang.find(".ci-lang-text").text(target.label);
		$lang.attr({ title: target.title, "aria-label": target.title });
		$lang.on("click", () => switch_language($lang));
		activate_on_key($lang, () => switch_language($lang));

		$badge.append($pill, $lang).attr("data-kind", kind);
		paint($badge, company);
		return $badge;
	}

	function render_badge() {
		const company = current_company();
		const $existing = $("#" + BADGE_ID);

		if (!company) {
			$existing.remove();
			return;
		}

		const target = find_target();
		const in_place =
			$existing.length &&
			$existing.attr("data-kind") === target.kind &&
			($existing.parent().is(target.$parent) || target.kind === "floating");

		if (in_place) {
			paint($existing, company);
			return;
		}

		// wrong place (e.g. v16 moved to another page) or not there yet: rebuild it
		$existing.remove();
		const $badge = make_badge(company, target.kind);
		if (target.kind === "floating") {
			target.$parent.append($badge);
		} else {
			target.$parent.prepend($badge);
		}
	}

	// ---------------------------------------------------------------- forms with a Company field

	function company_control(frm) {
		const control = frm && frm.fields_dict && frm.fields_dict.company;
		const df = control && control.df;
		// only the real Company link, not an unrelated field that happens to be called "company"
		return df && df.fieldtype === "Link" && df.options === "Company" ? control : null;
	}

	function update_form(frm) {
		const control = company_control(frm);
		if (!control || !frm.wrapper) return;

		const company = (frm.doc && frm.doc.company) || "";
		const session = current_company();
		const hue = company ? hue_for(company) : 210;

		control.$wrapper.addClass(FIELD_CLASS).css("--ci-h", hue);

		const $wrapper = $(frm.wrapper);
		let $banner = $wrapper.find("." + BANNER_CLASS).first();
		if (!company) {
			$banner.remove();
			return;
		}

		const mismatch = !!session && session !== company;
		const key = company + "|" + (mismatch ? session : "");
		if ($banner.length && $banner.attr("data-key") === key) return;

		if (!$banner.length) {
			const $layout = $wrapper.find(".form-layout").first();
			if (!$layout.length) return;
			$banner = $(`<div class="${BANNER_CLASS}"><span class="ci-banner-icon"></span><span class="ci-banner-text"></span></div>`);
			$layout.before($banner);
		}

		const text = mismatch
			? __("This document belongs to {0}, but your session company is {1}", [company, session])
			: __("Company: {0}", [company]);
		$banner
			.attr("data-key", key)
			.toggleClass("ci-mismatch", mismatch)
			.css("--ci-h", mismatch ? WARN_HUE : hue);
		$banner.find(".ci-banner-icon").html(mismatch ? ICON_WARN : ICON_BUILDING);
		$banner.find(".ci-banner-text").text(text);
	}

	function current_form() {
		const frm = window.cur_frm || (frappe.container && frappe.container.page && frappe.container.page.frm);
		return frm && frm.wrapper && $(frm.wrapper).is(":visible") ? frm : null;
	}

	// ---------------------------------------------------------------- wiring

	function tick() {
		safely("styles", inject_style);
		safely("badge", render_badge);
		// the Company on a form can change without a refresh (user edits the field)
		safely("form", () => {
			const frm = current_form();
			if (frm) update_form(frm);
		});
	}

	$(document).on("startup page-change toolbar_setup", tick);
	$(document).on("form-refresh", (e, frm) => {
		safely("form-refresh", () => {
			inject_style();
			update_form(frm);
		});
	});
	$(function () {
		setTimeout(tick, 500);
		// Frappe rebuilds headers when you open pages, which drops the badge, so re-check
		setInterval(tick, 1500);
	});
})();
