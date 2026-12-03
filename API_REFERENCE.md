# Money Logger — API Reference

Reference for the React frontend. Every example response here was captured
from the running backend. Long arrays are shortened with `"…"` and JWTs with
`<jwt>`.

- **Backend:** Django 5 + Django REST Framework, JWT auth (SimpleJWT)
- **More detail per app:** `docs/api/*.md`. What changed recently: `docs/api/CHANGELOG.md`

## Contents

1. [Basics](#1-basics): base URL, auth, data formats, idempotent creates, pagination, errors, rate limits
2. [Which endpoint for which screen](#2-which-endpoint-for-which-screen)
3. [Enums](#3-enums)
4. [Auth](#4-auth)
5. [Profile](#5-profile)
6. [Dashboard & analytics](#6-dashboard--analytics)
7. [Transactions](#7-transactions)
8. [What-If mode](#8-what-if-mode)
9. [Budgets](#9-budgets)
10. [Savings](#10-savings)
11. [Notes](#11-notes)
12. [Export](#12-export)
13. [Admin: trash, overview and users](#13-admin-trash-overview-and-users)
14. [Endpoints to avoid](#14-endpoints-to-avoid)

---

## 1. Basics

### Base URL

| Environment | Base URL |
|---|---|
| Production | `https://money-logger.mantiz.digital` |
| Local | `http://localhost:8000` |

Paths below are relative to the base URL and **always end with a trailing slash** (`/api/stats/`, not `/api/stats`).

**CORS:** in production, only listed origins are allowed. Ask the backend owner
to add your app's origin to `FRONTEND_ORIGINS`. Local development allows all origins.

### Authentication

Send the access token on every request except the public auth endpoints:

```
Authorization: Bearer <access_token>
```

| Token | Lifetime (default) | Use |
|---|---|---|
| `access` | 15 minutes | `Authorization` header |
| `refresh` | 1 day | `POST /accounts/api/token/refresh/` for a new access token; `POST /accounts/api/logout/` to revoke |

- The refresh endpoint returns a new **access** token only. The refresh token is
  not rotated, so after a day the user must log in again.
- **Don't send cookies** (`credentials: "omit"`, axios `withCredentials: false`).
  Login also creates a Django session cookie for the old server-rendered pages.
  If the browser sends it back without a Bearer header, DRF switches to session
  auth and rejects writes with a CSRF error.
- On a `401` with `"code": "token_not_valid"`, refresh once and retry the
  request. If the refresh also fails, send the user to the login screen.

```js
// axios setup
const api = axios.create({ baseURL: API_URL, withCredentials: false });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("access");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(undefined, async (error) => {
  const original = error.config;
  if (error.response?.status === 401 && !original._retried && localStorage.getItem("refresh")) {
    original._retried = true;
    try {
      const { data } = await axios.post(`${API_URL}/accounts/api/token/refresh/`, {
        refresh: localStorage.getItem("refresh"),
      });
      localStorage.setItem("access", data.access);
      return api(original);
    } catch {
      localStorage.clear();
      window.location.assign("/login");
    }
  }
  return Promise.reject(error);
});
```

### Data formats

| Kind | Format | Example | Notes |
|---|---|---|---|
| Money in records | **string** with 2 decimals | `"1200.50"` | Model fields (transactions, budgets, goals). Parse with `Number()` |
| Money in computed stats | number, exact to 2 decimals | `36700.5` | Balances, analytics, survival, budgets, savings stats |
| Money you send | number or string | `1200.5` or `"1200.50"` | Must be > 0 |
| Date | `YYYY-MM-DD` | `"2026-10-04"` | |
| Timestamp | ISO 8601, UTC | `"2026-10-04T06:21:43.971476Z"` | |
| IDs | integer | `42` | |
| `client_id` | UUID string | `"3f1c…-…"` | Optional, on four create endpoints. See [Idempotent creates](#idempotent-creates-offline-sync) |

Some dashboard fields are strings and some are numbers. For example, `/api/stats/` returns
`total_income: "50000.00"` but `upi_balance: 36700.0`. Wrap money values in `Number()` before doing maths.

**Money is exact to the paisa.** Stored amounts are 2-decimal strings. Computed
values are JSON numbers with at most 2 decimals: balances, sums, chart series,
budget spent/remaining, savings stats, and also averages and projections such as
`avg_daily_spend`. The server adds them up in decimal arithmetic, so ₹0.10 + ₹0.20
is `0.3`, never `0.30000000000000004`. Nothing is rounded to whole rupees. Only
derived values that really have more decimals, such as an average of ₹100 over 3
days, are rounded half-up to 2 decimals (`33.33`). A balance of exactly `0.15` can
be spent with an expense of `0.15`.

Messages such as `warning_message` and `insights[].message` are ready to show
as-is. They contain emoji and the `₹` sign.

### Idempotent creates (offline sync)

Four create endpoints accept an optional **`client_id`**: a UUID the app
generates once per entry (`crypto.randomUUID()`) and sends again on every retry:

| Endpoint | Creates |
|---|---|
| `POST /ledger/api/transactions/` | transaction (or a What-If simulation) |
| `POST /savings/api/goals/<id>/add/` | savings deposit |
| `POST /savings/api/goals/<id>/withdraw/` | savings withdrawal |
| `POST /notes/api/notes/` | note |

If the user already has an entry with that `client_id`, nothing new is created. The
response is **200** (not 201) with the same body a successful create returns, built
from the stored entry. Balance checks are skipped, so a replay can't fail with
"Insufficient balance" because of the entry itself.

- Use it to replay an offline queue, or to retry a request that timed out: the
  server may already have saved it.
- It also covers entries deleted since then. A replay of a deleted entry returns it
  (`is_active: false` for transactions and notes) and does **not** bring it back.
  For a savings add/withdraw, `goal` shows the goal as it is now.
- If a What-If simulation was confirmed, a replay returns the real transaction
  that replaced it. Simulations cleared by turning What-If mode off are gone, so a
  replay of one creates the entry again.
- A `client_id` is unique **per user**. Two users can send the same UUID.
- If it isn't a valid UUID, you get **400** `{"client_id": ["Must be a valid UUID."]}`.
- Without `client_id`, nothing changes: each request creates a new entry.
- Stored entries return their `client_id` (or `null`) in transaction, What-If,
  savings-entry and note objects. It is read-only and can't be changed later.

### Pagination

There are three styles. Check the section for each endpoint.

| Style | Shape | Used by |
|---|---|---|
| **A** page-number | `{results, page, total_pages, total_count, has_next, has_previous}` | Ledger transactions, activity log, notes |
| **B** dashboard | `{transactions, page, total_pages, total_count, has_next, has_previous}` | `GET /api/transactions/` (fixed 10 per page) |
| **C** DRF default | `{count, next, previous, results}` | Savings goal transactions |

Style A accepts `?page=` (1-based) and `?page_size=` (max 100). An
out-of-range `page` returns the last page instead of an error.

### Errors

Always branch on the **HTTP status**. The body has one of these shapes:

| Shape | When | Example |
|---|---|---|
| `{"error": "..."}` | Business rule failed | `{"error": "Insufficient Hand Cash balance. Available: ₹0.00"}` |
| `{"field": ["..."]}` | Validation (body or query param) | `{"category": ["This field is required."]}` |
| `{"detail": "...", "code": "..."}` | Auth, 404, throttling, permissions | `{"detail": "No Transaction matches the given query."}` |

Some `error` responses also carry a machine-readable `code` (for example
`already_verified` or `email_not_verified`) or extra data (`retry_after`).

```js
// One message from any error body
function errorMessage(err) {
  const d = err.response?.data;
  if (!d) return "Network error. Please try again.";
  if (typeof d.error === "string") return d.error;
  if (typeof d.detail === "string") return d.detail;
  const first = Object.values(d)[0];
  return Array.isArray(first) ? first[0] : String(first);
}
```

| Status | Meaning |
|---|---|
| 400 | Validation or business-rule error |
| 401 | Missing, invalid or expired token: `{"detail": "Authentication credentials were not provided."}` |
| 403 | Forbidden (non-admin on admin endpoints; unverified login) |
| 404 | Not found, **or the record belongs to another user** |
| 409 | Duplicate (budget already exists, email taken) |
| 429 | Rate limited: `{"detail": "Request was throttled. Expected available in 42 seconds."}` (also sets a `Retry-After` header) |
| 503 | Feature not configured on the server (Google sign-in) |

### Rate limits

These limits apply per IP address and only to the unauthenticated auth endpoints:

| Endpoints | Default limit |
|---|---|
| signup, login, google, forgot-password | 20 / minute |
| verify-otp, resend-otp, change-password, profile/verify-email | 10 / minute |

Separately, each emailed code allows **5 wrong attempts** before it stops
working, and a new code can be requested only **once every 60 seconds**.

### Deleting records

`DELETE` is a soft delete: the record disappears from every list, and an admin
can restore it from the trash. Deleting returns `200` with a small body. It
never returns `204`.

---

## 2. Which endpoint for which screen

| Screen | Load | Actions |
|---|---|---|
| Login | — | `POST /accounts/api/login/`, `POST /accounts/api/google/` |
| Sign up → verify email | — | `POST /accounts/api/signup/` → `POST /accounts/api/verify-otp/` (+ `resend-otp`) |
| Forgot password | — | `POST /accounts/api/forgot-password/` → `POST /accounts/api/change-password/` |
| Dashboard | `GET /api/stats/`, `GET /api/transactions/`, `GET /api/filters/` | pin, delete, confirm What-If |
| Add / edit transaction | `GET /ledger/api/categories/`, `GET /ledger/api/balances/` | `POST` / `PATCH /ledger/api/transactions/` |
| Switch money (UPI ↔ cash) | `GET /ledger/api/balances/` | `POST /ledger/api/transactions/` with `SWITCH` |
| Analytics | `GET /api/analytics/?month=&year=` | |
| Survival | `GET /api/survival/` (optional date range) | |
| Budgets | `GET /api/budgets/?month=&year=` | create `POST /api/budgets/create/`, edit or delete `/api/budgets/<id>/` |
| Savings home | `GET /savings/api/stats/`, `GET /savings/api/goals/` | create goal |
| Goal detail | `GET /savings/api/goals/<id>/`, `.../transactions/` | add, withdraw, edit or delete entries |
| Savings analytics | `GET /savings/api/analytics/` | |
| Notes | `GET /notes/api/notes/` | CRUD, pin, archive |
| Activity log | `GET /ledger/api/activity-log/` | |
| Profile | `GET /accounts/api/profile/` | update, change password, change email, logout |
| What-If toggle (navbar) | `GET /ledger/api/whatif/toggle/` | `POST /ledger/api/whatif/toggle/` |
| Export | — | `GET /api/export/` (Excel) or `GET /ledger/api/export/` (CSV zip) |

---

## 3. Enums

| Field | Values |
|---|---|
| `transaction_type` | `INCOME`, `EXPENSE`, `SWITCH`, `SAVING` (`SAVING` only appears on legacy rows; don't create it) |
| `money_type` / savings `source` | `UPI CASH`, `HAND CASH` (with a space) |
| `switch_direction` | `UPI_TO_HAND`, `HAND_TO_UPI` (only for `SWITCH`; otherwise `null`) |
| Default categories | `Food`, `Snacks`, `Salary`, `Family`, `Friend`, `Rent`, `Travels`, `Home Things`, `Loan`, `Purchasing`, `Cashback`, `Others`. Custom strings (max 50 chars) are allowed too |
| Budget `period` | `MONTHLY`, `YEARLY` |
| Budget status (computed) | `safe`, `warning` (≥ `alert_threshold` %), `danger` (over budget) |
| Saving goal `status` | `ACTIVE`, `COMPLETED`, `PAUSED`. `COMPLETED` is set automatically when `current_amount >= target_amount`, and cleared again if the amount drops below the target |
| Saving transaction type | `ADD`, `WITHDRAW` |
| Note `color` | `blue`, `purple`, `green`, `yellow`, `red`, `pink` |
| Note `category` | `important`, `goals`, `reminder`, `ideas`, `archived` |
| Note `priority` | `high`, `med`, `low` |
| Activity log `action` | `EDIT`, `DELETE` |
| Insight `type` | `success`, `info`, `warning`, `danger` |

---

## 4. Auth

All endpoints in this section are public (no token).

### Sign up

`POST /accounts/api/signup/`

```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "confirm_password": "SecurePass123!"
}
```

**201**:
```json
{ "message": "Account created. Please verify your email.", "user_id": 1, "email": "john@example.com" }
```
The account stays inactive until the email is verified, and a 6-digit code is
emailed to the user. Keep `user_id` for the verify step.

**400** returns field errors. Password rules: at least 8 characters, not too
common, not all digits, and not too similar to the username or email.
```json
{
  "username": ["A user with that username already exists."],
  "email": ["user with this email address already exists."],
  "password": ["This password is too short. It must contain at least 8 characters."]
}
```

### Verify email

`POST /accounts/api/verify-otp/`

```json
{ "user_id": 1, "otp": "482917" }
```

**200**: the user is now logged in.
```json
{
  "message": "Email verified successfully.",
  "tokens": { "refresh": "<jwt>", "access": "<jwt>" },
  "user": { "id": 1, "username": "johndoe", "email": "john@example.com" }
}
```

> The tokens are nested under `tokens` here. Login returns `access` and `refresh` at the top level.

| Status | Body |
|---|---|
| 400 | `{"error": "Incorrect code. Please check and try again."}` |
| 400 | `{"error": "This code has expired. Please request a new one."}` (codes last 10 minutes) |
| 400 | `{"error": "Too many incorrect attempts. Please request a new code."}` |
| 400 | `{"error": "Account already verified. Please sign in.", "code": "already_verified"}` → go to login |
| 404 | `{"error": "Account not found."}` |

### Resend code

`POST /accounts/api/resend-otp/`

```json
{ "user_id": 1 }
```
In the forgot-password flow, send `{ "email": "john@example.com" }` instead.

**200**: `{"message": "A new verification code has been sent."}`. With `email`,
the message is always `"If an account exists for that email, a new code has been sent."`

**429** (only with `user_id`): `{"error": "Please wait 57s before requesting a new code.", "retry_after": 57}`.
Use `retry_after` to drive a countdown.

### Login

`POST /accounts/api/login/`

```json
{ "email": "john@example.com", "password": "SecurePass123!" }
```
The `email` field also accepts a **username**.

**200**:
```json
{
  "refresh": "<jwt>",
  "access": "<jwt>",
  "user": { "id": 1, "username": "johndoe", "email": "john@example.com" }
}
```

| Status | Body | Action |
|---|---|---|
| 401 | `{"detail": "No active account found with the given credentials", "code": "no_active_account"}` | Wrong email or password |
| 403 | `{"detail": "Please verify your email before signing in.", "code": "email_not_verified", "user_id": 1, "email": "john@example.com"}` | Send to the verify screen and call resend-otp with `user_id` |
| 400 | `{"error": "Please complete the captcha."}` | Only when the server enforces reCAPTCHA |

**reCAPTCHA:** if the backend has `RECAPTCHA_ENFORCE` on, send the token as
`"recaptcha_token"` (or `"g-recaptcha-response"`) with **signup, login and
forgot-password**. Ask the backend owner whether it's on and for the site key.

### Google sign-in

`POST /accounts/api/google/`

Get a Google **ID token** with Google Identity Services (the `credential` from
the One Tap / Sign-In button callback), then send it:
```json
{ "id_token": "<google id token>" }
```

**200** (the shape matches verify-otp, with `tokens` nested):
```json
{
  "message": "Google sign-in successful.",
  "tokens": { "refresh": "<jwt>", "access": "<jwt>" },
  "user": { "id": 7, "username": "John_Doe", "email": "john@gmail.com" }
}
```
An existing account with the same email is linked automatically. New Google
users have no password; they can set one with Forgot password.

| Status | Meaning |
|---|---|
| 401 | Invalid or expired token, **or the token was issued to a different Google client ID**. Your app's client ID must be in the server's `GOOGLE_CLIENT_IDS` |
| 400 | Google email not verified, or no email |
| 503 | `{"error": "Google sign-in is not configured."}` |

### Refresh access token

`POST /accounts/api/token/refresh/`

```json
{ "refresh": "<jwt>" }
```
**200**: `{"access": "<jwt>"}`
**401**: `{"detail": "Token is blacklisted", "code": "token_not_valid"}` (after logout) or an expired token.

### Logout

`POST /accounts/api/logout/` (token optional)

```json
{ "refresh": "<jwt>" }
```
**205**: `{"message": "Logged out successfully."}`. The refresh token is
revoked. Delete both tokens on the client.

### Forgot password

**Step 1:** `POST /accounts/api/forgot-password/`
```json
{ "email": "john@example.com" }
```
**200** (the same response whether or not the account exists):
```json
{ "message": "If an account exists for that email, a verification code has been sent.", "email": "john@example.com" }
```

**Step 2:** `POST /accounts/api/change-password/`
```json
{
  "email": "john@example.com",
  "otp": "482917",
  "new_password": "NewSecurePass456!",
  "confirm_password": "NewSecurePass456!"
}
```
**200**: `{"message": "Password has been reset successfully."}`. Then send the user to login.
**400**: a wrong, expired or exhausted code (`{"error": "..."}`), a password mismatch, or a weak password (`{"new_password": [...]}`).

For "resend code" on this screen, use `POST /accounts/api/resend-otp/` with `{ "email": ... }`.

---

## 5. Profile

All endpoints in this section require a token.

### Get profile

`GET /accounts/api/profile/`

```json
{
  "user": {
    "id": 1, "username": "johndoe", "email": "john@example.com",
    "mobile_number": null, "is_email_verified": true
  },
  "stats": {
    "has_data": true, "tx_count": 3,
    "total_income": 50000.0, "total_expense": 13300.5,
    "avg_month_income": 50000.0, "avg_month_expense": 13300.5, "avg_day_expense": 13300.5,
    "highest_day_amount": 13300.5, "highest_day_date": "2026-10-04",
    "lowest_day_amount": 13300.5, "lowest_day_date": "2026-10-04",
    "top_category": "Purchasing", "top_category_amount": 12000.0,
    "top_categories": [{ "category": "Purchasing", "amount": 12000.0 }, { "category": "Food", "amount": 1300.5 }]
  }
}
```
Stats are numbers exact to the paisa (up to 2 decimals, never rounded to whole rupees) and cover up to 5 `top_categories`.

### Update profile

`PATCH /accounts/api/profile/` (or `PUT`). `username` can't be changed.

```json
{ "mobile_number": "+91 98765 43210" }
```
**200**: `{"message": "Profile updated successfully.", "user": {...}}`

**Changing email** is a two-step process:

1. `PATCH /accounts/api/profile/` with `{ "email": "john.new@example.com" }`.
   **200**: `{"message": "Verification code sent to new email.", "email_change_target": "john.new@example.com"}`.
   The email isn't changed yet.
2. `POST /accounts/api/profile/verify-email/` with `{ "otp": "482917" }`.
   **200**:
   ```json
   {
     "message": "Email verified and updated successfully.",
     "user": { "id": 1, "username": "johndoe", "email": "john.new@example.com", "is_email_verified": true }
   }
   ```
   It returns **400** for a wrong code and **409** if the email was taken in the meantime.

### Change password (logged in)

`POST /accounts/api/profile/change-password/`

```json
{ "old_password": "SecurePass123!", "new_password": "AnotherPass789!", "confirm_password": "AnotherPass789!" }
```
**200**: `{"message": "Password changed successfully."}`
**400**: `{"error": "Current password is incorrect."}` or field errors.

---

## 6. Dashboard & analytics

All endpoints in this section require a token. **When What-If mode is on**, every number here includes the
simulated transactions, and the responses contain `"whatif": true`.

### Stats (dashboard cards)

`GET /api/stats/`

```json
{
  "total_income": "50000.00",
  "total_expense": "13300.00",
  "balance": "36700.00",
  "balance_without_savings": "36700.00",
  "total_saved": "0.00",
  "spendable_balance": 36700.0,
  "savings_rate": 73.4,
  "is_healthy": true,
  "upi_balance": 36700.0,
  "hand_balance": 0.0,
  "warning_message": "⚠️ You spent ₹13300 today — 300% above your daily average of ₹3325",
  "whatif": false,
  "expense_mtd": "13300.00",
  "today_expense": 13300.0,
  "avg_daily": 3325.0,
  "projected_end": -53075.0,
  "survive": false,
  "health": 55,
  "days_until_broke": 12,
  "broke_date": "2026-10-16"
}
```
- `spendable_balance` = `upi_balance` + `hand_balance`. This is the money
  available after savings are set aside.
- `warning_message` is `""` when there's nothing to warn about.
- `days_until_broke` and `broke_date` are `null` when the user is on track.

### Recent transactions (dashboard table)

`GET /api/transactions/`. Pagination style **B**, 10 per page.

| Query param | Notes |
|---|---|
| `page` | 1-based |
| `start_date`, `end_date` | `YYYY-MM-DD` (invalid values are ignored) |
| `category` | substring match |
| `transaction_type` | `INCOME` / `EXPENSE` / `SWITCH` / `SAVING` (`SAVING` = savings add/withdraw) |
| `money_type` | `UPI CASH` / `HAND CASH` |
| `search` | matches description, category, type, money type, an exact amount, or a `YYYY-MM-DD` date |

```json
{
  "transactions": [
    {
      "id": 2, "date": "2026-10-04", "transaction_type": "EXPENSE", "category": "Food",
      "amount": "1300.00", "money_type": "UPI CASH", "description": "Groceries + milk",
      "switch_direction": null, "is_pinned": true, "is_whatif": false,
      "savings_goal_id": null, "savings_action": null
    }
  ],
  "page": 1, "total_pages": 1, "total_count": 3, "has_next": false, "has_previous": false
}
```

This list **mixes three kinds of rows**. Choose the action by row type:

| Row | How to recognise it | Edit | Delete |
|---|---|---|---|
| Ledger transaction | `savings_action === null && !is_whatif` | `PATCH /ledger/api/transactions/<id>/` | `DELETE /ledger/api/transactions/<id>/` |
| Savings add/withdraw | `savings_action` is `"ADD"` or `"WITHDRAW"` (`transaction_type: "SAVING"`, category `"Savings: <goal>"`) | `PATCH /savings/api/transactions/<id>/` | `DELETE /savings/api/transactions/<id>/` |
| What-If (simulated) | `is_whatif === true` | `PATCH /ledger/api/whatif/<id>/` | `DELETE /ledger/api/whatif/<id>/` (or confirm it) |

IDs are only unique within their kind. The same `id` can appear on a ledger
row and on a savings row.

Rows are ordered with pinned first, then What-If, then newest date first.

### Filter options

`GET /api/filters/`

```json
{
  "categories": ["Food", "Purchasing", "Salary"],
  "transaction_types": [["INCOME", "Income"], ["EXPENSE", "Expense"], ["SWITCH", "Switch"], ["SAVING", "Saving"]],
  "money_types": [["UPI CASH", "UPI Cash"], ["HAND CASH", "Hand Cash"]]
}
```
`categories` lists only the categories the user has actually used. Each type entry is a `[value, label]` pair.

### Analytics

`GET /api/analytics/?month=10&year=2026`. Both parameters are optional and
default to the current month. `month` must be 1–12, otherwise you get a 400.

```json
{
  "total_income": "50000.00", "total_expense": "13300.00", "balance": "36700.00", "total_transactions": 3,
  "month_income": "50000.00", "month_expense": "13300.00", "month_balance": "36700.00", "month_transaction_count": 3,
  "category_expense": [{ "category": "Purchasing", "total": 12000.0 }, { "category": "Food", "total": 1300.0 }],
  "category_income": [{ "category": "Salary", "total": 50000.0 }],
  "selected_month": 10, "selected_year": 2026, "month_name": "October",
  "prev_month": 9, "prev_year": 2026, "next_month": 11, "next_year": 2026,
  "daily_labels": ["1", "2", "3", "…"],
  "daily_income": [0.0, 0.0, 0.0, "…"],
  "daily_expense": [0.0, 0.0, 0.0, "…"],
  "month_labels": ["January", "February", "March", "…"],
  "yearly_income": [0.0, 0.0, 0.0, "…"],
  "yearly_expense": [0.0, 0.0, 0.0, "…"],
  "warning_message": "⚠️ You spent ₹13300 today — 300% above your daily average of ₹3325",
  "whatif": false
}
```
- The `daily_*` arrays have one entry per day of the selected month, aligned with `daily_labels`.
- The `yearly_*` arrays have 12 entries, one per month of `selected_year`.
- Use `prev_*` and `next_*` for the month navigation arrows.

### Survival

`GET /api/survival/`. By default this covers the current month. For a custom
period, pass both `start_date` and `end_date` (`YYYY-MM-DD`, start before end).
Otherwise the current month is used.

```json
{
  "income_mtd": "50000.00", "expense_mtd": "13300.00", "net_mtd": "36700.00",
  "upi_balance": 36700.0, "hand_balance": 0.0,
  "available_funds": 36700.0, "spendable_balance": 36700.0, "total_saved": "0.00",
  "avg_daily_spend": 3325.0, "projected_remaining_spend": 89775.0, "projected_end_balance": -53075.0,
  "survive": false, "days_left": 27, "days_passed": 4, "days_in_month": 31,
  "days_until_broke": 12, "broke_date": "2026-10-16",
  "health_score": 55, "health_status": "Caution ⚠️", "health_color": "#f39c12",
  "warning_message": "⚠️ You spent ₹13300 today — 300% above your daily average of ₹3325",
  "insights": [
    { "type": "warning", "message": "You are overspending by 300%! Reduce daily spending to ₹3325." },
    { "type": "danger", "message": "⚠️ You will run out of money in 12 days if you continue at this rate!" },
    { "type": "warning", "message": "Today's spending (₹13300) exceeds your safe limit!" }
  ],
  "today_expense": 13300.0, "spending_difference": 9975.0, "remaining_budget": 0.0,
  "week_data": [
    { "day": "Thu", "date": "10/01", "full_date": "2026-10-01", "expense": 0, "income": 0, "is_today": false },
    "…"
  ],
  "week_total_expense": 13300.0, "week_total_income": 50000.0,
  "whatif": false, "start_date": null, "end_date": null
}
```
- With a custom range, `days_in_month` is the number of days in that range,
  and `start_date` / `end_date` echo back the range that was used.
- `week_data` covers the current Monday–Sunday week. Days outside the
  month or range are left out, so it can have fewer than 7 entries.
- `insights` has at most 3 items.
- `health_score` thresholds: 80 or more is Healthy, 50 or more is Caution, below 50 is Risk.

---

## 7. Transactions

All endpoints in this section require a token. Use these for ledger CRUD. The dashboard table above is read-only.

### Transaction object

```json
{
  "id": 2,
  "transaction_type": "EXPENSE",
  "money_type": "UPI CASH",
  "switch_direction": null,
  "amount": "1300.00",
  "category": "Food",
  "description": "Groceries + milk",
  "date": "2026-10-04",
  "created_at": "2026-10-04T06:21:43.978475Z",
  "is_active": true,
  "is_pinned": true,
  "savings_goal_id": null,
  "client_id": "3f1c2a9e-8d4b-4c7a-9a51-0e6f2b7d5c11"
}
```

### List

`GET /ledger/api/transactions/`. Pagination style **A** (default 20 per page).

Query parameters: `page`, `page_size`, `start_date`, `end_date` (invalid dates return 400), `category`
(substring), `transaction_type`, `money_type`, `search` (description or category).

Unlike the dashboard table, this list **excludes savings add/withdraw rows**.
Every row has `is_whatif`, and the response has a top-level `whatif` flag.

```json
{
  "results": [{ "id": 2, "…": "…", "is_whatif": false }],
  "page": 1, "total_pages": 2, "total_count": 3, "has_next": true, "has_previous": false,
  "whatif": false
}
```

### Create

`POST /ledger/api/transactions/`

```json
{
  "transaction_type": "EXPENSE",
  "money_type": "UPI CASH",
  "amount": 1200.50,
  "category": "Food",
  "description": "Groceries",
  "date": "2026-10-04"
}
```

**Money transfer between UPI and cash:**
```json
{ "transaction_type": "SWITCH", "switch_direction": "UPI_TO_HAND", "amount": 3000, "date": "2026-10-04" }
```
`category` is optional for `SWITCH` and is always saved as `"Money Transfer"`.

| Field | Required | Notes |
|---|---|---|
| `transaction_type` | yes | `INCOME` / `EXPENSE` / `SWITCH` |
| `amount` | yes | > 0, up to 2 decimals |
| `date` | yes | `YYYY-MM-DD` (past and future dates are allowed) |
| `category` | yes, except `SWITCH` | max 50 chars |
| `money_type` | no | Default `HAND CASH` (ignored for `SWITCH`) |
| `switch_direction` | `SWITCH` only | |
| `description` | no | max 200 chars |
| `client_id` | no | UUID for safe retries. See [Idempotent creates](#idempotent-creates-offline-sync) |

**201** returns the transaction object. In What-If mode it returns a different shape, and nothing real is saved:
```json
{ "message": "What-If transaction created.", "whatif": true, "transaction": { "id": 1, "…": "…" } }
```

**200** (replay): if `client_id` matches an entry you already created, you get that
entry back in the same shape and nothing is created or re-checked. That is the
transaction object, or the What-If shape above if the entry is still a simulation.

**400 errors:**
- `{"error": "Insufficient UPI balance. Available: ₹48700.00"}`. An expense
  or transfer can't exceed the balance of the account it spends from. Income
  is never blocked. Show `GET /ledger/api/balances/` next to the amount field.
- `{"switch_direction": ["Switch direction is required for SWITCH transactions."]}`
- `{"category": ["This field is required."]}`

### Get / update / delete

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/ledger/api/transactions/<id>/` | — | Transaction |
| PATCH | `/ledger/api/transactions/<id>/` | any subset of the create fields, plus `is_pinned` | Transaction |
| PUT | `/ledger/api/transactions/<id>/` | all required fields | Transaction |
| DELETE | `/ledger/api/transactions/<id>/` | — | `{"success": true, "message": "Transaction deleted."}` |

- Edits are **re-checked against the balance** when the amount, type, account
  or direction changes. The limit is the balance *without* this transaction:
  `GET /ledger/api/balances/?exclude_transaction=<id>`. Changing only the
  description or date always works.
- Edits and deletes are recorded in the activity log.

### Pin

`POST /ledger/api/transactions/<id>/toggle-pin/` returns `{"success": true, "is_pinned": true}`.

### Balances

`GET /ledger/api/balances/`

```json
{ "upi_balance": 48700.0, "hand_balance": 0.0, "whatif": false }
```
On an edit form, add `?exclude_transaction=<id>` to get the balance that the
edited amount may use.

### Categories (for form dropdowns)

`GET /ledger/api/categories/`

```json
{
  "categories": ["Food", "Snacks", "Salary", "Family", "Friend", "Rent", "Travels", "Home Things", "Loan", "Purchasing", "Cashback", "Others"],
  "default_categories": ["Food", "Snacks", "Salary", "…"],
  "used_categories": ["Food", "Salary"]
}
```
`categories` lists the defaults first, followed by any custom categories the user has used.

### Activity log

`GET /ledger/api/activity-log/`. Pagination style **A** (default 50 per page), newest first.
Optional `?action=EDIT` or `?action=DELETE` filters the list. The response also has
`"counts": {"all": 5, "edit": 3, "delete": 2}` (always for everything, whatever the filter).

```json
{
  "results": [
    {
      "id": 1, "action": "EDIT", "transaction_type": "EXPENSE", "amount": "1300.00",
      "category": "Food", "description": "Groceries + milk", "date": "2026-10-04",
      "money_type": "UPI CASH",
      "changes": "amount: 1200.50 → 1300.00; description: Groceries → Groceries + milk",
      "timestamp": "2026-10-04T06:21:43.994074Z", "user": 1
    },
    {
      "id": 2, "action": "DELETE", "transaction_type": "EXPENSE", "amount": "250.00",
      "category": "Snacks", "description": "", "date": "2026-10-03", "money_type": "HAND CASH",
      "changes": "", "timestamp": "2026-10-04T06:21:43.998716Z", "user": 1
    }
  ],
  "page": 1, "total_pages": 1, "total_count": 2, "has_next": false, "has_previous": false
}
```
Each entry stores the transaction's values *after* the edit (or at the moment
it was deleted). `changes` is a human-readable `field: old → new; …` summary.

---

## 8. What-If mode

What-If mode lets the user try out spending without saving it. While the mode
is on:

- new transactions are created as **simulated**,
- every balance and statistic includes those simulations.

The setting is stored on the user account, so it is the same on every device.

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/ledger/api/whatif/toggle/` | — | `{"whatif": false}` |
| POST | `/ledger/api/whatif/toggle/` | `{"enabled": true}` / `{"enabled": false}` / empty to flip | `{"whatif": true, "message": "What-If mode enabled."}` |
| GET | `/ledger/api/whatif/` | — | Array of simulated transactions (not paginated) |
| DELETE | `/ledger/api/whatif/` | — | `{"message": "What-If transactions cleared.", "whatif": false}`. Deletes all simulations and turns the mode off |
| GET | `/ledger/api/whatif/<id>/` | — | Simulated transaction |
| PATCH | `/ledger/api/whatif/<id>/` | any create fields | Simulated transaction (re-checked against the What-If balance) |
| DELETE | `/ledger/api/whatif/<id>/` | — | `{"success": true}` |
| POST | `/ledger/api/whatif/<id>/confirm/` | — | Saves it as a real transaction (checked against **real** balances) |

**Turning the mode off deletes all simulated transactions.** Warn the user
before doing that.

Simulated transaction object:
```json
{
  "id": 1, "transaction_type": "EXPENSE", "money_type": "UPI CASH", "switch_direction": null,
  "amount": "15000.00", "category": "Purchasing", "description": "New phone?",
  "date": "2026-10-04", "created_at": "2026-10-04T06:21:44.025355Z", "client_id": null
}
```

Confirm response:
```json
{ "success": true, "message": "What-If transaction confirmed and saved.", "transaction": { "id": 4, "…": "…" } }
```

---

## 9. Budgets

All endpoints in this section require a token. A budget belongs to one category, month and year. "Spent" means
expenses minus income in that category for that month.

### Budget page

`GET /api/budgets/?month=10&year=2026`. Both parameters are optional and default to the current month.

```json
{
  "budget_data": [
    {
      "id": 1, "category": "Food", "amount": 8000.0, "spent": 1300.0, "remaining": 6700.0,
      "percentage": 16.25, "status": "safe", "alert_threshold": 90,
      "period": "MONTHLY", "month": 10, "year": 2026
    }
  ],
  "total_budget": 11000.0, "total_spent": 1300.0, "total_remaining": 9700.0, "total_percentage": 11.82,
  "selected_month": 10, "selected_year": 2026, "month_name": "October",
  "prev_month": 9, "prev_year": 2026, "prev_month_name": "September",
  "next_month": 11, "next_year": 2026, "next_month_name": "November",
  "current_month": 10, "current_year": 2026, "is_current_period": true,
  "whatif": false
}
```
`remaining` is negative when the budget is exceeded, and `status` is then `"danger"`.

### Create

`POST /api/budgets/create/`

```json
{ "category": "Travels", "amount": 3000, "month": 10, "year": 2026, "alert_threshold": 75, "period": "MONTHLY" }
```
| Field | Rules |
|---|---|
| `category` | required, max 50 chars |
| `amount` | required, > 0 |
| `month` | 1–12 |
| `year` | 2000–2100 |
| `alert_threshold` | 0–100, default 80 |
| `period` | `MONTHLY` (default) / `YEARLY` |

| Status | Body |
|---|---|
| 201 | `{"message": "Budget created.", "id": 2}` |
| 200 | `{"message": "Budget reactivated.", "id": 2}`. A previously deleted budget for the same category and period came back with the new values |
| 409 | `{"error": "Budget for Food already exists for this period."}` |

### Get / update / delete

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/api/budgets/<id>/` | — | Budget object (below) |
| PUT / PATCH | `/api/budgets/<id>/` | `{"amount": 3500, "alert_threshold": 70}` (either field) | `{"success": true, "message": "Budget for Travels updated.", "budget": {…}}` |
| DELETE | `/api/budgets/<id>/` | — | `{"success": true, "message": "Budget for Travels deleted."}` |

Only `amount` and `alert_threshold` can be changed. To move a budget to a
different category or month, delete it and create a new one.

Budget object:
```json
{
  "id": 2, "category": "Travels", "amount": "3500.00", "period": "MONTHLY", "month": 10, "year": 2026,
  "alert_threshold": 70, "is_active": true,
  "created_at": "2026-10-04T06:21:44.141356Z", "updated_at": "2026-10-04T06:21:44.150357Z",
  "spent": 0, "remaining": 3500.0, "percentage_used": 0.0
}
```

---

## 10. Savings

All endpoints in this section require a token.

**How savings affect balances:**
- **Add** moves money from UPI or cash into a goal, so it leaves the
  spendable balance. It can't exceed that account's balance.
- **Withdraw without `spent_on`** returns the money to the chosen account.
- **Withdraw with `spent_on`** (for example `"Medical"`) means the money was spent
  directly from savings, so it does not come back to the balance.
- **Deleting a goal** deletes its entries, and the money it held returns to the
  spendable balance.

### Goal object

```json
{
  "id": 1, "title": "New Laptop", "icon": "💻",
  "target_amount": "60000.00", "current_amount": "4000.00",
  "description": "MacBook", "deadline": "2027-04-02", "status": "ACTIVE",
  "progress": 6.67, "remaining": 56000.0,
  "created_at": "2026-10-04T06:21:44.329659Z", "updated_at": "2026-10-04T06:21:44.341665Z"
}
```
`progress` is a percentage, which can go above 100.

### Goals

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/savings/api/goals/` (`?status=ACTIVE\|COMPLETED\|PAUSED`) | — | Array of goals (not paginated, newest first) |
| POST | `/savings/api/goals/` | `{"title": "New Laptop", "icon": "💻", "target_amount": 60000, "description": "MacBook", "deadline": "2027-04-02"}` | **201** Goal |
| GET | `/savings/api/goals/<id>/` | — | Goal |
| PATCH / PUT | `/savings/api/goals/<id>/` | any of `title`, `icon`, `target_amount`, `description`, `deadline`, `status` | Goal |
| DELETE | `/savings/api/goals/<id>/` | — | `{"success": true, "message": "Goal deleted."}` |

On create, only `title` (max 100 chars) and `target_amount` (> 0) are
required. `icon` is an emoji and defaults to `💰`. `current_amount` changes
only through add and withdraw.

### Add money

`POST /savings/api/goals/<id>/add/`

```json
{ "amount": 5000, "source": "UPI CASH", "note": "First deposit", "date": "2026-10-04" }
```
`note` (max 255 chars), `date` (default today) and `client_id` (UUID, see
[Idempotent creates](#idempotent-creates-offline-sync)) are optional.

**200**:
```json
{ "success": true, "message": "₹5000.00 added to New Laptop.", "goal": { "…": "updated goal" } }
```
**400**: `{"error": "Insufficient UPI CASH balance. Available: ₹31700.00"}`

**200** (replay): if `client_id` matches an add or withdrawal you already made,
nothing is added again. The body is the same shape, built from the stored entry, and
`goal` is the goal as it is now:
```json
{ "success": true, "message": "₹5000.00 added to New Laptop.", "goal": { "…": "current goal" } }
```

### Withdraw

`POST /savings/api/goals/<id>/withdraw/`

```json
{ "amount": 1000, "source": "UPI CASH", "spent_on": "Medical", "note": "Doctor", "date": "2026-10-04" }
```
`spent_on`, `note`, `date` and `client_id` are optional. **200** has the same shape as add,
and a replay of a known `client_id` works the same way
(`"message": "₹1000.00 withdrawn from New Laptop."`).
**400**: `{"error": "Insufficient saved amount. Available: ₹4000.00"}`

### Close / reopen a goal

A closed goal is **view only**, whatever its status (active or completed). Its saved
amount stays in the goal and still counts in totals.

| Method | Path | Response |
|---|---|---|
| POST | `/savings/api/goals/<id>/close/` | `{"success": true, "message": "New Laptop is closed. Its savings and history are kept, read-only.", "goal": {…, "is_closed": true, "closed_at": "2026-12-01T10:00:00Z"}}` |
| POST | `/savings/api/goals/<id>/reopen/` | `{"success": true, "message": "New Laptop is open again.", "goal": {…, "is_closed": false, "closed_at": null}}` |

Both are safe to repeat. Goal objects include `is_closed` and `closed_at`, and
`/savings/api/stats/` includes `closed_goals` (closed goals are not counted in `active_goals`).

While a goal is closed, these return **400** `{"error": "This savings goal is closed. Reopen it to make changes.", "code": "goal_closed"}`:
add, withdraw, `PATCH`/`DELETE` of its entries, `PATCH`/`PUT`/`DELETE` of the goal, and deleting a
legacy savings-linked ledger transaction of that goal. Viewing the goal and its entries still works.
A replay of an add/withdraw made *before* closing (same `client_id`) still returns its normal **200**.

### Goal entries

`GET /savings/api/goals/<id>/transactions/`. Pagination style **C** (`?page=`,
`?page_size=` up to 50, default 10), newest first.

```json
{
  "count": 2, "next": null, "previous": null,
  "results": [
    { "id": 2, "transaction_type": "WITHDRAW", "source": "UPI CASH", "amount": "1000.00",
      "note": "Doctor", "spent_on": "Medical", "date": "2026-10-04", "created_at": "2026-10-04T06:21:44.342663Z",
      "client_id": null },
    { "id": 1, "transaction_type": "ADD", "source": "UPI CASH", "amount": "5000.00",
      "note": "First deposit", "spent_on": "", "date": "2026-10-04", "created_at": "2026-10-04T06:21:44.334658Z" }
  ]
}
```

| Method | Path | Body | Response |
|---|---|---|---|
| PATCH | `/savings/api/transactions/<id>/` | any of `amount`, `source`, `note`, `spent_on`, `date` | Entry |
| DELETE | `/savings/api/transactions/<id>/` | — | `{"success": true}` |

Editing or deleting an entry updates the goal's `current_amount`. An edit
returns **400** if it would push the goal below zero or overdraw the cash
account.

### Savings stats

`GET /savings/api/stats/`

```json
{
  "total_saved": 4000.0, "monthly_savings": 4000.0, "total_added": 5000.0, "total_withdrawn": 1000.0,
  "level": 1, "xp": 40.0, "saving_health_score": 5,
  "active_goals": 1, "completed_goals": 0, "total_goals": 1
}
```
These are gamification fields: `level` goes up every ₹10,000 saved, and `xp`
(0–100) is the progress toward the next level.

### Savings analytics

`GET /savings/api/analytics/`

```json
{
  "stats": { "…": "same as /savings/api/stats/" },
  "monthly_data": [
    { "month": "May", "year": 2026, "added": 0.0, "withdrawn": 0.0, "net": 0.0 },
    "…"
  ],
  "withdrawal_categories": [{ "category": "Medical", "total": 1000.0 }],
  "total_spent": 1000.0
}
```
`monthly_data` always has 6 entries (the last 6 months, oldest first).
`withdrawal_categories` groups withdrawals by `spent_on`.

---

## 11. Notes

All endpoints in this section require a token.

### Note object

```json
{
  "id": 1, "title": "Pay rent", "content": "Before the 5th",
  "color": "red", "category": "reminder", "priority": "high",
  "is_pinned": false, "is_active": true, "date": "2026-10-04",
  "created_at": "2026-10-04T06:21:44.363726Z", "updated_at": "2026-10-04T06:21:44.363726Z"
}
```

### List

`GET /notes/api/notes/`. Pagination style **A** (default 50 per page). Pinned
notes come first, then the most recently updated.

| Query param | Notes |
|---|---|
| `category` | exact match: `important` / `goals` / `reminder` / `ideas` / `archived` |
| `q` | searches title and content |
| `page`, `page_size` | |

```json
{
  "results": [{ "id": 1, "…": "…" }],
  "page": 1, "total_pages": 1, "total_count": 1, "has_next": false, "has_previous": false,
  "stats": {
    "total_notes": 1, "pinned_count": 0, "archived_count": 0,
    "by_category": { "important": 0, "goals": 0, "reminder": 1, "ideas": 0, "archived": 0 }
  }
}
```
`stats` always counts **all** of the user's notes, ignoring the filters, so
you can use it for the tab badges.

### Create / get / update / delete

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/notes/api/notes/` | `{"title": "Pay rent", "content": "Before the 5th", "color": "red", "category": "reminder", "priority": "high", "date": "2026-10-04"}` | **201** Note |
| GET | `/notes/api/notes/<id>/` | — | Note |
| PATCH / PUT | `/notes/api/notes/<id>/` | any note fields | Note |
| DELETE | `/notes/api/notes/<id>/` | — | `{"success": true}` |
| POST | `/notes/api/notes/<id>/toggle-pin/` | — | `{"is_pinned": true}` |
| POST | `/notes/api/notes/<id>/toggle-archive/` | — | `{"is_archived": true}` |

On create, `title` (max 200 chars) and `date` are required. Defaults are
`color: "blue"`, `category: "ideas"` and `priority: "med"`. Notes include
`client_id` (read-only, `null` if none was sent).

Send an optional `client_id` (UUID) on create to make retries safe. If a note with
that `client_id` already exists, even a deleted one, you get **200** with that
note and nothing new is created. See [Idempotent creates](#idempotent-creates-offline-sync).

Archiving sets `category` to `archived`. **Un-archiving always sets it back to
`ideas`**, so the original category is lost. If you need to restore it, use
`PATCH` with the category instead.

---

## 12. Export

Both endpoints require a token and return a file download, not JSON.

| Path | File | Contents |
|---|---|---|
| `GET /api/export/` | `MoneyLogger_YYYY-MM-DD.xlsx` | One sheet per data type: transactions, budgets, savings goals, savings transactions, notes |
| `GET /ledger/api/export/` | `moneylogger_export_YYYY-MM-DD.zip` | The same data as CSV files |

```js
const res = await api.get("/api/export/", { responseType: "blob" });
const name = /filename="(.+)"/.exec(res.headers["content-disposition"])?.[1] ?? "export.xlsx";
const url = URL.createObjectURL(res.data);
Object.assign(document.createElement("a"), { href: url, download: name }).click();
URL.revokeObjectURL(url);
```

---

## 13. Admin: trash, overview and users

These endpoints are for superusers only. Other users get **403** `{"error": "Access denied. Superuser only."}`.

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/api/trash/` | — | `{"items": [{"id", "model_type", "display", "user_email", "user_id"}]}`. Lists soft-deleted records from all users |
| POST | `/api/trash/restore/` | `{"model_type": "transaction", "item_id": 3}` | `{"success": true, "message": "Item restored."}` |

`model_type` is one of: `transaction`, `budget`, `note`, `saving_goal`, `saving_transaction`.

### Who is an admin

Every user object returned by login, OTP verification, Google sign-in and
`GET /accounts/api/profile/` includes `"is_admin": true|false` (superuser).
Show the admin panel only when it is `true`; the endpoints below enforce it anyway.

### Overview

`GET /api/admin/overview/`

```json
{
  "kpis": {
    "total_users":   {"value": 128, "change": 12.5},
    "active_users":  {"value": 74,  "change": 8.2},
    "transactions":  {"value": 9310, "change": 18.9},
    "money_tracked": {"value": 2145000.0, "change": -4.2}
  },
  "series": [{"month": "Jun", "year": 2026, "signups": 9, "active": 51, "transactions": 1204, "money": 310000.0}],
  "health": {"healthy": 60, "caution": 41, "at_risk": 17, "none": 10},
  "newest_users": [ /* 5 user rows, same shape as below */ ],
  "recent_activity": [{"kind": "expense", "user": "priya", "text": "logged an expense · Food", "amount": 240.0, "at": "2026-11-29T09:40:00Z"}],
  "attention": {"at_risk_users": 17, "suspended_users": 2, "trash_items": 6}
}
```

- `change` is the % change vs the previous 30 days (users: total now vs 30 days ago;
  others: last 30 days vs the 30 before).
- `series` covers the last 6 months, oldest first. `active` = users with a transaction that month.
- `kind` is one of `income`, `expense`, `transfer`, `saving`, `withdraw`, `signup`.
- Health uses the dashboard rule: **healthy** balance ≥ 0 and savings rate > 20%,
  **caution** balance ≥ 0, **at_risk** balance < 0, **none** no income or expense yet.

### Users

`GET /api/admin/users/?search=&filter=&sort=&page=&page_size=`

| Param | Values | Default |
|---|---|---|
| `search` | matches username, email, first/last name | — |
| `filter` | `all`, `active`, `at_risk`, `suspended`, `admins` | `all` |
| `sort` | `joined` (newest), `name`, `balance` (highest), `savings_rate` (lowest), `last_active` | `joined` |
| `page_size` | 1–50 | 20 |

```json
{
  "results": [{
    "id": 7, "username": "priya", "name": "Priya Sharma", "email": "priya@example.com",
    "is_active": true, "is_admin": false, "is_email_verified": true,
    "balance": 52000.0, "savings": 25000.0, "income": 90000.0, "expense": 38000.0,
    "savings_rate": 57.8, "health": "healthy", "transactions": 312,
    "date_joined": "2026-11-20T10:00:00+00:00", "last_active": "2026-11-29T08:00:00+00:00"
  }],
  "page": 1, "page_size": 20, "total_pages": 1, "total_count": 1,
  "has_next": false, "has_previous": false,
  "counts": {"all": 128, "active": 126, "at_risk": 17, "suspended": 2, "admins": 1}
}
```

`counts` are for the current search across every filter (for tab badges).
Unknown `filter`/`sort` returns **400**.

### Suspend / reactivate

`POST /api/admin/users/<id>/status/` with `{"is_active": false}` (or `true`)

→ `{"success": true, "is_active": false, "message": "priya suspended."}`

A suspended user's tokens stop working at once and they cannot log in.
**400** for your own account, for other superusers, or when `is_active` isn't a boolean; **404** for an unknown id.

### Make admin / remove admin access

`POST /api/admin/users/<id>/admin/` with `{"is_admin": true}` (or `false`)

→ `{"success": true, "is_admin": true, "message": "priya is now an admin.", "user": {…user row}}`

Sets Django's `is_superuser` and `is_staff`. The user gets full admin-panel access at once
(`is_admin` in their profile). **400** for your own account (so there is always an admin),
when making a suspended account an admin, or when `is_admin` isn't a boolean; **404** for an unknown id.
Admins can't be suspended or deleted: remove their admin access first.

### Create a user

`POST /api/admin/users/`

```json
{ "username": "priya_s", "email": "priya@example.com", "password": "Sunflower#2026",
  "first_name": "Priya", "last_name": "S", "is_admin": false, "require_verification": false }
```

`first_name`, `last_name`, `is_admin` and `require_verification` are optional. **201**:
`{"success": true, "message": "priya_s was created and can sign in now.", "user": {…user row}}`.

- `require_verification: false` (default): the account is active and verified, no email step.
- `require_verification: true`: the account starts unverified; at the first sign-in the usual
  `email_not_verified` flow sends a 6-digit code.

**400** with field errors, e.g. `{"email": ["An account with this email already exists."]}`,
`{"username": ["This username is already taken."]}`, `{"password": ["This password is too common."]}`.

---

## 13b. Emails

**Welcome email**: sent once, in the background, after a user's first successful sign-in (password login, email-code verification or Google). Accounts that existed before this feature are marked as already welcomed. If sending fails it is retried at the next sign-in.

**Admin emails** (superuser only):

| Method | Path | Body / notes |
|---|---|---|
| GET | `/api/admin/emails/` | `{results: EmailCampaign[]}` newest first |
| POST | `/api/admin/emails/` | Draft (below). Creates the email with every recipient `pending` (unsubscribed users `skipped`). 400 if nobody would receive it. Nothing is sent yet. |
| POST | `/api/admin/emails/preview/` | Draft. `{html, subject, recipients, unsubscribed}` rendered for the signed-in admin |
| POST | `/api/admin/emails/test/` | Draft. Sends a `[Test]` copy to the signed-in admin only |
| GET | `/api/admin/emails/<id>/` | Email + `deliveries[]` `{username, email, status: pending\|sent\|failed\|skipped, error, sent_at}` |
| POST | `/api/admin/emails/<id>/send-batch/` | Sends the next 5 pending emails, returns counts + `done`. The admin page calls it until `done` (live progress; pauses if the page is closed). |
| POST | `/api/admin/emails/<id>/retry/` | Failed → pending again (`requeued`) |

Draft: `{subject, body, kind: "announcement"|"notice", audience: "all"|"new_7d"|"active_7d"|"inactive_14d"|"admins"|"selected", user_ids?: number[], button_text?, button_url?}`.
`body` is plain text: blank line = paragraph, `**bold**`, `[text](https://url)`, `- bullet`; `{first_name}`, `{name}`, `{username}`, `{email}` are filled in per person (subject too). Announcements skip unsubscribed users and include an unsubscribe link; notices reach everyone.

**User preferences** (email updates are **on by default** for every user; they can turn them off)

| Method | Path | Body / notes |
|---|---|---|
| GET / PATCH | `/api/email/preferences/` | `{email_updates: bool}` (also in the login/profile `user` object) |
| POST | `/api/email/unsubscribe/` | No login. `{token, subscribe?: bool}` → `{email (masked), email_updates}`. Token comes from the email's link `/unsubscribe?token=…` |

## 14. Endpoints to avoid

These exist for the old server-rendered pages. Use the replacement instead.

| Don't use | Use instead |
|---|---|
| `POST /api/budgets/update-amount/` | `PATCH /api/budgets/<id>/` |
| `POST /api/budgets/delete/` | `DELETE /api/budgets/<id>/` |
| `/ledger/api/budgets/…` | `/api/budgets/…` (same budgets; the `/api/` list adds status, totals and month navigation) |
