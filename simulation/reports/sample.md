# Daily simulation report for 2026-12-29

SIMULATION ONLY. All patients, clinics, and readings are fictional.

This report is a software exercise. It is not clinical validation, not a diagnosis, and not a measure of real-world care quality.

History days on file before this report: 29.
Clinics: 2. Families: 20.
Hypertension flags in this fictional panel: 10 of 20 (50 percent).
Diabetes flags in this fictional panel: 5 of 20 (25 percent).

## Per clinic and family

### Fictional Willowbend Community Clinic
Open CareIQ alerts: 15. Open follow-up rows: 7.

#### FAM-01 Fictional Mira Solen
Readings: BP 110/69, glucose 88 mg/dL, heart rate 70, steps 8603, sleep 7.6 h, weight 143 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-02 Fictional Pavel Renner
Readings: BP 117/75, glucose 95 mg/dL, heart rate 72, steps 8247, sleep 7.1 h, weight 178 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-03 Fictional Hana Quill
Readings: BP 150/87, glucose 98 mg/dL, heart rate 78, steps 5544, sleep 7 h, weight 160 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 140/83 mmHg; clinic_threshold 140/81 mmHg. These alerts are not produced by the wearable export.
Care gaps: CMS165: BP not controlled or no BP this period.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-15 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-13 Clinic alert (informational). A home reading matched one of the clinic alert rules. The clinic care team will review it.

#### FAM-04 Fictional Theo Brant
Readings: BP 152/91, glucose 101 mg/dL, heart rate 74, steps 4721, sleep 6.3 h, weight 189 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 142/86 mmHg; clinic_threshold 141/84 mmHg. These alerts are not produced by the wearable export.
Care gaps: CMS165: BP not controlled or no BP this period.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-10 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-08 Clinic alert (informational). A home reading matched one of the clinic alert rules. The clinic care team will review it.

#### FAM-05 Fictional Sable Ivers
Readings: BP 139/84, glucose 176 mg/dL, heart rate 79, steps 5132, sleep 6 h, weight 173 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: clinic_threshold 182 mg/dL. These alerts are not produced by the wearable export.
Care gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-27 Clinic alert (informational). A home reading matched one of the clinic alert rules. The clinic care team will review it.

#### FAM-06 Fictional Corin Vale
Readings: BP 139/85, glucose 200 mg/dL, heart rate 80, steps 4804, sleep 6 h, weight 200 lb.
Ground truth: glucose_high.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 141/87 mmHg; clinic_threshold 140/86 mmHg. These alerts are not produced by the wearable export.
Care gaps: CMS122: A1C over 9 or no A1C this period; CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-16 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-10 Clinic alert (informational). A home reading matched one of the clinic alert rules. The clinic care team will review it.

#### FAM-07 Fictional Nia Calder
Readings: BP 118/73, glucose 106 mg/dL, heart rate 72, steps 6670, sleep 7.2 h, weight 149 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: glucose_very_low 49 mg/dL; glucose_very_low 49 mg/dL; glucose_very_low 52 mg/dL. These alerts are not produced by the wearable export.
Care gaps: CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-22 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-13 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-04 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one.

#### FAM-08 Fictional Ellis Marlow
Readings: BP 147/90, glucose 99 mg/dL, heart rate 80, steps 4362, sleep 6.2 h, weight 184 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_crisis 187/118 mmHg; bp_crisis 185/118 mmHg; bp_crisis 191/120 mmHg; bp_stage2_repeated 145/94 mmHg; clinic_threshold 149/92 mmHg. These alerts are not produced by the wearable export.
Care gaps: CMS165: BP not controlled or no BP this period.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-28 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-17 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-06 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one.

#### FAM-09 Fictional Priya Noll
Readings: BP 113/71, glucose 92 mg/dL, heart rate 71, steps 8326, sleep 7.8 h, weight 137 lb.
Ground truth: screening_gap.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS2: Depression screening or follow-up plan due; CMS138: Tobacco screening or cessation intervention due.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-10 Fictional Owen Hart
Readings: BP 113/69, glucose 81 mg/dL, heart rate 68, steps 9672, sleep 7.8 h, weight 168 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

### Fictional Larkspur Rural Health
Open CareIQ alerts: 14. Open follow-up rows: 6.

#### FAM-11 Fictional Rhea Colm
Readings: BP 115/71, glucose 89 mg/dL, heart rate 64, steps 8766, sleep 7.1 h, weight 146 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-12 Fictional Marek Dunn
Readings: BP 149/90, glucose 103 mg/dL, heart rate 73, steps 5593, sleep 6.4 h, weight 188 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 142/87 mmHg; clinic_threshold 142/83 mmHg. These alerts are not produced by the wearable export.
Care gaps: CMS165: BP not controlled or no BP this period.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-16 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-14 Clinic alert (informational). A home reading matched one of the clinic alert rules. The clinic care team will review it.

#### FAM-13 Fictional Lumen Pree
Readings: BP 155/91, glucose 102 mg/dL, heart rate 75, steps 4159, sleep 6.1 h, weight 157 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 144/88 mmHg; clinic_threshold 140/86 mmHg. These alerts are not produced by the wearable export.
Care gaps: CMS165: BP not controlled or no BP this period; CMS124: Cervical screening due.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-10 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-07 Clinic alert (informational). A home reading matched one of the clinic alert rules. The clinic care team will review it.

#### FAM-14 Fictional Yorick Ames
Readings: BP 140/87, glucose 198 mg/dL, heart rate 84, steps 3324, sleep 6.1 h, weight 211 lb.
Ground truth: bp_stage2, glucose_high.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 142/90 mmHg; clinic_threshold 142/88 mmHg. These alerts are not produced by the wearable export.
Care gaps: CMS165: BP not controlled or no BP this period; CMS122: A1C over 9 or no A1C this period; CMS130: Colorectal screening due; CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-01 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-11-30 Clinic alert (informational). A home reading matched one of the clinic alert rules. The clinic care team will review it.

#### FAM-15 Fictional Soren Pike
Readings: BP 124/77, glucose 109 mg/dL, heart rate 69, steps 5684, sleep 6.7 h, weight 176 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: glucose_very_low 52 mg/dL; glucose_very_low 48 mg/dL; glucose_very_low 49 mg/dL. These alerts are not produced by the wearable export.
Care gaps: CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-22 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-13 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-04 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one.

#### FAM-16 Fictional Vesper Holt
Readings: BP 150/93, glucose 102 mg/dL, heart rate 85, steps 2720, sleep 6.1 h, weight 151 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_crisis 190/119 mmHg; bp_crisis 184/121 mmHg; bp_crisis 190/119 mmHg; bp_stage2_repeated 149/92 mmHg; clinic_threshold 150/96 mmHg. These alerts are not produced by the wearable export.
Care gaps: CMS165: BP not controlled or no BP this period; CMS125: Mammogram due.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: 2026-12-28 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-17 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one | 2026-12-06 Home reading out of range (critical). A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one.

#### FAM-17 Fictional Cora Wynn
Readings: BP 116/71, glucose 97 mg/dL, heart rate 67, steps 7705, sleep 7.4 h, weight 142 lb.
Ground truth: screening_gap.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS2: Depression screening or follow-up plan due; CMS138: Tobacco screening or cessation intervention due.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-18 Fictional Bram Ellison
Readings: BP 118/75, glucose 90 mg/dL, heart rate 69, steps 7930, sleep 7.7 h, weight 173 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-19 Fictional Tamsin Roe
Readings: BP 124/78, glucose 96 mg/dL, heart rate 68, steps 6981, sleep 6.8 h, weight 154 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-20 Fictional Quinn Adler
Readings: BP 111/69, glucose 85 mg/dL, heart rate 62, steps 8626, sleep 7.9 h, weight 171 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

## Catches
- FAM-03 blood_pressure: CareIQ has an open BP alert while today's reading is 150/87. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-04 blood_pressure: CareIQ has an open BP alert while today's reading is 152/91. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-08 blood_pressure: CareIQ has an open BP alert while today's reading is 147/90. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-09 screening_gap: UDS listed gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS2: Depression screening or follow-up plan due; CMS138: Tobacco screening or cessation intervention due Sources: https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/breast-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/cervical-cancer-screening
- FAM-12 blood_pressure: CareIQ has an open BP alert while today's reading is 149/90. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-13 blood_pressure: CareIQ has an open BP alert while today's reading is 155/91. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-14 blood_pressure: CareIQ has an open BP alert while today's reading is 140/87. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-16 blood_pressure: CareIQ has an open BP alert while today's reading is 150/93. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-17 screening_gap: UDS listed gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS2: Depression screening or follow-up plan due; CMS138: Tobacco screening or cessation intervention due Sources: https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/breast-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/cervical-cancer-screening

## Misses
- FAM-03 family_alert: GET /api/circle/alerts returned no new CareIQ family alert today for this high BP reading. The family page may still show an earlier Home reading out of range or Clinic alert. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-04 family_alert: GET /api/circle/alerts returned no new CareIQ family alert today for this high BP reading. The family page may still show an earlier Home reading out of range or Clinic alert. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-06 glucose: Ground truth glucose 200 mg/dL crossed CareIQ clinic default high glucose line of 180 mg/dL, which matches the ADA postprandial goal of under 180 mg/dL and CareIQ has no open glucose alert. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- FAM-08 family_alert: GET /api/circle/alerts returned no new CareIQ family alert today for this high BP reading. The family page may still show an earlier Home reading out of range or Clinic alert. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-12 family_alert: GET /api/circle/alerts returned no new CareIQ family alert today for this high BP reading. The family page may still show an earlier Home reading out of range or Clinic alert. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-13 family_alert: GET /api/circle/alerts returned no new CareIQ family alert today for this high BP reading. The family page may still show an earlier Home reading out of range or Clinic alert. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-14 glucose: Ground truth glucose 198 mg/dL crossed CareIQ clinic default high glucose line of 180 mg/dL, which matches the ADA postprandial goal of under 180 mg/dL and CareIQ has no open glucose alert. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- FAM-14 family_alert: GET /api/circle/alerts returned no new CareIQ family alert today for this high BP reading. The family page may still show an earlier Home reading out of range or Clinic alert. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-16 family_alert: GET /api/circle/alerts returned no new CareIQ family alert today for this high BP reading. The family page may still show an earlier Home reading out of range or Clinic alert. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings

## False alarms
None today.

## Wearables
Exports are simplified files in formats CareIQ's importer accepts. They are not full vendor archives.
Storage uses the encrypted summary shape and production wearable_data columns. The /api/onboard/upload route was not called because it needs a Next.js request scope and cookie session, and Next request storage is not available in this isolated simulation runtime.
Live wearable_data still allows only fitbit, apple_watch, garmin, samsung, google_fit, and generic. Other device names stay in the encrypted summary, and the column stores generic when the live check rejects the label.
Named fake devices: 20 of 20.
Export formats used: csv, json, xml, zip.
Device types used: apple_watch, dexcom, fitbit, garmin, google_fit, libre, omron, oura, polar, samsung, withings.
Exports imported today: 18. Stored summaries matching generated values: 18. Missed wear days: 2.
- FAM-01 Fictional Fitbit Charge 6 (fitbit, json, fitbit-FAM-01.json): parsed yes, stored match yes. Stored: heart rate 70, steps 8603, sleep 7.6 h, SpO2 97, HRV 45, weight 143 lb.
- FAM-02 Fictional Apple Watch Series 10 (apple_watch, zip, apple-health-FAM-02.zip): parsed yes, stored match yes. Stored: heart rate 72, steps 8247, sleep 7.1 h, SpO2 91, HRV 44, weight 178 lb.
- FAM-03 Fictional Garmin Venu 3 (garmin, csv, garmin-FAM-03.csv): parsed yes, stored match yes. Stored: heart rate 78, steps 5544, sleep 7 h, SpO2 97, HRV 43, weight 160 lb.
- FAM-04 Fictional Samsung Galaxy Watch 7 (samsung, csv, com.samsung.health.FAM-04.csv): parsed yes, stored match yes. Stored: heart rate 74, steps 4721, sleep 6.3 h, SpO2 97, HRV 44, weight 189 lb.
- FAM-05 Fictional Google Pixel Watch 3 (google_fit, json, Google Fit FAM-05.json): parsed yes, stored match yes. Stored: heart rate 79, steps 5132, sleep 6 h, SpO2 97, HRV 42, weight 173 lb.
- FAM-06 Fictional Omron Evolv cuff (omron, csv, omron-FAM-06.csv): parsed yes, stored match yes. Stored: heart rate 80, BP 139/85.
- FAM-07 Fictional Dexcom G7 meter export (dexcom, csv, dexcom-FAM-07.csv): parsed yes, stored match yes. Stored: glucose 106 mg/dL.
- FAM-08 Fictional Apple Watch Ultra 2 (apple_watch, xml, export.xml): parsed yes, stored match yes. Stored: heart rate 80, steps 4362, sleep 6.2 h, SpO2 97, HRV 42, weight 184 lb.
- FAM-09 Fictional Fitbit Sense 2 (fitbit, json): missed wear day.
- FAM-10 Fictional Garmin Forerunner 265 (garmin, csv, garmin-FAM-10.csv): parsed yes, stored match yes. Stored: heart rate 108, steps 9672, sleep 7.8 h, SpO2 97, HRV 34, weight 168 lb.
- FAM-11 Fictional Samsung Galaxy Watch 6 (samsung, csv, com.samsung.health.FAM-11.csv): parsed yes, stored match yes. Stored: heart rate 64, steps 8766, sleep 7.1 h, SpO2 97, HRV 47, weight 146 lb.
- FAM-12 Fictional Withings ScanWatch (withings, csv, withings-FAM-12.csv): parsed yes, stored match yes. Stored: heart rate 73, BP 149/90, weight 188 lb.
- FAM-13 Fictional Omron Platinum cuff (omron, csv, omron-FAM-13.csv): parsed yes, stored match yes. Stored: heart rate 75, BP 155/91.
- FAM-14 Fictional FreeStyle Libre 3 export (libre, csv, libre-FAM-14.csv): parsed yes, stored match yes. Stored: glucose 198 mg/dL.
- FAM-15 Fictional Fitbit Inspire 3 (fitbit, json, fitbit-FAM-15.json): parsed yes, stored match yes. Stored: heart rate 69, steps 3410, sleep 6.7 h, SpO2 97, HRV 45, weight 176 lb.
- FAM-16 Fictional Garmin Instinct 2 (garmin, csv, garmin-FAM-16.csv): parsed yes, stored match yes. Stored: heart rate 85, steps 2720, sleep 6.1 h, SpO2 97, HRV 41, weight 151 lb.
- FAM-17 Fictional Apple Watch SE (apple_watch, zip, apple-health-FAM-17.zip): parsed yes, stored match yes. Stored: heart rate 67, steps 7705, sleep 5.7 h, HRV 46, weight 142 lb.
- FAM-18 Fictional Samsung Galaxy Ring (samsung, csv): missed wear day.
- FAM-19 Fictional Oura Ring Gen 3 (oura, csv, oura-FAM-19.csv): parsed yes, stored match yes. Stored: heart rate 68, sleep 6.8 h, SpO2 97, HRV 46.
- FAM-20 Fictional Polar Vantage V3 (polar, csv, polar-FAM-20.csv): parsed yes, stored match yes. Stored: heart rate 62, steps 8626, sleep 7.9 h, SpO2 97, HRV 47, weight 171 lb.

### Wearable trend stories
- FAM-02 low_spo2: Stored SpO2 was 91 percent. WHO pulse oximetry guidance says a healthy person breathing air at sea level has SpO2 of 95 to 100 percent, and SpO2 under 90 percent is a clinical emergency. There is no CareIQ or CareCircle alert for this wearable metric. Sources: https://www.who.int/docs/default-source/patient-safety/pulse-oximetry/who-ps-pulse-oxymetry-training-manual-en.pdf
- FAM-10 rising_hr: Resting heart rate rose from 68 to 108 over 5 worn days. The latest value is over the AHA resting range of 60 to 100. There is no CareIQ or CareCircle alert for this wearable metric. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/the-facts-about-high-blood-pressure/all-about-heart-rate-pulse
- FAM-15 falling_steps: Steps fell from 5846 to 3410 over 5 worn days. The Physical Activity Guidelines discuss activity in minutes, not a published step cutoff, so this report treats the drop as a trend story rather than a diagnostic line. There is no CareIQ or CareCircle alert for this wearable metric. Sources: https://health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/current-guidelines
- FAM-17 poor_sleep: Stored sleep was 5.7 hours, under the CDC adult recommendation of 7 or more hours for this age. There is no CareIQ or CareCircle alert for this wearable metric. Sources: https://www.cdc.gov/sleep/about/index.html https://www.nhlbi.nih.gov/health/sleep/how-much-sleep

## App issues
Errors, broken flows, and gaps found while running CareIQ and CareCircle. These are reported here and are not fixed in this simulation change.
- [CareIQ] gap: An open clinic_threshold alert can hide a later glucose or BP threshold alert. raiseAlertForReading skips a new noncritical alert when the same rule is already open for that patient. BP and glucose both use clinic_threshold. Evidence: A high or low glucose reading had no open CareIQ glucose alert while a clinic_threshold alert could already be open.
- [CareIQ] gap: CareIQ and CareCircle have no alert for wearable resting heart rate. There is no CareIQ clinic alert and no CareCircle family alert for wearable resting heart rate. The CareIQ clinical dashboard can color heart rate above 100 and SpO2 below 95, and the CareCircle family page can color the same heart rate and SpO2 lines. Those colors are visual warnings, not alerts. Clinic alerts evaluate blood pressure and glucose from /api/clinic home readings only. Evidence: FAM-10: Resting heart rate rose from 68 to 108 over 5 worn days. The latest value is over the AHA resting range of 60 to 100.
- [CareIQ] gap: CareIQ and CareCircle have no alert for wearable steps. There is no CareIQ clinic alert and no CareCircle family alert for wearable steps. The CareIQ clinical dashboard can color heart rate above 100 and SpO2 below 95, and the CareCircle family page can color the same heart rate and SpO2 lines. Those colors are visual warnings, not alerts. Clinic alerts evaluate blood pressure and glucose from /api/clinic home readings only. Evidence: FAM-15: Steps fell from 5846 to 3410 over 5 worn days. The Physical Activity Guidelines discuss activity in minutes, not a published step cutoff, so this report treats the drop as a trend story rather than a diagnostic line.
- [CareIQ] gap: CareIQ and CareCircle have no alert for wearable sleep. There is no CareIQ clinic alert and no CareCircle family alert for wearable sleep. The CareIQ clinical dashboard can color heart rate above 100 and SpO2 below 95, and the CareCircle family page can color the same heart rate and SpO2 lines. Those colors are visual warnings, not alerts. Clinic alerts evaluate blood pressure and glucose from /api/clinic home readings only. Evidence: FAM-17: Stored sleep was 5.7 hours, under the CDC adult recommendation of 7 or more hours for this age.
- [CareIQ] gap: CareIQ and CareCircle have no alert for wearable SpO2. There is no CareIQ clinic alert and no CareCircle family alert for wearable SpO2. The CareIQ clinical dashboard can color heart rate above 100 and SpO2 below 95, and the CareCircle family page can color the same heart rate and SpO2 lines. Those colors are visual warnings, not alerts. Clinic alerts evaluate blood pressure and glucose from /api/clinic home readings only. Evidence: FAM-02: Stored SpO2 was 91 percent. WHO pulse oximetry guidance says a healthy person breathing air at sea level has SpO2 of 95 to 100 percent, and SpO2 under 90 percent is a clinical emergency.
- [CareIQ] gap: CareIQ and CareCircle have no alert for wearable HRV. There is no CareIQ clinic alert and no CareCircle family alert for wearable HRV. The CareIQ clinical dashboard can color heart rate above 100 and SpO2 below 95, and the CareCircle family page can color the same heart rate and SpO2 lines. Those colors are visual warnings, not alerts. Clinic alerts evaluate blood pressure and glucose from /api/clinic home readings only. Evidence: The gap remains while the apps have no alert for HRV. 15 assigned devices can export this metric.
- [CareIQ] gap: Wearable blood pressure and glucose do not reach CareIQ clinic alerts. Omron, Withings, Dexcom, and FreeStyle Libre exports are parsed and stored in wearable_data. Clinic alerts come only from home readings posted to /api/clinic. A matching clinic alert in this report is from that home reading path, not from the wearable export. Evidence: FAM-06 stored BP 139/85 from omron-FAM-06.csv | FAM-07 stored glucose 106 mg/dL from dexcom-FAM-07.csv | FAM-12 stored BP 149/90 from withings-FAM-12.csv | FAM-13 stored BP 155/91 from omron-FAM-13.csv | FAM-14 stored glucose 198 mg/dL from libre-FAM-14.csv

## Simulation probe notes
These notes come from probes the simulation ran. They are not scored as normal user flows.
- Simulation probe: CareCircle /api/alerts writes Blood Pressure and A1C rows into care_circle_alerts. CareIQ home readings do not call /api/alerts. The family page reads GET /api/circle/alerts. The simulation reads that route before the probe post so probe rows do not hide the CareIQ family alerts. Evidence: Probe posts run after the family alert read.
- Simulation probe: unsupported clinic reading kinds are stored as blood pressure. The clinic HTTP reading action stores any kind other than glucose as bp. The simulation posted heart rate, steps, sleep, and weight only as a probe. The clinic UI sends bp and glucose, so this is not scored as a normal user flow. Evidence: 4 probe posts. Example: PROBE-01 requested heart_rate and stored kind bp.
- Simulation probe: CareCircle /api/alerts does not evaluate home glucose. The simulation posted glucose to CareCircle /api/alerts. CareIQ home readings do not use that route. The family page reads GET /api/circle/alerts. Evidence: FAM-06 glucose 200 mg/dL. Probe metrics: none.
- Simulation probe: CareCircle /api/alerts uses strict greater-than 140/90. CareIQ does not post home vitals to CareCircle /api/alerts. The simulation posted this reading only as a probe. Family alerts come from care_circle_alerts rows written by notifyCircle and read by GET /api/circle/alerts. Evidence: FAM-14 BP 140/87. Probe flagged=false.
- Simulation probe: CareCircle /api/alerts does not evaluate home glucose. The simulation posted glucose to CareCircle /api/alerts. CareIQ home readings do not use that route. The family page reads GET /api/circle/alerts. Evidence: FAM-14 glucose 198 mg/dL. Probe metrics: none.

## Sources
- CDC NCHS Data Brief 511. Hypertension prevalence, awareness, treatment, and control among adults, August 2021 to August 2023. Crude adult prevalence 47.7 percent. https://www.cdc.gov/nchs/products/databriefs/db511.htm
- CDC National Diabetes Statistics Report. About 12.0 percent of the U.S. population had diagnosed or undiagnosed diabetes in the cited estimate. https://www.cdc.gov/diabetes/php/data-research/index.html
- American Heart Association. Understanding Blood Pressure Readings. Stage 2 is 140 or higher systolic or 90 or higher diastolic. Severe hypertension is higher than 180 and/or higher than 120. https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- American Diabetes Association. Diabetes diagnosis. A1C 6.5 percent or higher, fasting plasma glucose 126 mg/dL or higher. https://diabetes.org/about-diabetes/diagnosis
- American Diabetes Association. Understanding A1C. For most people living with diabetes, the ADA A1C target is 7 percent or less. https://diabetes.org/about-diabetes/a1c
- American Diabetes Association. Low blood glucose is usually below 70 mg/dL. https://diabetes.org/living-with-diabetes/treatment-care/hypoglycemia
- American Diabetes Association. Hyperglycemia page. If blood glucose is above 240 mg/dL, check urine for ketones. https://diabetes.org/living-with-diabetes/treatment-care/hyperglycemia
- ADA Standards of Care, Section 6. Level 2 hypoglycemia is below 54 mg/dL. Peak postprandial capillary plasma glucose goal for many nonpregnant adults is below 180 mg/dL. CGM time above range uses readings above 180 mg/dL. https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ PMID or PMC: PMC11040020
- CareIQ clinic default in src/lib/clinic/logic.ts. Home glucose high default is 180 mg/dL and low default is 70 mg/dL. This is an app default, not a published diagnostic cutoff. https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- CareIQ alert rule in src/lib/clinic/alerts/rules.ts. Glucose over 300 mg/dL is the app's very high rule. No public page reviewed for this report states 300 mg/dL as that exact cutoff. https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/alerts/rules.ts
- CareCircle /api/alerts flags A1C over 6.4. That is a CareCircle app default. ADA diagnosis uses 6.5 percent or higher. https://github.com/matpcul-tech/care-os/blob/main/src/app/api/alerts/route.ts
- CMS122v14 Diabetes: Glycemic Status Assessment Greater Than 9 percent. https://ecqi.healthit.gov/ecqm/ec/2026/cms0122v14
- CMS165v14 Controlling High Blood Pressure. Controlled means most recent BP below 140 systolic and below 90 diastolic. https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- USPSTF colorectal cancer screening. Grade A for ages 50 to 75. Grade B for ages 45 to 49. https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening
- USPSTF breast cancer screening. Mammogram every other year for women ages 40 to 74. Grade B. https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/breast-cancer-screening
- USPSTF cervical cancer screening. Grade A for women ages 21 to 65. https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/cervical-cancer-screening
- CDC About Sleep. Adults 18 to 60: 7 or more hours. Adults 61 to 64: 7 to 9 hours. Adults 65 and older: 7 to 8 hours. https://www.cdc.gov/sleep/about/index.html
- NHLBI How Much Sleep Is Enough. Experts recommend that adults sleep between 7 and 9 hours a night. Adults who sleep less than 7 hours a night may have more health issues. https://www.nhlbi.nih.gov/health/sleep/how-much-sleep
- American Heart Association. All About Heart Rate. A normal resting heart rate is between 60 and 100 beats per minute if you are sitting or lying and you are calm and feeling well. A resting heart rate over 100 may be tachycardia. https://www.heart.org/en/health-topics/high-blood-pressure/the-facts-about-high-blood-pressure/all-about-heart-rate-pulse
- WHO Pulse Oximetry Training Manual. A healthy individual breathing air at sea level has an arterial oxygen saturation of 95 to 100 percent. A saturation of less than 90 percent is a clinical emergency. https://www.who.int/docs/default-source/patient-safety/pulse-oximetry/who-ps-pulse-oxymetry-training-manual-en.pdf
- Physical Activity Guidelines for Americans, current guidelines page. The guidelines describe adult activity in minutes. This report does not treat a step count as a published diagnostic cutoff. https://health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/current-guidelines
