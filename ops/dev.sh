#!/usr/bin/env bash
# Turns dev on or off: `ops/dev.sh on|off`. Dev has no real players, so it is on only while a
# deploy or a load of the catalog runs, which turn it on at the start and off at the end, and while
# someone plays in it or runs the load test by hand; the next deploy turns it off again.
# Off, the database is stopped and only its disk is billed. The room server goes first, to 0
# instances: it keeps its CPU between requests for its beat, which would fail against a stopped
# database and log an error each time, and on SIGTERM it leaves cleanly while the database still
# answers. On, the database starts first, so the first instance of the room server finds it.
set -euo pipefail

project=thelever-app-dev
region=europe-southwest1

activation_policy() {
  gcloud sql instances describe thelever --project "$project" --format 'value(settings.activationPolicy)'
}

case "${1:-}" in
  on)
    if [ "$(activation_policy)" != ALWAYS ]; then
      gcloud sql instances patch thelever --project "$project" --activation-policy always --quiet
    fi
    # Turning it off clears the cap of the whole service, which dev keeps at 3 instances.
    gcloud run services update realtime --project "$project" --region "$region" \
      --scaling auto --max 3 --quiet
    ;;
  off)
    gcloud run services update realtime --project "$project" --region "$region" --scaling 0 --quiet
    # Cloud Run gives an instance 10 s after SIGTERM before it kills it.
    sleep 15
    if [ "$(activation_policy)" != NEVER ]; then
      gcloud sql instances patch thelever --project "$project" --activation-policy never --quiet
    fi
    ;;
  *)
    echo 'usage: ops/dev.sh on|off' >&2
    exit 2
    ;;
esac
