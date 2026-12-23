# CHC Nanpur attendance: research notes

Researched on 23 December 2026, before building the demo.

**How far to trust this.** Government and news pages could not be opened directly from the build
environment (its network blocks them), so these notes come from search-engine extracts of the linked
pages. Each finding is graded:

- **A** official document, read as an extract
- **B** news report, or several sources that agree
- **C** job or blog site, or a single weak source. Check before relying on it.

---

## 1. What to take from this

1. **This has been done before, and it usually fails on people, not technology.** Staff protests in
   Bihar (2024) and Haryana (2025) were about weak network, field work, use of personal phones and
   privacy. The design must answer each of these.
2. **A selfie and GPS alone can be cheated.** Telangana staff passed a face app with old photos, and
   one used a photo of the Chief Minister. A human reviewer, as you asked for, is the right control.
3. **50 metres is tight for GPS indoors.** Keep 50 m as the rule, but treat "just outside with a weak
   signal" as *ask the reviewer*, not *absent*.
4. **Field staff cannot be judged by a 50 m circle at the CHC.** ANMs at sub-centres or village
   health days need a "field duty" option.
5. **Bihar already has mandatory biometric attendance linked to salary.** This system should start as
   the CHC's own monitoring tool, not as the salary record, until the district agrees.

## 2. Who works at a CHC in Bihar

| Finding | Grade | Source |
|---|---|---|
| Bihar upgraded 135 PHCs to 30-bed CHCs across all 38 districts, with **47 posts each** of 24 types (6,345 posts; 135 x 47 = 6,345) | B | [Amar Ujala, Nov 2026](https://www.amarujala.com/bihar/patna/expansion-of-health-services-across-all-38-districts-135-community-health-centres-to-have-47-posts-each-2026-11-03), [Patna Press](https://patnapress.com/bihar-135-phcs-upgraded-community-health-centres-four-officers-new-roles/) |
| Posts named include Deputy Superintendent, specialists, general doctors, GNM, senior pharmacist, lab technician, physiotherapist and hospital management | B | [Prabhat Khabar](https://www.prabhatkhabar.com/state/bihar/bihar-upgrades-135-phcs-to-chcs-appoints-4-senior-health-officials) |
| Partial count per CHC: 12 GNM, 4 senior GNM, 3 lab technicians, 1 senior lab technician, 2 senior pharmacists | C | [Rojgar Bihar](https://rojgarbihar.com/bihar-shsb-11000-vacancy-2026/), [Pharmacy India](https://pharmacyindia.co.in/bihar-chc-recruitment-2026/) |
| Block Health Manager, Block Accounts Manager, Block Community Mobiliser and Block M&E Officer form the **Block Programme Management Unit** and report to the Block Medical Officer in-charge | A | [State Health Society Bihar, HR manual](https://shs.bihar.gov.in/shs/hr/HR%20POLICY.pdf) |
| Block Health Manager reports to the Medical Officer in-charge and supervises the block accountant | A (2011) | [SHSB terms of reference](http://statehealthsocietybihar.org/Combined_TORs_19052011.pdf) |
| Block Community Mobiliser: the 2011 terms say this post reports to the *District* Community Mobiliser; the HR manual places it under the block MO | A, conflicting | both documents above |
| National norm: 1 essential specialist at a non-FRU CHC, 5 at an FRU; nurses by bed and shift | A | [IPHS 2022, CHC volume](https://nhm.gov.in/images/pdf/guidelines/iphs/iphs-revised-guidlines-2022/02-CHC_IPHS_Guidelines-2022.pdf) |

**Not found:** the full 47-post table, whether Nanpur is one of the 135 upgraded centres, and the
current staff list at Nanpur. The demo therefore uses 37 sample staff (36 made up, plus Dr. Deepak Kumar) across realistic posts.

## 3. CHC Nanpur itself

| Finding | Grade | Source |
|---|---|---|
| Listed as a CHC, in Sitamarhi district | A | [SHSB facility list, about 2020](http://statehealthsocietybihar.org/Corona/covid19/CCC.pdf) |
| Nanpur village is at 26°26'23"N, 85°39'54"E. This is the **village**, not the CHC building | B | [Wikidata](https://www.wikidata.org/wiki/Q133467775) |
| A Civil Surgeon's inspection about 13 months ago found all staff present, and named **Dr Anil Kumar** as in-charge | B | [Prabhat Khabar](https://www.prabhatkhabar.com/state/bihar/sitamarhi/cs-inspected-chc-and-aphc) |
| Older lists name Dr Ashok Kumar Chaudhari as in-charge | A, old | [SHSB list](http://statehealthsocietybihar.org/Corona/covid19/CCC.pdf), [Sitamarhi district site](https://sitamarhi.nic.in/aesacute-encephalitis-syndrome/) |

> **Please confirm.** No public source found names Dr. Deepak Kumar as in-charge at Nanpur. That is
> normal after a recent posting. The demo uses the name as given; check the spelling and designation
> against the posting order.

## 4. Similar systems and what happened

| System | What happened | What we do about it |
|---|---|---|
| **Bihar ANM face-scan app, 2024** (B) [MediaNama](https://www.medianama.com/2024/09/223-midwives-in-bihar-protest-use-of-biometric-attendance/) | ANMs protested in Patna: two scans a day for a day's wage, while walking 10-15 km in low-network areas | Works offline and sends later. Field duty is a normal option. |
| **Haryana geofenced app for health staff, 2025** (B) [The Tribune](https://www.tribuneindia.com/news/haryana/geo-fencing-attendance-app-faces-resistance-from-health-employees) | Strong resistance over privacy, personal phones, and fear of linking Aadhaar and bank data | No Aadhaar or bank data. Location is read only at the moment of marking. |
| **NMC face app for medical college doctors, 2025** (B) [The420](https://the420.in/bihar-doctors-biometric-attendance-fraud-nmc/), [court note](https://www.samvidalaw.com/aadhaar-face-attendance-for-doctors-upheld-patna-high-court-2026-en/) | Limit of about 75 m. 247 Bihar doctors flagged for suspected GPS spoofing, which they deny. Patna High Court upheld the system. | Unusual entries are flagged for a person to judge. Nobody is accused automatically. |
| **Telangana panchayat secretaries** (B) [Telangana Today](https://telanganatoday.com/panchayat-secretaries-mark-attendance-with-cms-photos-shirtless-selfies-on-facial-recognition-app), [Deccan Chronicle](https://www.deccanchronicle.com/southern-states/telangana/panchayat-secretaries-caught-faking-attendance-with-photos-1894948) | Face app accepted still photos. Some staff said they did it because the app failed. | Live camera only, no gallery upload. Repeated photos flagged. A way to report a failure. |
| **MGNREGA NMMS** (B) [Scroll](https://scroll.in/article/1046758/nrega-attendance-app-claims-to-increase-transparency-but-the-pictures-tell-a-different-story), [Slate](https://slate.com/technology/2023/04/digital-india-mgnrega-protest.html) | Any photo passed because nobody checked. No way to fix errors. | Every photo reaches a reviewer. Staff can ask for a correction. |
| **Mobile Seva attendance, Government of India** (A) [mgov.gov.in](https://services.mgov.gov.in/mobileBasedAttendanceSystem) | An official face and geofence attendance service exists | Compare it before development starts. |

**Bihar salary rule:** 2026 reports say biometric attendance is compulsory for state employees and
salary follows that record
([India TV](https://www.indiatv.in/bihar/government-employees-attendance-recorded-via-biometrics-applicable-from-panchayat-to-district-level-2026-06-02-1222494),
[Prabhat Khabar, Sitamarhi](https://www.prabhatkhabar.com/state/bihar/sitamarhi/no-salary-without-biometric-attendance)). Grade B.

## 5. Making 50 metres work

- The browser returns a position **and an accuracy figure**. It does not promise the true location, and
  may return an old one unless told not to ([W3C](https://www.w3.org/TR/geolocation-api/)). Grade A.
- Outdoors, phones are commonly within a few metres. Indoors they fall back to Wi-Fi and mobile
  towers, which is less precise ([Esri](https://www.esri.com/arcgis-blog/wp-json/wp/v2/blog/120141)). Grade B.
- A website **cannot reliably detect a fake-GPS app**. An Android app can do more. This is a known
  limit of the website version.

| Result | Rule | What happens |
|---|---|---|
| Inside | distance is 50 m or less | Marked present. Photo goes to the reviewer. |
| Unsure | over 50 m, but could be inside given the GPS error | Accepted, flagged for the reviewer |
| Outside | clearly beyond 50 m | Not accepted as CHC attendance. Staff can move closer or choose field duty. |

The server, not the phone, must calculate the distance and record the time.

## 6. Design choices

- **Hindi and English everywhere**, switched in one tap. India's government design system, UX4G, asks
  for extra line height for Hindi and WCAG 2.1 AA contrast
  ([typography](https://www.ux4g.gov.in/foundations/typography?lang=hi), [accessibility](https://www.ux4g.gov.in/foundations/accessibility)).
- **One big action per screen.** Studies of Indian frontline health workers report a steep learning
  curve with app interfaces ([ASHABot study](https://arxiv.org/html/2409.10913v3)).
- **Show the rule, not an error.** Staff see themselves and the 50 m circle, so "outside" explains itself.
- **Never colour alone.** Every status has a word and a symbol.

## 7. Proposed architecture

| Part | Proposal | Reason |
|---|---|---|
| Staff and admin site | One mobile-first web app, installable on the phone | No Play Store. Works on staff phones and the office PC. |
| Login | Phone number and password. Admin creates accounts and resets passwords. | As asked. Passwords stored scrambled (hashed), so nobody can read them, admin included. |
| Database | PostgreSQL with row-level access rules (Supabase, Mumbai region) | A staff member can read only their own record |
| Photos | Private storage, short-lived links, about 60 KB each | 37 staff x 2 photos x 26 days is about 1,900 photos, roughly 115 MB a month |
| Checks | Server function works out distance, time and repeated photos | The phone cannot be trusted to judge itself |
| Offline | Saved on the phone, sent when network returns, flagged as late-sent | Weak network was a main complaint elsewhere |

The camera works only on an HTTPS site
([MDN](https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia)).

**Privacy.** Under the Digital Personal Data Protection Act 2023, employment is a recognised ground for
using staff data, but lawyers caution against treating it as blanket permission
([Conventus Law](https://conventuslaw.com/report/employer-obligations-and-employee-rights-under-the-dpdp-act-2023-and-dpdp-rules-2025/)).
Proposal: a clear Hindi notice at first login, location only while marking, and photos deleted after
90 days. This is not legal advice.

## 8. Decisions needed before development

1. Is this for internal monitoring, or should it feed the salary record? The second needs district approval.
2. Who reviews photos day to day? The demo proposes the Block Health Manager. Who reviews the in-charge?
3. Real staff list: names, posts, phone numbers, shifts, place of posting.
4. Exact GPS point of the CHC, measured at the building, and whether 50 m covers the whole campus.
5. Shift timings, and how many minutes late counts as "late". The demo assumes 9:00 and 15 minutes.
6. Are sub-centre ANMs, CHOs and ASHAs included?
7. What about staff without a smartphone? The demo lets the reviewer enter it with a reason.
8. How long to keep photos, and where may the data be hosted?
