# Future Work

This document lists potential improvements and larger roadmap ideas for Simple Wealth Manager.

## Product Improvements

- Add multi-profile support for separate household, business, and personal plans.
- Add recurring transaction rules for automatic monthly updates.
- Add category budgets and monthly budget alerts.
- Add dashboard health scoring for debt ratio, savings rate, emergency fund coverage, and retirement readiness.
- Add historical monthly snapshots so the wealth trajectory is based on actual saved history, not only projected values.
- Add CSV import/export for spreadsheet users.
- Add password-protected local encryption for sensitive data.
- Add backup and restore snapshots before overwriting JSON files.
- Add an audit log showing what changed and when it was saved.

## Forecasting And Simulation

- Add inflation-adjusted retirement spending.
- Add multiple retirement drawdown strategies.
- Add Monte Carlo simulation for investment return uncertainty.
- Add debt snowball and debt avalanche payoff simulations.
- Add education fund projection.
- Add house purchase affordability simulation.
- Add zakat and tax scenario planning.
- Add portfolio rebalancing assumptions.

## UX Improvements

- Add guided onboarding for first-time users.
- Add empty-state setup wizard for users who do not want sample data.
- Add mobile-optimized table views and card-based editing.
- Add printable reports.
- Add light/dark theme support.
- Add chart drill-down interactions.
- Add bulk edit mode for Cash Flow rows.
- Add better validation before saving JSON files.

## Mobile App Conversion

- Convert the static web app into a Progressive Web App (PWA).
- Add offline caching with a service worker.
- Add install-to-home-screen support.
- Add local encrypted storage on mobile.
- Build native mobile versions using Capacitor or React Native.
- Add biometric unlock for private financial data.
- Add mobile-friendly file import/export flows.

## Fully Running System

- Add an optional backend API for multi-device sync.
- Add user authentication.
- Add database storage using PostgreSQL or SQLite.
- Add cloud backup and restore.
- Add role-based access for family or advisor collaboration.
- Add server-side scheduled snapshots.
- Add secure document upload for statements and financial documents.
- Add optional bank statement import where legally and technically supported.

## Engineering Improvements

- Move from global JavaScript modules to an ES module architecture.
- Add automated tests for calculations, sync, and import/export.
- Add linting and formatting.
- Add TypeScript for safer data models.
- Add a build system for production packaging.
- Add CI checks for JSON validity and JavaScript syntax.
- Split the single HTML app shell into componentized templates or a frontend framework if the app grows further.
