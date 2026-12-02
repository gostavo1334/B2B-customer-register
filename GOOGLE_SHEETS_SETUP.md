# Google Sheets Database Setup

This app uses **Google Sheets + Google Apps Script** as a free, zero-server database so every form submission is stored directly in your Google Sheet.

## 1. Create the Google Sheet
1. Go to [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet (e.g., `B2B Customer Register`).

## 2. Add the Apps Script Backend
1. In your Google Sheet, click **Extensions → Apps Script**.
2. Delete any starter code in `Code.gs`.
3. Copy the entire contents of [`google-apps-script.gs`](google-apps-script.gs) and paste it into `Code.gs`.
4. Click **Save** (Ctrl+S / Cmd+S).

## 3. Deploy as a Web App
1. Click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Set:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
4. Click **Deploy**.
5. Click **Authorize access**, choose your Google account, and allow permissions (if Google shows an "unverified app" warning, click **Advanced → Go to ... (unsafe)**).
6. Copy the **Web app URL** (it looks like `https://script.google.com/macros/s/.../exec`).

## 4. Connect `index.html`
You have two options:
- **Option A (For all users / hosting)**: Open `index.html`, find `const GOOGLE_SHEET_URL = '';`, and paste your Web app URL between the quotes:
  ```js
  const GOOGLE_SHEET_URL = 'https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec';
  ```
- **Option B (Quick test in browser)**: Open `index.html` in your browser, click **Connect Google Sheet** in the top banner, paste your Web app URL, and click **Save & Connect**.

## What Gets Created in Google Sheets
On the first request, the script automatically creates three tabs in your spreadsheet:
- **`Register Table`**: A clean, formatted summary table (`#`, `Group`, `Department`, `Customer / Company Name`, `Contact Person`, `Phone Number`, `Products / Goods Traded`, `Using Metfone Express?`, `Relationship with Metfone / Mối quan hệ với Metfone`, `Focal Person (Dept)`, `Notes`, `Employee ID`, `Entered By`, `Last Edited By`, `Last Updated`) that updates automatically whenever a user submits, edits, or deletes a row.
- **`Depts`**: Pre-seeded with all 30 departments (plus any new ones added via **+ Add department**).
- **`Customers`**: Raw database tab used by the web app (`id`, `dept`, `company`, `contact`, `phone`, `products`, `usingMfx`, `focal`, `note`, `createdAt`, `updatedAt`, `by`, `empId`, `enteredBy`, `editedById`, `editedBy`, `relationship`).
