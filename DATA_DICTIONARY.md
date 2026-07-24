# Data Dictionary - Blood Donor Registry

This document defines the schema, fields, and business logic for the donor data used in the Blood Donor Registry web application.

## Schema Definition

| Field Name | Data Type | Description | Allowed Values | Nullable | Example |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `donor_id` | String | A unique alphanumeric identifier for each donor. | Regex: `^D[0-9]{3}$` | No | `"D001"` |
| `name` | String | Full name of the blood donor. | Any valid text | Yes (for empty records) | `"Karthik R"` |
| `blood_group` | String | The ABO and Rh blood type. | `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-` | Yes (for empty records) | `"O+"` |
| `area` | String | Locality and city representing the donor's current location. | Any valid text | Yes (for empty records) | `"Indiranagar, Bengaluru"` |
| `contact` | String | Phone number for contacting the donor. | Phone number string | Yes (for empty records) | `"+91 91234 56789"` |
| `last_donation_date` | String (ISO) | The date of the donor's last blood donation. | Date string in format `YYYY-MM-DD` | Yes | `"2026-05-10"` |
| `eligible` | Boolean | Read-only flag from static data indicating donor eligibility status. | `true`, `false` | No | `true` |
| `total_donations` | Integer | Total number of blood donations made by this donor. | Non-negative integer | Yes (for empty records) | `4` |

---

## Eligibility Logic

To protect donor health, a minimum time gap must elapse between consecutive whole blood donations.

* **Minimum Gap Constraint**: **90 days** (approximately 3 months).
* **Reference Date**: `2026-07-24` (the mock current execution date).
* **Formula**:
  \[
  \text{Days Since Last Donation} = \text{Current Date} - \text{Last Donation Date}
  \]
  - If `last_donation_date` is `null` (representing that the donor has never donated), the donor is immediately **eligible**.
  - If \(\text{Days Since Last Donation} \geq 90\), the donor is **eligible**.
  - If \(\text{Days Since Last Donation} < 90\), the donor is **not eligible** yet.
  - Days remaining until eligible:
    \[
    \text{Days Remaining} = 90 - \text{Days Since Last Donation}
    \]

---

## Special Test Cases Documentation

The dataset deliberately includes the following edge cases to test UI resilience:

1. **Never Donated / Missing Last Donation Date (`D001`)**:
   - `last_donation_date`: `null`
   - UI should display "Never donated" or "N/A" for days since last donation.
   - Eligibility must resolve to `Eligible`.

2. **Near-Duplicate Names (`D002` and `D003`)**:
   - names: "Karthik R" and "Karthick R".
   - UI search matching must distinguish and display both records correctly upon searching for "Karthik".

3. **Incomplete/Blank Record (`D040`)**:
   - All fields except `donor_id` are empty strings, `null`, or missing.
   - UI must handle this record gracefully without throwing runtime JavaScript errors (e.g. using optional chaining or logical OR defaults) and display clean placeholders like "N/A" or "Not Provided" with a warning style.
