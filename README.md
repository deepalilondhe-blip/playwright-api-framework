# Playwright TypeScript API Automation Framework

Automated API test framework for Restful Booker using Playwright (APIRequestContext), TypeScript, and Ajv JSON Schema Validation.

## Features
- POM-style API Client (clients/BookingClient.ts)
- Token Authentication & request chaining
- Data-Driven Testing (data/bookings.json)
- JSON Schema Validation (schemas/booking.schema.ts with ajv)
- Negative Testing (403 Forbidden, 404 Not Found)
- CI/CD via GitHub Actions with Playwright HTML Report artifacts

## Run Locally
    npm install
    npx playwright test
    npx playwright show-report
