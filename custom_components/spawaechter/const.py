"""Constants for Spawächter."""

from __future__ import annotations

DOMAIN = "spawaechter"
VERSION = "0.2.0"
STORAGE_VERSION = 1
CONF_ADMIN_ONLY = "admin_only"
URL_STATIC = "/spawaechter_static"

# Open pages. They outlive a reload of the integration.
PAGES = f"{DOMAIN}_pages"

EVENT_WARNING = f"{DOMAIN}_warning"

GOOD, FAIR, POOR, UNKNOWN = "good", "fair", "poor", "unknown"

# How bad each warning is, without frost and while it freezes outside.
WARNINGS = {
    "no_power": (POOR, POOR),
    "meter_silent": (FAIR, POOR),
    "missed": (FAIR, POOR),
    "cold": (POOR, POOR),
    "fault": (POOR, POOR),
    "tub_gone": (FAIR, FAIR),
}

# Messages of a tub that are normal, for example after it was switched on.
NORMAL_FAULTS = {"priming_mode", "clock_failed", "standby_mode"}

DEAD_AFTER = 15  # minutes without power
SILENT_AFTER = 15  # minutes without a reading of the meter
COLD_AFTER = 10  # minutes of cold water
GONE_AFTER = 360  # minutes without an answer of the tub

# A run must last this long to count for the frost guard: a short try warms no pipe.
REAL_RUN = 10  # minutes
CARE = {"filter": "care_filter", "change": "care_change"}

MAX_TUBS = 10
MAX_LOG = 3000
LOG_DAYS = 400
LOG_SENT = 300
DAYS_KEPT = 800
