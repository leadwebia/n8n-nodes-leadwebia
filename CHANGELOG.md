# Changelog

## 0.2.0

- LeadWebia API v1 with an API key credential (tested against `GET /me`).
- Actions: Search (Start, Get, Get Many, Load More Results; Idempotency-Key on credit-spending calls), Lead (Get, Get Many, Set Status, Write Outreach Message), Export (Create CSV), Report (Create, Get), Location (Find), Account (Get).
- LeadWebia Trigger: instant REST-hook trigger (lead.created, search.completed, search.failed, report.ready, report.failed) with signature verification.
- LeadWebia Polling Trigger: new leads on a schedule through the `since` cursor feed, for every plan.
- API error messages and codes are shown instead of generic HTTP errors.

## 0.1.0

- First version: Website → Find Contacts, Detect Technology, Grade and Check SSL, on LeadWebia's free public tools (no credentials).
