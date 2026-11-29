#!/usr/bin/env bash
# Gives the Cloud Run job JOB of the environment the cron SCHEDULE, in UTC: `schedule-job.sh JOB
# SCHEDULE`. Cloud Scheduler runs it signed in as the scheduler account, which may only run the jobs
# it is given. Only in prod: dev stops its database between deploys (ops/dev.sh), where a schedule
# would only fail, so there its jobs run by hand and a schedule left from before is deleted.
# Cloud Scheduler has no Madrid region: the schedule lives in Belgium, in the EU, and holds no
# personal data, only when to run the job, which stays in Madrid next to the database.
set -euo pipefail
: "${PROJECT:?}" "${ENVIRONMENT:?}"
job=${1:?usage: schedule-job.sh JOB SCHEDULE}
schedule=${2:?usage: schedule-job.sh JOB SCHEDULE}

location=(--project "$PROJECT" --location europe-west1)
exists() {
  gcloud scheduler jobs describe "$job" "${location[@]}" >/dev/null 2>&1
}

if [ "$ENVIRONMENT" != prod ]; then
  if exists; then
    gcloud scheduler jobs delete "$job" "${location[@]}" --quiet
  fi
  exit 0
fi

flags=(
  "${location[@]}"
  --schedule "$schedule" --time-zone Etc/UTC
  --uri "https://run.googleapis.com/v2/projects/$PROJECT/locations/europe-southwest1/jobs/$job:run"
  --http-method POST
  --oauth-service-account-email "scheduler@$PROJECT.iam.gserviceaccount.com"
  --quiet
)
if exists; then
  gcloud scheduler jobs update http "$job" "${flags[@]}"
else
  gcloud scheduler jobs create http "$job" "${flags[@]}"
fi
