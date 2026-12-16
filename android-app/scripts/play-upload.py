#!/usr/bin/env python3
"""Upload a signed AAB to Google Play via the Android Publisher API (v3).

Usage: play-upload.py <bundle.aab> <track> [release notes]

Reads the service-account key (JSON) from the env var PLAY_SERVICE_ACCOUNT_JSON.
track: internal | alpha | beta | production. A production release is sent
to Google for review on commit (managed publishing is off).
"""
import json
import os
import sys

import requests
from google.oauth2 import service_account
from google.auth.transport.requests import Request

PACKAGE = "de.dsolutions.musikwerkzeug"
API = f"https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PACKAGE}"
UPLOAD = f"https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/{PACKAGE}"


def fail(msg):
    # GitHub annotation, readable without the job log.
    print(f"::error title=Play-Upload::{msg[:500]}")
    sys.exit(1)


def check(r, what):
    if r.status_code >= 300:
        fail(f"{what}: HTTP {r.status_code} {r.text}")
    return r.json() if r.text else {}


def main():
    if len(sys.argv) < 3:
        fail("usage: play-upload.py <bundle.aab> <track> [notes]")
    aab, track = sys.argv[1], sys.argv[2]
    notes = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3].strip() else ""
    key = os.environ.get("PLAY_SERVICE_ACCOUNT_JSON", "")
    if not key:
        fail("Secret PLAY_SERVICE_ACCOUNT_JSON fehlt")
    try:
        info = json.loads(key)
    except ValueError:
        fail("PLAY_SERVICE_ACCOUNT_JSON ist kein gültiges JSON")
    creds = service_account.Credentials.from_service_account_info(
        info, scopes=["https://www.googleapis.com/auth/androidpublisher"])
    creds.refresh(Request())
    s = requests.Session()
    s.headers["Authorization"] = f"Bearer {creds.token}"

    edit = check(s.post(f"{API}/edits"), "Edit anlegen")["id"]
    with open(aab, "rb") as f:
        bundle = check(s.post(f"{UPLOAD}/edits/{edit}/bundles?uploadType=media",
                              data=f, headers={"Content-Type": "application/octet-stream"},
                              timeout=600), "AAB hochladen")
    code = str(bundle["versionCode"])
    release = {"versionCodes": [code], "status": "completed"}
    if notes:
        release["releaseNotes"] = [{"language": "de-DE", "text": notes[:500]}]
    check(s.put(f"{API}/edits/{edit}/tracks/{track}",
                json={"track": track, "releases": [release]}), f"Track {track} setzen")
    check(s.post(f"{API}/edits/{edit}:commit"), "Edit abschließen")
    print(f"::notice title=Play-Upload::versionCode {code} in Track '{track}' veröffentlicht")


if __name__ == "__main__":
    main()
