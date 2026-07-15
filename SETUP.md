# Setup Steps

## 1. Create the Google Sheet
1. Go to Google Sheets and create a new blank sheet. Name it whatever you like, e.g. "Car Booking Responses".
2. Rename the first tab (bottom-left) to exactly: `Responses`
3. In row 1, add these headers (one per column, A through J):
   `Timestamp | Family ID | Parent's Name | WhatsApp | Condo Name | Post Code | Number of Kids | Grade | Car Booking | Last Updated`

## 2. Add the Apps Script
1. In the Sheet, go to **Extensions > Apps Script**.
2. Delete any starter code, and paste in the contents of `apps-script.gs` (in this folder).
3. Click **Save** (disk icon).

## 3. Deploy as a Web App
1. Click **Deploy > New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Settings:
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Click **Deploy**. Authorize access when prompted (it's your own script, so this is safe).
5. Copy the **Web app URL** it gives you (ends in `/exec`).

## 4. Connect the form
1. Open `index.html` in this folder.
2. Find this line near the bottom:
   ```js
   const SCRIPT_URL = "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE";
   ```
3. Replace the placeholder with the Web App URL you copied.

## 5. Publish to GitHub Pages
Once the form works locally (open `index.html` in a browser and do a test submission — check it shows up as a new row in your Sheet), let Claude know and it can push this to GitHub Pages so you have a public link to share in WhatsApp.

## Notes
- Every new submission adds one row to the Sheet with a unique Family ID (F001, F002, ... up to F999).
- Parents can come back later, enter their Family ID + WhatsApp number, and edit their existing row (their original row is updated in place, not duplicated) or delete it entirely (e.g. if they accidentally submitted twice). The "Last Updated" column records when a row is edited.
- Family ID numbers are tracked separately from the sheet (in the script's own storage), so a deleted Family ID is never reused for a future submission — it's just permanently gone, and every other family's ID stays exactly as it was.
- To fully reset numbering (e.g. before a new school year), clear the Sheet's data rows (keep the header) AND clear the counter: in the Apps Script editor, go to **Project Settings (gear icon) > Script Properties**, and delete the `familyCounter` property.
- If you edit the Apps Script code after deploying, you must go to **Deploy > Manage deployments > Edit (pencil icon) > Version: New version > Deploy** for the changes to take effect on the live URL. Just saving the code is not enough once it's already deployed.
