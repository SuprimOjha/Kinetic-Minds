"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/* ---------------------------------------------------------------------------
   Kinetic Trace UI language: English (default) with a one-tap Nepali switch
   for the public pages. Officer review tooling stays in English by design.
--------------------------------------------------------------------------- */

export type UiLanguage = "en" | "ne";

const en = {
  // Navigation
  nav_overview: "Overview",
  nav_reports: "Reports",
  nav_map: "Map",
  nav_cases: "Cases",
  nav_stats: "Stats",
  nav_ledger: "Ledger",
  nav_about: "About",
  nav_officer: "Officer",
  nav_submit: "Submit report",
  nav_search_cases: "Search cases",
  nav_home: "Kinetic Trace home",
  nav_open_menu: "Open menu",
  nav_close_menu: "Close menu",
  subnav_map: "Map",
  subnav_cases: "Cases",
  subnav_officer: "Officer",

  // Home
  home_title: "Kinetic Trace",
  home_tagline: "Environmental evidence for Koshi Province.",
  home_submit_cta: "Submit a report",
  home_photo_cta: "Take a photo",
  home_stat_reports: "Reports",
  home_stat_reports_desc: "Case register",
  home_stat_review: "Under review",
  home_stat_review_desc: "New or verified",
  home_stat_hotspots: "Hotspots",
  home_stat_hotspots_desc: "Repeat clusters",
  home_stat_approved: "Approved",
  home_stat_approved_desc: "Human-approved",
  home_map_title: "Environmental map",
  home_map_subtitle: "Sunsari–Morang corridor observations.",
  home_map_cta: "Explore map",
  home_weather_title: "Biratnagar wind",
  home_weather_subtitle: "Upwind analysis context",
  home_weather_loading: "Loading weather…",
  home_weather_error: "Weather unavailable.",
  home_weather_forecast: "Forecast",
  home_weather_satellite: "NASA POWER",
  home_weather_note: "Regional satellite and forecast context.",
  home_workflow_title: "Evidence workflow",
  home_workflow_subtitle: "Five steps from report to notice",
  home_step1: "Submit",
  home_step1_desc: "Observation, photo, location",
  home_step2: "Extract",
  home_step2_desc: "Structured visual details",
  home_step3: "Analyze",
  home_step3_desc: "Wind bearing and upwind rank",
  home_step4: "Verify",
  home_step4_desc: "Officer checklist review",
  home_step5: "Approve",
  home_step5_desc: "Formal bilingual notice",
  home_principle_title: "Deterministic geometry. Human approval.",
  home_principle_body:
    "AI structures resident observations. Code computes wind bearings. Every notice requires officer approval.",
  home_principle_ledger: "Compliance ledger",
  home_principle_about: "Method & safeguards",
  home_recent_title: "Recent reports",
  home_recent_cta: "View all",

  // Page shell
  shell_reports_title: "Reports",
  shell_map_title: "Environmental Map",
  shell_cases_title: "Cases",
  shell_stats_title: "Statistics",
  shell_ledger_title: "Compliance Ledger",
  shell_about_title: "About",
  shell_admin_title: "Officer Workspace",

  // Reports / submit
  report_title: "Submit report",
  report_subtitle: "Share what you observed, when, and where",
  report_observation: "Observation",
  report_details_label: "Details (English or Nepali)",
  report_details_placeholder: "Describe what you noticed around you.",
  report_language_label: "Report language",
  report_dictate: "Dictate",
  report_photo_title: "Photo",
  report_photo_optional: "Optional",
  report_camera: "Camera",
  report_camera_opening: "Opening…",
  report_camera_restart: "Restart",
  report_camera_retake: "Retake",
  report_choose_file: "Choose file",
  report_change_photo: "Change photo",
  report_capture: "Capture",
  report_close: "Close",
  report_remove: "Remove",
  report_time_label: "Time",
  report_location_title: "Location",
  report_use_location: "Use location",
  report_pick_map: "Pick on map",
  report_hide_map: "Hide map",
  report_latitude: "Latitude",
  report_longitude: "Longitude",
  report_privacy_note:
    "Submitted details and photos are restricted to authorized reviewers.",
  report_analyze: "Analyze and submit",
  report_submitting: "Submitting…",
  report_uploading: "Uploading",
  report_char_count: "characters",
  report_recent: "Recent cases",
  report_recent_empty: "No matching reports.",
  report_filter_all: "All",
  report_followup_title: "More detail needed",
  report_clarification: "Clarification",
  report_clarification_placeholder: "Add details",
  report_continue: "Continue",

  // Cases
  cases_title: "Case register",
  cases_subtitle: "Review observations, evidence, and approved notices",
  cases_search_label: "Search cases",
  cases_count: "cases",
  cases_empty: "No cases match these filters.",
  cases_open: "Open",
  cases_error: "Cases could not load. Refresh to try again.",
  status_all: "all",
  status_new: "new",
  status_verified: "verified",
  status_notice_drafted: "notice drafted",
  status_approved: "approved",
  status_rejected: "rejected",

  // Map
  map_title: "Environmental map",
  map_subtitle: "Sunsari–Morang reports, repeat clusters, and candidate zones",
  map_filter_category: "Category",
  map_filter_status: "Status",
  map_filter_dates: "Date range",
  map_dates_all: "All dates",
  map_dates_7d: "Last 7 days",
  map_dates_30d: "Last 30 days",
  map_categories_all: "All categories",
  map_legend_smoke: "Smoke",
  map_legend_dust: "Dust",
  map_legend_odour: "Odour",
  map_legend_water: "Water",
  map_legend_zone: "Candidate zone",

  // Ledger
  ledger_title: "Compliance ledger",
  ledger_subtitle: "Reported public-interest context across Koshi Province",
  ledger_facts: "Reported facts",

  // About
  about_title: "About",
  about_subtitle: "Civic environmental evidence workflow by Kinetic Minds",
  about_purpose: "Purpose",
  about_air: "Why clean air matters",
  about_method: "Method and safeguards",
  about_data: "Data",

  // Stats
  stats_title: "Statistics",
  stats_subtitle: "Live public counters from the case register",
  stats_heading_trend: "Reports, last 14 days",
  stats_heading_categories: "By category",
  stats_heading_authorities: "By authority",
  stats_heading_hotspots: "Hotspots",
  stats_median: "Median approval",
  stats_hours: "h",

  // Footer
  footer_platform: "Platform",
  footer_evidence: "Evidence",
  footer_overview: "Overview",
  footer_submit: "Submit report",
  footer_map: "Environmental map",
  footer_stats: "Statistics",
  footer_officer: "Officer sign-in",
  footer_register: "Case register",
  footer_ledger: "Compliance ledger",
  footer_about: "Method & safeguards",
  footer_blurb:
    "Koshi Province environmental evidence workflow. Catalyst 2026.",
  footer_legal: "Kinetic Trace · Human-reviewed civic environmental records.",

  // PWA / misc
  pwa_install: "Install app",
  common_loading: "Loading…",
  common_error_generic: "Something went wrong.",
  common_retry: "Retry",
  common_language: "Language",
  common_theme: "Theme",
  theme_light: "Light",
  theme_dark: "Dark",
  theme_system: "Auto",
} as const;

export type DictKey = keyof typeof en;

const ne: Record<DictKey, string> = {
  nav_overview: "गृहपृष्ठ",
  nav_reports: "रिपोर्ट",
  nav_map: "नक्सा",
  nav_cases: "मुद्दाहरू",
  nav_stats: "तथ्याङ्क",
  nav_ledger: "खाता",
  nav_about: "हाम्रोबारे",
  nav_officer: "अधिकृत",
  nav_submit: "रिपोर्ट पेश गर्नुहोस्",
  nav_search_cases: "मुद्दा खोज्नुहोस्",
  nav_home: "Kinetic Trace गृहपृष्ठ",
  nav_open_menu: "मेनु खोल्नुहोस्",
  nav_close_menu: "मेनु बन्द गर्नुहोस्",
  subnav_map: "नक्सा",
  subnav_cases: "मुद्दाहरू",
  subnav_officer: "अधिकृत",

  home_title: "Kinetic Trace",
  home_tagline: "कोशी प्रदेशका लागि वातावरणीय प्रमाण।",
  home_submit_cta: "रिपोर्ट पेश गर्नुहोस्",
  home_photo_cta: "फोटो खिच्नुहोस्",
  home_stat_reports: "रिपोर्ट",
  home_stat_reports_desc: "मुद्दा दर्ता",
  home_stat_review: "समीक्षाधीन",
  home_stat_review_desc: "नयाँ वा प्रमाणित",
  home_stat_hotspots: "हटस्पट",
  home_stat_hotspots_desc: "दोहोरिने समूह",
  home_stat_approved: "स्वीकृत",
  home_stat_approved_desc: "मानव-स्वीकृत",
  home_map_title: "वातावरणीय नक्सा",
  home_map_subtitle: "सुनसरी–मोरङ करिडोरका अवलोकन।",
  home_map_cta: "नक्सा हेर्नुहोस्",
  home_weather_title: "विराटनगरको हावा",
  home_weather_subtitle: "हावाको दिशा विश्लेषण सन्दर्भ",
  home_weather_loading: "मौसम लोड हुँदै…",
  home_weather_error: "मौसम उपलब्ध छैन।",
  home_weather_forecast: "पूर्वानुमान",
  home_weather_satellite: "NASA POWER",
  home_weather_note: "क्षेत्रीय उपग्रह र पूर्वानुमान सन्दर्भ।",
  home_workflow_title: "प्रमाण प्रक्रिया",
  home_workflow_subtitle: "रिपोर्टदेखि सूचनासम्म पाँच चरण",
  home_step1: "पेश",
  home_step1_desc: "अवलोकन, फोटो, स्थान",
  home_step2: "निकाल्नु",
  home_step2_desc: "संरचित दृश्य विवरण",
  home_step3: "विश्लेषण",
  home_step3_desc: "हावाको दिशा र अपस्ट्रिम क्रम",
  home_step4: "प्रमाणीकरण",
  home_step4_desc: "अधिकृत जाँच सूची समीक्षा",
  home_step5: "स्वीकृति",
  home_step5_desc: "आधिकारिक द्विभाषी सूचना",
  home_principle_title: "निश्चित गणित। मानव स्वीकृति।",
  home_principle_body:
    "AI ले नागरिक अवलोकनलाई संरचित गर्छ। कोडले हावाको दिशा गणना गर्छ। हरेक सूचनामा अधिकृतको स्वीकृति आवश्यक हुन्छ।",
  home_principle_ledger: "अनुपालना खाता",
  home_principle_about: "विधि र सुरक्षा",
  home_recent_title: "हालका रिपोर्टहरू",
  home_recent_cta: "सबै हेर्नुहोस्",

  shell_reports_title: "रिपोर्टहरू",
  shell_map_title: "वातावरणीय नक्सा",
  shell_cases_title: "मुद्दाहरू",
  shell_stats_title: "तथ्याङ्क",
  shell_ledger_title: "अनुपालना खाता",
  shell_about_title: "हाम्रोबारे",
  shell_admin_title: "अधिकृत कार्यक्षेत्र",

  report_title: "रिपोर्ट पेश गर्नुहोस्",
  report_subtitle: "के देख्नुभयो, कहिले र कहाँ भन्नुहोस्",
  report_observation: "अवलोकन",
  report_details_label: "विवरण (अंग्रेजी वा नेपाली)",
  report_details_placeholder: "आफूले वरपर देखेको कुरा वर्णन गर्नुहोस्।",
  report_language_label: "रिपोर्टको भाषा",
  report_dictate: "बोलेर लेख्नुहोस्",
  report_photo_title: "फोटो",
  report_photo_optional: "ऐच्छिक",
  report_camera: "क्यामेरा",
  report_camera_opening: "खुल्दै…",
  report_camera_restart: "फेरि सुरु",
  report_camera_retake: "फेरि खिच्नुहोस्",
  report_choose_file: "फाइल छान्नुहोस्",
  report_change_photo: "फोटो बदल्नुहोस्",
  report_capture: "कैद गर्नुहोस्",
  report_close: "बन्द",
  report_remove: "हटाउनुहोस्",
  report_time_label: "समय",
  report_location_title: "स्थान",
  report_use_location: "स्थान प्रयोग गर्नुहोस्",
  report_pick_map: "नक्साबाट छान्नुहोस्",
  report_hide_map: "नक्सा लुकाउनुहोस्",
  report_latitude: "अक्षांश",
  report_longitude: "देशान्तर",
  report_privacy_note:
    "पेश गरिएका विवरण र फोटो अधिकृत समीक्षकहरूसँग मात्र सीमित हुन्छन्।",
  report_analyze: "विश्लेषण गरी पेश गर्नुहोस्",
  report_submitting: "पेश हुँदै…",
  report_uploading: "अपलोड हुँदै",
  report_char_count: "अक्षर",
  report_recent: "हालका मुद्दाहरू",
  report_recent_empty: "कुनै मिल्ने रिपोर्ट छैन।",
  report_filter_all: "सबै",
  report_followup_title: "थप विवरण आवश्यक",
  report_clarification: "स्पष्टीकरण",
  report_clarification_placeholder: "विवरण थप्नुहोस्",
  report_continue: "अगाडि बढ्नुहोस्",

  cases_title: "मुद्दा दर्ता",
  cases_subtitle: "अवलोकन, प्रमाण र स्वीकृत सूचनाहरू समीक्षा गर्नुहोस्",
  cases_search_label: "मुद्दा खोज्नुहोस्",
  cases_count: "मुद्दाहरू",
  cases_empty: "यी फिल्टरसँग मिल्ने कुनै मुद्दा छैन।",
  cases_open: "खोल्नुहोस्",
  cases_error: "मुद्दाहरू लोड हुन सकेनन्। फेरि प्रयास गर्नुहोस्।",
  status_all: "सबै",
  status_new: "नयाँ",
  status_verified: "प्रमाणित",
  status_notice_drafted: "सूचना तयार",
  status_approved: "स्वीकृत",
  status_rejected: "अस्वीकृत",

  map_title: "वातावरणीय नक्सा",
  map_subtitle: "सुनसरी–मोरङ रिपोर्ट, दोहोरिने समूह र सम्भावित क्षेत्रहरू",
  map_filter_category: "वर्ग",
  map_filter_status: "स्थिति",
  map_filter_dates: "मिति दायरा",
  map_dates_all: "सबै मिति",
  map_dates_7d: "गत ७ दिन",
  map_dates_30d: "गत ३० दिन",
  map_categories_all: "सबै वर्ग",
  map_legend_smoke: "धुवाँ",
  map_legend_dust: "धुलो",
  map_legend_odour: "गन्ध",
  map_legend_water: "पानी",
  map_legend_zone: "सम्भावित क्षेत्र",

  ledger_title: "अनुपालना खाता",
  ledger_subtitle: "कोशी प्रदेशभरको सार्वजनिक-हित सन्दर्भ",
  ledger_facts: "तथ्यहरू",

  about_title: "हाम्रोबारे",
  about_subtitle: "Kinetic Minds को नागरिक वातावरणीय प्रमाण प्रक्रिया",
  about_purpose: "उद्देश्य",
  about_air: "सफा हावा किन महत्त्वपूर्ण छ",
  about_method: "विधि र सुरक्षा",
  about_data: "तथ्याङ्क",

  stats_title: "तथ्याङ्क",
  stats_subtitle: "मुद्दा दर्ताबाट प्रत्यक्ष सार्वजनिक गणना",
  stats_heading_trend: "रिपोर्ट, गत १४ दिन",
  stats_heading_categories: "वर्ग अनुसार",
  stats_heading_authorities: "प्राधिकरण अनुसार",
  stats_heading_hotspots: "हटस्पट",
  stats_median: "औसत स्वीकृति",
  stats_hours: "घण्टा",

  footer_platform: "प्लेटफर्म",
  footer_evidence: "प्रमाण",
  footer_overview: "गृहपृष्ठ",
  footer_submit: "रिपोर्ट पेश",
  footer_map: "वातावरणीय नक्सा",
  footer_stats: "तथ्याङ्क",
  footer_officer: "अधिकृत लगइन",
  footer_register: "मुद्दा दर्ता",
  footer_ledger: "अनुपालना खाता",
  footer_about: "विधि र सुरक्षा",
  footer_blurb: "कोशी प्रदेशको वातावरणीय प्रमाण प्रक्रिया। Catalyst 2026।",
  footer_legal: "Kinetic Trace · मानव-समीक्षित नागरिक वातावरणीय अभिलेख।",

  pwa_install: "एप इन्स्टल गर्नुहोस्",
  common_loading: "लोड हुँदै…",
  common_error_generic: "केही गडबड भयो।",
  common_retry: "फेरि प्रयास",
  common_language: "भाषा",
  common_theme: "थिम",
  theme_light: "उज्यालो",
  theme_dark: "अँध्यारो",
  theme_system: "स्वतः",
};

const dictionaries: Record<UiLanguage, Record<DictKey, string>> = {
  en,
  ne,
};

type LanguageContextValue = {
  lang: UiLanguage;
  setLang: (lang: UiLanguage) => void;
  t: (key: DictKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLanguage>("en");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = window.localStorage.getItem("kt-lang");
      if (stored === "ne" || stored === "en") setLangState(stored);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "ne" ? "ne" : "en";
  }, [lang]);

  const setLang = useCallback((next: UiLanguage) => {
    setLangState(next);
    window.localStorage.setItem("kt-lang", next);
  }, []);

  const t = useCallback(
    (key: DictKey) => dictionaries[lang][key] ?? dictionaries.en[key] ?? key,
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useUiLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    // Graceful default so a stray usage outside the provider never crashes.
    return { lang: "en", setLang: () => undefined, t: (key) => en[key] };
  }
  return context;
}
