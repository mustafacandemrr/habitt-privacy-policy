# Play Console forms: suggested answers for Miva

Prepared 2026-12-15 from what the app does today. Google's wording changes; read each question and check it
still fits before submitting. Re-check everything when store billing (RevenueCat) is added (see the end).

## App content → Data safety

| Question | Answer | Why |
|---|---|---|
| Does your app collect or share any of the required user data types? | **No** | Everything stays on the phone (AsyncStorage / secure storage). Google counts data as "collected" only when it leaves the device. There is no server, analytics, ads SDK or crash reporter. |
| Is all user data encrypted in transit? | Not asked when nothing is collected | No network traffic with user data. |
| Do you provide a way for users to request that their data be deleted? | Not asked when nothing is collected. In-app: Profile → Data & Backup → Delete All Data. | |

Notes:
- Backup / CSV / PDF files are created on the phone and only leave it when the user shares them (share sheet). That is user-initiated and not collection by the app.
- Notifications are local (expo-notifications, no push token sent anywhere).
- Fingerprint / Face ID: the system does the check; the app only gets success or failure.

## App content → other declarations

| Form | Suggested answer |
|---|---|
| Privacy policy | `https://mustafacandemrr.github.io/habitt-privacy-policy/miva-privacy.html` (live only after GitHub Pages serves the default branch with this file; add a contact email first) |
| App access | All functionality is available without special access (no login). |
| Ads | No, the app does not contain ads. |
| Content rating (IARC questionnaire) | Category: Utility / Productivity. No violence, sexual content, profanity, drugs, gambling, user-to-user communication, location sharing or purchases of digital goods outside the store. Expected result: Everyone / PEGI 3. |
| Target audience | 18 and over (a personal finance app; avoids the Families policy requirements). |
| News app | No. |
| COVID-19 contact tracing / status | No. |
| Government app | No. |
| Financial features | Miva only records the user's own amounts. It does not offer banking, loans, payments, money transfer, crypto, trading or insurance. Choose the option for apps with none of these features (or "personal finance management" if offered). |
| Health apps | No. |
| Data deletion | In-app deletion only (no account); see above. |

## Store settings

| Field | Value |
|---|---|
| App category | Finance |
| Tags | Budget, Personal finance, Savings |
| Email | Owner's contact email (required) |
| Website | Optional |

## Release checklist (Google Play)

1. Personal developer accounts created after Nov 2023: run a **closed test with at least 12 testers for 14 days** before applying for production. Organisation accounts are exempt (need a D-U-N-S number).
2. Upload the AAB from the `production` EAS profile (`eas build -p android --profile production`) to Internal testing first; Play App Signing is used.
3. Subscriptions can only be created after an AAB with the billing permission is uploaded (comes with the billing library, not in the app yet).

## When RevenueCat / store billing is added

Update Data safety: **Purchase history** and an **app-scoped user ID** are collected by RevenueCat (a service
provider, so "collected", not "shared"), required, for app functionality, encrypted in transit. Update the privacy
policy at the same time.
