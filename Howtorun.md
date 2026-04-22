# How To Run

Simple Wealth Manager is a static browser app. It does not require a backend server, database server, or package installation.

## Option 1: Open Directly

1. Open the project folder.
2. Open `wealth-mgr-v2.html` in a modern browser.
3. Use the navigation tabs to access Dashboard, Cash Flow, Assets, Liabilities, and Forecasting.

This is the simplest method, but some browser features may be limited when opening files directly from disk.

## Option 2: Run With A Local Static Server

This is the recommended method because browser JSON loading and folder access behave more consistently.

From the project folder, run one of these commands:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080/wealth-mgr-v2.html
```

If you use Node.js, you may also run any static file server of your choice.

## Loading Sample Data

The app includes public sample JSON files:

- `assets.json`
- `liabilities.json`
- `cashflow.json`
- `payroll.json`
- `forecast.json`

After opening the app:

1. Click `Reload Bundled JSON`.
2. The dashboard, Cash Flow, Assets, Liabilities, and Forecasting pages should populate with sample data.

## Saving Data

The app supports two save modes:

- Browser local storage: changes are saved automatically in the current browser.
- Folder sync: link a local folder and save changes back into JSON files.

To use folder sync:

1. Use Chrome or Edge.
2. Click `Sync Folder`.
3. Select a folder that contains or should contain the JSON dataset files.
4. Edit data in the app.
5. Click `Save Changes` on the relevant page.

## Private Data

The `mydata/` folder is intended for private local data and is ignored by Git.

Do not publish `mydata/` if releasing the app publicly.

## Browser Requirements

- Recommended: latest Chrome or Edge.
- Basic viewing may work in other browsers.
- Folder sync requires File System Access API support, currently best supported in Chromium-based browsers.
