# Gmail setup (one-time, ~10 minutes) — YOUR manual step

The scout reads job-alert emails. It has no input until alerts are flowing and
labeled. Do this once and the pipeline feeds itself.

## A. Turn on job alerts (pick the boards you care about)
Subscribe with your Gmail address so alerts land in that inbox:

- **LinkedIn** — open a search (e.g., "Frontend Engineer, Remote"), set filters,
  then toggle **Set alert** (daily). Repeat for "Frontend AI Engineer",
  "React Engineer", "Full Stack Engineer Remote".
- **Indeed** — run the search, click **Activate** on the email-alert prompt.
- **Wellfound (AngelList)** — startup roles; enable role alerts in settings.
- **BuiltIn** (your metro area or Remote), **Dice**, and **Y Combinator – Work at a
  Startup** all offer email alerts. Add the 2-3 that fit.

Tip: keep each alert tight (role + remote) so the scout scores signal, not noise.

## B. (OPTIONAL) Create the label + filter
The scout now searches Gmail by alert *sender* directly, so this filter is no
longer required — it just keeps your inbox tidy. Skip it if you like. (Note: the
Gmail connector is currently read-only, so the scout cannot label threads
itself; dedup is handled in the JobHQ database instead.)
1. Gmail → Settings (gear) → **See all settings** → **Filters and Blocked
   Addresses** → **Create a new filter**.
2. In **Has the words**, paste a matcher for the senders you enabled, e.g.:
   `from:(jobalerts-noreply@linkedin.com OR alert@indeed.com OR notifications@wellfound.com OR mail@builtin.com OR alerts@dice.com OR work@ycombinator.com)`
3. **Create filter** → check **Apply the label** → **New label…** → name it
   exactly **`Job-Alerts`** → **Create filter**.
4. Also check **Never send it to Spam** so alerts don't get lost.

That exact label name (`Job-Alerts`) is what the scout searches for. The scout
creates its own `Job-Scouted` label automatically to mark what it has read.

## C. Verify
After a day or two, confirm a few emails have landed under the `Job-Alerts`
label. Then run the scout (see README) and watch tickets appear on the board.
