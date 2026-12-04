# Sri Lankan Demo Data Pack

SMARTROLL AI ships with a fictional Sri Lankan school dataset for demonstrations and development.

## Demo school
- **Name:** Lakview International College (fictional)
- **Country:** Sri Lanka
- **Timezone:** Asia/Colombo
- **Locale:** en-LK
- **Currency:** LKR (only where financial features are introduced)

## Data included
- Fictional Sinhala, Tamil and Muslim Sri Lankan student, guardian and staff names.
- Sample class rosters, attendance states, attendance rates and activity history.
- Fictional school email addresses under reserved `.example` domains.
- Sri Lankan school events and locally relevant wording.

## Safety and data handling
- Every person and institution in this pack is fictional. The names are representative sample identities and must not be treated as actual student records.
- Do not add real student names, guardian contact details, addresses, medical details or other personal data to this demo dataset.
- The data is for UI demonstrations and automated tests only.
- Existing browser demo state is isolated by a versioned local-storage namespace so the new Sri Lankan seed data appears on first load after this update. The previous demo namespace is not automatically deleted.
- This seed pack does not imply that the app is already connected to Neon PostgreSQL. Database-backed persistence and authenticated access are separate implementation work.
