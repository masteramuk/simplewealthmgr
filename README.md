# Simple Wealth Manager

Simple Wealth Manager is a standalone personal finance dashboard for tracking assets, liabilities, cash flow, and long-term wealth forecasts. It is designed as a browser-based app that can run locally without a backend server.

The app helps users:

- Track assets by category, current value, and expected annual yield.
- Track liabilities by category, outstanding balance, interest rate, and repayment amount.
- Manage cash flow using projection vs actual values.
- Classify cash-flow rows as income, expense, saving, investment, or financing.
- Link investment and financing cash-flow rows to assets or liabilities.
- Review dashboard charts for net worth, asset/liability mix, asset classification, and cash-flow allocation.
- Run forecasting, retirement projection, affordability checks, and retirement drawdown simulations.
- Save and reload data from JSON files using browser storage and folder sync.

## Technology Used

- HTML5 for the application shell and page structure.
- CSS3 with custom styles in `styles/app.css`.
- Tailwind CSS via CDN for utility styling.
- JavaScript ES6 for application logic.
- Chart.js via CDN for charts and donut visualizations.
- Browser `localStorage` for local persistence.
- Browser File System Access API for folder sync in supported browsers such as Chrome and Edge.
- JSON files as the portable dataset format.

## Project Structure

- `wealth-mgr-v2.html`: Main application shell containing the page markup and script/style includes.
- `wealth-mgr.html`: Redirect or compatibility entry point for the app.
- `dashboard.html`: Opens the dashboard view.
- `payroll.html`: Opens the Cash Flow view.
- `assets.html`: Opens the Assets view.
- `liabilities.html`: Opens the Liabilities view.
- `forecast.html`: Opens the Forecasting view.
- `styles/`: Shared CSS and application styling.
- `scripts/`: JavaScript modules used by the app.
- `assets.json`: Public sample asset dataset.
- `liabilities.json`: Public sample liability dataset.
- `cashflow.json`: Public sample legacy cash-flow summary dataset.
- `payroll.json`: Public sample Cash Flow planner dataset.
- `forecast.json`: Public sample forecasting settings dataset.
- `mydata/`: Private local user data. This folder is ignored by Git and should not be published.

## Script Files

- `scripts/app.js`: App bootstrap, route handling, and global event wiring.
- `scripts/config.js`: Default categories, Cash Flow templates, and default app assumptions.
- `scripts/core.js`: Metrics, dashboard rendering, charts, forecasting integration, and list rendering.
- `scripts/forecast.js`: Scenario forecasts and retirement drawdown calculations.
- `scripts/payroll.js`: Cash Flow planner, tagging, projection vs actual logic, linked assets/liabilities, and section totals.
- `scripts/store.js`: Local persistence, import/export, bundled JSON reload, and folder sync.
- `scripts/ui.js`: Modal handling and asset/liability CRUD operations.
- `scripts/utils.js`: Formatting helpers, DOM helpers, toast messages, and error display helpers.

## Dataset Files

- `assets.json`: Array of asset records. Each record usually contains `name`, `category`, `amount`, and `yield`.
- `liabilities.json`: Array of liability records. Each record usually contains `name`, `category`, `amount`, `interest`, and `repayment`.
- `cashflow.json`: Summary cash-flow values used for compatibility and default bootstrapping.
- `payroll.json`: Full Cash Flow planner dataset. It contains sections such as income, deductions, bills, subscriptions, loans, giving, investments, expenses, and unbudgeted items.
- `forecast.json`: Forecasting assumptions such as current age, retirement age, expected growth, projection years, life expectancy, and retirement spending.

## Copyright And Usage

Copyright (c) Haszeli Ahmad.

Users are allowed to use this project as it is for personal, educational, and internal non-commercial purposes.

Users are not allowed to use this project, its structure, source code, design, or dataset model to develop, repackage, resell, or distribute commercial apps or paid products without explicit written permission from Haszeli Ahmad.

This project is provided as-is, without warranty of any kind.
