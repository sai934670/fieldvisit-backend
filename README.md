# FieldVisit Lite Backend

Node.js/Express REST API for **FieldVisit Lite** hosted on Render (`https://fieldvisit-backend.onrender.com`).

## Overview

* Stores visit records in `visits.json` and isolates data per device using the `X-Device-Id` request header.
* Missing `X-Device-Id` headers are rejected with `400`.
* Auto-deploys from the `main` branch on Render.

## Notes

* Free-tier Render instances can spin down after idle periods (expect a slower first request).
* `visits.json` is ephemeral on Render's filesystem and may reset across restarts or redeploys.
