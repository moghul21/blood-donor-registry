# Lifeline Sync: Blood Donor Registry and Availability Search

## Problem Statement
Hospital staff face critical delays finding eligible blood donors due to outdated records and manual gap-checks. 
**Lifeline Sync** solves this by providing a lightweight, client-side donor registry with instant search, blood group filtering, and automated eligibility countdowns.

---

## Getting Started: Running Locally

The application is built using standard HTML5, CSS3, and JavaScript. There are two ways to run it:

### Method 1: Local HTTP Server (Recommended)
Due to browser Security Policies (CORS), modern browsers prevent fetching local JSON files (`donors.json`) directly via the `file://` protocol. Running a lightweight local server is recommended:

* **Using Node.js (npx)**:
  Run the following command in this directory:
  ```bash
  npx serve
  ```
  Then open the URL shown (typically `http://localhost:3000`).

* **Using Python**:
  If you have Python installed, run:
  ```bash
  python -m http.server 8000
  ```
  Then navigate to `http://localhost:8000` in your browser.

### Method 2: Direct file execution (with CORS disabled)
If your browser does not restrict local requests or if you use a browser extensions that allows CORS on local files, you can open `index.html` directly:
* Double click `index.html` or drag it into any web browser.

---

## Data Model & Fields

All donor information is loaded from [donors.json](file:///C:/Users/prasa/.gemini/antigravity/scratch/blood-donor-registry/donors.json). The schema is fully documented in [DATA_DICTIONARY.md](file:///C:/Users/prasa/.gemini/antigravity/scratch/blood-donor-registry/DATA_DICTIONARY.md).

Key fields include:
* **Name & Area**: Basic identification and geographic location.
* **Blood Group**: ABO and Rh type (e.g. `O+`, `AB-`).
* **Last Donation Date**: Used dynamically to calculate the time gap.
* **Eligible Status**: Dynamic determination if the donor has waited the mandatory **90-day** period since their last donation.

---

## Eligibility & Days Elapsed Calculation

* **Reference Current Date**: `2026-07-24` (defined inside `app.js` to ensure date math consistency).
* **Mandatory Donation Gap**: `90 days` for whole blood.
* **Formula**:
  $$\text{Days Elapsed} = \text{Current Date} - \text{Last Donation Date}$$
  $$\text{Days Remaining} = 90 - \text{Days Elapsed}$$

### Hand-Verified Calculation Example (Manual Check)
To verify the engine, we manually walk through donor **Karthik R (ID: D002)**:
* **Raw Last Donation Date**: `2026-05-10`
* **Current Date**: `2026-07-24`
* **Step-by-step Month Counting**:
  * Days remaining in May (May 10 to May 31): $31 - 10 = 21\text{ days}$
  * Days in June: $30\text{ days}$
  * Days in July (up to July 24): $24\text{ days}$
  * **Total Days Elapsed**: $21 + 30 + 24 = 75\text{ days}$
* **Eligibility Rule**:
  * $75 < 90\text{ days}$ gap threshold.
  * **Result**: **Not eligible yet**.
  * **Days Remaining**: $90 - 75 = 15\text{ days}$.
  * **Next Eligible Date**: August 8, 2026 (May 10 + 90 days).
    * Verification: July has 31 days. Remaining in July: $31 - 24 = 7$ days. August days: $8$. Total: $7 + 8 = 15$ days. Matches perfectly!

---

## Known Limitations / Future Improvements
* **No Server-Side Persistence**: Adding, editing, or deleting donors does not persist between page refreshes because it is client-only.
* **No Real-time Geolocation**: The area search performs a simple text-based substring match, rather than using longitude/latitude radial distance calculation.
* **Fixed Reference Date**: The mock current date is set to `2026-07-24` in `app.js` to match the static data context. In production, this would use the real device clock (`new Date()`).

---

## Screenshots and Demo Video
Place screenshots representing the application UI inside a folder named `/media/` in the project root:
* `media/screenshot_dashboard.png`: Shows search and filter grids.
* `media/screenshot_detail_modal.png`: Shows detail views of an eligible donor.
* `media/screenshot_mobile.png`: Demonstrates responsiveness on narrow width.
* `media/demo_walkthrough.mp4`: Short video demo of search flow.
