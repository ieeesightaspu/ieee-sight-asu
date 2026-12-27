# About us
# Mobile Optimization
# increase speed of animation

## Apps Script backend guidance

The deployed Apps Script endpoint must implement these contracts for the attendance and issue panels:

- Require and validate `passcode` for every `admin_*` action, including `admin_checkin`, `admin_resolve_issue`, and `admin_list`.
- For `admin_checkin`, deduplicate the `(event_id, ieee_id)` pair in `Attendance`. Protect the duplicate lookup and append with `LockService` so simultaneous scans cannot create duplicate rows. Return an explicit `already_checked_in` result for duplicates.
- Return recent attendance rows and issue reports as `attendance` and `issues` arrays from `admin_list`. Attendance rows should include `event_id`, `ieee_id`, `timestamp`, and `source`; issue rows should include a stable `issue_id`, member ID, issue type, details, timestamp, and status.
- For `report_issue`, append a unique `issue_id`, member ID, issue type, details, page URL, and timestamp to `Issues` with `status: 'Open'`. `admin_resolve_issue` must validate the officer passcode and mark the matching issue `Resolved`.