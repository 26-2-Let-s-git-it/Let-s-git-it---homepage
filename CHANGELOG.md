# Changelog

## [1.0.0] - 2026-12-09

Initial public release of Scholar Map, a web application that helps students discover scholarships and share application experiences.

### Added

- Scholarship search and filtering by operator, academic year, category, funding amount, and application status.
- Scholarship detail pages with eligibility, funding amounts, application periods, and official links.
- Public Data Portal integration for retrieving, mapping, and storing scholarship information in the database.
- Scholarship bookmarks and a monthly calendar with all events and bookmarked events views.
- Scholarship review search, pagination, and review and comment creation, editing, and deletion.
- User registration with email and ID availability checks, login, logout, and JWT token issuance.
- Registration form validation, password confirmation, and agreement dialogs.
- A shared error page with messages for supported error codes.
- A placeholder My Page with a login requirement.
- Shared navigation, consistent styling, and responsive page layouts.
- Frontend deployment on Netlify and backend deployment configuration for Railway.
- README documentation with setup instructions, screenshots, and a deployment link.

### Changed

- Changed the login method to user ID and password instead of email and password.
- Renamed Community to Review to focus on scholarship application experiences.
- Removed the redundant keyword input from the filter panel while retaining the main search bar and five filter categories.
- Removed author nicknames from review list items while retaining them on review detail pages and comments.
- Switched the frontend API client from mock mode to the deployed backend.
- Updated the user registration data model and signup request to include email.
- Refined the search bar, scholarship cards, review layouts, comment input area, and calendar navigation.
- Removed placeholder data from HTML and cleaned up development test data.

### Fixed

- Corrected calendar month validation and improved the month and year display.
- Corrected text wrapping in scholarship filter options and improved responsive header layouts.
- Corrected home page build entry and navigation paths.
- Fixed login and logout button visibility by updating their hidden states.
- Connected missing JavaScript modules to scholarship detail and review pages.
- Added real-time password mismatch feedback on the registration form.
- Resolved missing shared header and logo files in production builds by serving them from the public directory.
