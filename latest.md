# Daily simulation report for 2027-01-01

SIMULATION ONLY. All patients, clinics, and readings are fictional.

This report is a software exercise. It is not clinical validation, not a diagnosis, and not a measure of real-world care quality.

History days on file before this report: 32.
Clinics: 2. Families: 20.
Hypertension flags in this fictional panel: 10 of 20 (50 percent).
Diabetes flags in this fictional panel: 5 of 20 (25 percent).

## Per clinic and family

### Fictional Willowbend Community Clinic
Open CareIQ alerts: 17. Open follow-up rows: 6.

#### FAM-01 Fictional Mira Solen
Readings: BP 115/70, glucose 83 mg/dL, heart rate 68, steps 7531, sleep 7.6 h, weight 143 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-02 Fictional Pavel Renner
Readings: BP 116/76, glucose 96 mg/dL, heart rate 76, steps 6879, sleep 7.1 h, weight 179 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-03 Fictional Hana Quill
Readings: BP 147/88, glucose 89 mg/dL, heart rate 71, steps 6527, sleep 6.8 h, weight 160 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 140/83 mmHg; clinic_threshold 140/81 mmHg. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-04 Fictional Theo Brant
Readings: BP 156/94, glucose 94 mg/dL, heart rate 80, steps 4635, sleep 6.5 h, weight 191 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 142/86 mmHg; clinic_threshold 141/84 mmHg. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-05 Fictional Sable Ivers
Readings: BP 135/83, glucose 182 mg/dL, heart rate 79, steps 4001, sleep 6 h, weight 173 lb.
Ground truth: glucose_high.
CareIQ clinic alerts from /api/clinic home readings: clinic_threshold 182 mg/dL. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-06 Fictional Corin Vale
Readings: BP 140/86, glucose 206 mg/dL, heart rate 80, steps 3846, sleep 6.2 h, weight 202 lb.
Ground truth: bp_stage2, glucose_high.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 141/87 mmHg; clinic_threshold 140/86 mmHg; clinic_threshold 183 mg/dL. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-07 Fictional Nia Calder
Readings: BP 117/72, glucose 104 mg/dL, heart rate 69, steps 6405, sleep 6.8 h, weight 149 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: glucose_very_low 49 mg/dL; glucose_very_low 49 mg/dL; glucose_very_low 52 mg/dL; glucose_very_low 52 mg/dL. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-08 Fictional Ellis Marlow
Readings: BP 148/91, glucose 97 mg/dL, heart rate 85, steps 4048, sleep 6.6 h, weight 184 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_crisis 187/118 mmHg; bp_crisis 185/118 mmHg; bp_crisis 191/120 mmHg; bp_stage2_repeated 145/94 mmHg; clinic_threshold 149/92 mmHg. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-09 Fictional Priya Noll
Readings: BP 112/70, glucose 94 mg/dL, heart rate 71, steps 8582, sleep 7.6 h, weight 137 lb.
Ground truth: screening_gap.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-10 Fictional Owen Hart
Readings: BP 107/69, glucose 90 mg/dL, heart rate 62, steps 8643, sleep 7.6 h, weight 169 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

### Fictional Larkspur Rural Health
Open CareIQ alerts: 16. Open follow-up rows: 5.

#### FAM-11 Fictional Rhea Colm
Readings: BP 116/70, glucose 84 mg/dL, heart rate 65, steps 7948, sleep 7.1 h, weight 144 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-12 Fictional Marek Dunn
Readings: BP 154/93, glucose 101 mg/dL, heart rate 78, steps 5240, sleep 6.4 h, weight 187 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 142/87 mmHg; clinic_threshold 142/83 mmHg. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-13 Fictional Lumen Pree
Readings: BP 155/92, glucose 101 mg/dL, heart rate 73, steps 3985, sleep 6.1 h, weight 157 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 144/88 mmHg; clinic_threshold 140/86 mmHg. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-14 Fictional Yorick Ames
Readings: BP 142/87, glucose 213 mg/dL, heart rate 84, steps 3941, sleep 5.7 h, weight 209 lb.
Ground truth: bp_stage2, glucose_high.
CareIQ clinic alerts from /api/clinic home readings: bp_stage2_repeated 142/90 mmHg; clinic_threshold 142/88 mmHg; clinic_threshold 181 mg/dL. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-15 Fictional Soren Pike
Readings: BP 125/76, glucose 106 mg/dL, heart rate 71, steps 7050, sleep 6.9 h, weight 177 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: glucose_very_low 52 mg/dL; glucose_very_low 48 mg/dL; glucose_very_low 49 mg/dL; glucose_very_low 51 mg/dL. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-16 Fictional Vesper Holt
Readings: BP 149/93, glucose 99 mg/dL, heart rate 88, steps 3241, sleep 5.9 h, weight 151 lb.
Ground truth: bp_stage2.
CareIQ clinic alerts from /api/clinic home readings: bp_crisis 190/119 mmHg; bp_crisis 184/121 mmHg; bp_crisis 190/119 mmHg; bp_stage2_repeated 149/92 mmHg; clinic_threshold 150/96 mmHg. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: yes.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-17 Fictional Cora Wynn
Readings: BP 120/72, glucose 85 mg/dL, heart rate 74, steps 7645, sleep 7.4 h, weight 142 lb.
Ground truth: screening_gap.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-18 Fictional Bram Ellison
Readings: BP 121/74, glucose 99 mg/dL, heart rate 73, steps 8046, sleep 7.5 h, weight 171 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-19 Fictional Tamsin Roe
Readings: BP 122/78, glucose 98 mg/dL, heart rate 74, steps 7369, sleep 7.2 h, weight 154 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

#### FAM-20 Fictional Quinn Adler
Readings: BP 112/70, glucose 91 mg/dL, heart rate 68, steps 9014, sleep 7.7 h, weight 169 lb.
Ground truth: no flagged problem today.
CareIQ clinic alerts from /api/clinic home readings: none. These alerts are not produced by the wearable export.
Care gaps: none.
Follow-up list: no.
Family alerts the caregiver sees from GET /api/circle/alerts: none.

## Catches
- FAM-03 blood_pressure: CareIQ has an open BP alert while today's reading is 147/88. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-04 blood_pressure: CareIQ has an open BP alert while today's reading is 156/94. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-05 glucose: CareIQ has an open glucose alert while today's reading is 182 mg/dL. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- FAM-06 blood_pressure: CareIQ has an open BP alert while today's reading is 140/86. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-06 glucose: CareIQ has an open glucose alert while today's reading is 206 mg/dL. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- FAM-08 blood_pressure: CareIQ has an open BP alert while today's reading is 148/91. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-12 blood_pressure: CareIQ has an open BP alert while today's reading is 154/93. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-13 blood_pressure: CareIQ has an open BP alert while today's reading is 155/92. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-14 blood_pressure: CareIQ has an open BP alert while today's reading is 142/87. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-14 glucose: CareIQ has an open glucose alert while today's reading is 213 mg/dL. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- FAM-16 blood_pressure: CareIQ has an open BP alert while today's reading is 149/93. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14

## Misses
- FAM-03 family_alert: Miss: this flagged blood pressure problem has no family alert at all. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-04 family_alert: Miss: this flagged blood pressure problem has no family alert at all. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-05 family_alert: Miss: this flagged glucose problem has no family alert at all. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- FAM-06 family_alert: Miss: this flagged blood pressure problem has no family alert at all. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-06 family_alert: Miss: this flagged glucose problem has no family alert at all. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- FAM-08 family_alert: Miss: this flagged blood pressure problem has no family alert at all. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-09 screening_gap: Screening gap ground truth was not listed on the UDS panel. Sources: https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/breast-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/cervical-cancer-screening
- FAM-12 family_alert: Miss: this flagged blood pressure problem has no family alert at all. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-13 family_alert: Miss: this flagged blood pressure problem has no family alert at all. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-14 family_alert: Miss: this flagged blood pressure problem has no family alert at all. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-14 family_alert: Miss: this flagged glucose problem has no family alert at all. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- FAM-16 family_alert: Miss: this flagged blood pressure problem has no family alert at all. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-17 screening_gap: Screening gap ground truth was not listed on the UDS panel. Sources: https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/breast-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/cervical-cancer-screening

## False alarms
None today.

## Family alert delivery
SIMULATION ONLY. CAREIQ_CIRCLE_ALERT_SENDING stays off. No SMS or email is sent.
Critical alerts with a dry run: 2.
Texts that would have been sent: 2.
Viewers skipped: 2. Not opted in: 2. Opted out: 2. Held by the repeat limit: 0.
Live sends recorded: 0. This must stay 0.

## Wearables
Exports are simplified files in formats CareIQ's importer accepts. They are not full vendor archives.
Storage uses the encrypted summary shape and production wearable_data columns. The /api/onboard/upload route was not called because it needs a Next.js request scope and cookie session, and Next request storage is not available in this isolated simulation runtime.
Live wearable_data still allows only fitbit, apple_watch, garmin, samsung, google_fit, and generic. Other device names stay in the encrypted summary, and the column stores generic when the live check rejects the label.
Named fake devices: 20 of 20.
Export formats used: csv, json, xml, zip.
Device types used: apple_watch, dexcom, fitbit, garmin, google_fit, libre, omron, oura, polar, samsung, withings.
Exports imported today: 20. Stored summaries matching generated values: 20. Missed wear days: 0.
- FAM-01 Fictional Fitbit Charge 6 (fitbit, json, fitbit-FAM-01.json): parsed yes, stored match yes. Stored: heart rate 68, steps 7531, sleep 7.6 h, SpO2 97, HRV 46, weight 143 lb.
- FAM-02 Fictional Apple Watch Series 10 (apple_watch, zip, apple-health-FAM-02.zip): parsed yes, stored match yes. Stored: heart rate 76, steps 6879, sleep 7.1 h, SpO2 97, HRV 43, weight 179 lb.
- FAM-03 Fictional Garmin Venu 3 (garmin, csv, garmin-FAM-03.csv): parsed yes, stored match yes. Stored: heart rate 71, steps 6527, sleep 6.8 h, SpO2 97, HRV 45, weight 160 lb.
- FAM-04 Fictional Samsung Galaxy Watch 7 (samsung, csv, com.samsung.health.FAM-04.csv): parsed yes, stored match yes. Stored: heart rate 80, steps 4635, sleep 6.5 h, SpO2 97, HRV 42, weight 191 lb.
- FAM-05 Fictional Google Pixel Watch 3 (google_fit, json, Google Fit FAM-05.json): parsed yes, stored match yes. Stored: heart rate 79, steps 4001, sleep 6 h, SpO2 97, HRV 42, weight 173 lb.
- FAM-06 Fictional Omron Evolv cuff (omron, csv, omron-FAM-06.csv): parsed yes, stored match yes. Stored: heart rate 80, BP 140/86.
- FAM-07 Fictional Dexcom G7 meter export (dexcom, csv, dexcom-FAM-07.csv): parsed yes, stored match yes. Stored: glucose 104 mg/dL.
- FAM-08 Fictional Apple Watch Ultra 2 (apple_watch, xml, export.xml): parsed yes, stored match yes. Stored: heart rate 85, steps 4048, sleep 6.6 h, SpO2 97, HRV 41, weight 184 lb.
- FAM-09 Fictional Fitbit Sense 2 (fitbit, json, fitbit-FAM-09.json): parsed yes, stored match yes. Stored: heart rate 71, steps 8582, sleep 7.6 h, SpO2 97, HRV 45, weight 137 lb.
- FAM-10 Fictional Garmin Forerunner 265 (garmin, csv, garmin-FAM-10.csv): parsed yes, stored match yes. Stored: heart rate 62, steps 8643, sleep 7.6 h, SpO2 97, HRV 47, weight 169 lb.
- FAM-11 Fictional Samsung Galaxy Watch 6 (samsung, csv, com.samsung.health.FAM-11.csv): parsed yes, stored match yes. Stored: heart rate 65, steps 7948, sleep 7.1 h, SpO2 97, HRV 47, weight 144 lb.
- FAM-12 Fictional Withings BPM Connect cuff (withings, csv, withings-FAM-12.csv): parsed yes, stored match yes. Stored: heart rate 78, BP 154/93.
- FAM-13 Fictional Omron Platinum cuff (omron, csv, omron-FAM-13.csv): parsed yes, stored match yes. Stored: heart rate 73, BP 155/92.
- FAM-14 Fictional FreeStyle Libre 3 export (libre, csv, libre-FAM-14.csv): parsed yes, stored match yes. Stored: glucose 213 mg/dL.
- FAM-15 Fictional Fitbit Inspire 3 (fitbit, json, fitbit-FAM-15.json): parsed yes, stored match yes. Stored: heart rate 71, steps 7050, sleep 6.9 h, SpO2 97, HRV 45, weight 177 lb.
- FAM-16 Fictional Garmin Instinct 2 (garmin, csv, garmin-FAM-16.csv): parsed yes, stored match yes. Stored: heart rate 88, steps 3241, sleep 5.9 h, SpO2 97, HRV 40, weight 151 lb.
- FAM-17 Fictional Apple Watch SE (apple_watch, zip, apple-health-FAM-17.zip): parsed yes, stored match yes. Stored: heart rate 74, steps 7645, sleep 7.4 h, HRV 44, weight 142 lb.
- FAM-18 Fictional Samsung Galaxy Ring (samsung, csv, com.samsung.health.FAM-18.csv): parsed yes, stored match yes. Stored: heart rate 73, sleep 7.5 h, SpO2 97, HRV 44.
- FAM-19 Fictional Oura Ring Gen 3 (oura, csv, oura-FAM-19.csv): parsed yes, stored match yes. Stored: heart rate 74, sleep 7.2 h, SpO2 97, HRV 44.
- FAM-20 Fictional Polar Vantage V3 (polar, csv, polar-FAM-20.csv): parsed yes, stored match yes. Stored: heart rate 68, steps 9014, sleep 7.7 h, SpO2 97, HRV 46, weight 169 lb.

### Wearable trend stories
No wearable trend story crossed its cited line today.

## App issues
Errors, broken flows, and gaps found while running CareIQ and CareCircle. These are reported here and are not fixed in this simulation change.
- [CareCircle] error: Family alert read failed. GET /api/circle/alerts did not return 200 for a fictional caregiver. Evidence: FAM-01 status 0
- [CareCircle] error: CareCircle worker error. TypeError: Cannot read properties of undefined (reading 'setTypeParser')
    at bcrypt (/home/runner/work/CareIQ/CareIQ/simulation/.cache/care-os/src/lib/neon-compat.ts:6:7)
    at Object.<anonymous> (/home/runner/work/CareIQ/CareIQ/simulation/.cache/care-os/src/lib/neon-compat.ts:500:23)
    at Module._compile (node:internal/modules/cjs/loader:1781:14)
    at Object.transformer (/home/runner/work/CareIQ/CareIQ/node_modules/tsx/dist/register-B1c7OH6V.cjs:22:2188)
    at Module.load (node:interna Evidence: Worker process output
- [CareIQ] gap: CareIQ and CareCircle have no alert for wearable resting heart rate, steps, sleep, SpO2, HRV. There is no CareIQ clinic alert and no CareCircle family alert for these wearable metrics. The CareIQ clinical dashboard and the CareCircle family page can color heart rate above 100 and SpO2 below 95. Those colors are visual warnings, not alerts. Evidence: The gap remains while the apps have no alert for resting heart rate, steps, sleep, SpO2, HRV.
- [CareIQ] gap: Wearable blood pressure and glucose do not reach CareIQ clinic alerts. Omron, Withings, Dexcom, and FreeStyle Libre exports are parsed and stored in wearable_data. Clinic alerts come only from home readings posted to /api/clinic. A matching clinic alert in this report is from that home reading path, not from the wearable export. Evidence: FAM-06 stored BP 140/86 from omron-FAM-06.csv | FAM-07 stored glucose 104 mg/dL from dexcom-FAM-07.csv | FAM-12 stored BP 154/93 from withings-FAM-12.csv | FAM-13 stored BP 155/92 from omron-FAM-13.csv | FAM-14 stored glucose 213 mg/dL from libre-FAM-14.csv

## Simulation probe notes
These notes come from probes the simulation ran. They are not scored as normal user flows.
- Simulation probe: CareCircle /api/alerts writes Blood Pressure and A1C rows into care_circle_alerts. CareIQ home readings do not call /api/alerts. The family page reads GET /api/circle/alerts. The simulation reads that route before the probe post so probe rows do not hide the CareIQ family alerts. Evidence: Probe posts run after the family alert read.
- Simulation probe: unsupported clinic reading kinds are stored as blood pressure. The clinic HTTP reading action stores any kind other than glucose as bp. The simulation posted heart rate, steps, sleep, and weight only as a probe. The clinic UI sends bp and glucose, so this is not scored as a normal user flow. Evidence: 4 probe posts. Example: PROBE-01 requested heart_rate and stored kind bp.
- Simulation probe: CareCircle /api/alerts uses strict greater-than 140/90. CareIQ does not post home vitals to CareCircle /api/alerts. The simulation posted this reading only as a probe. Family alerts come from care_circle_alerts rows written by notifyCircle and read by GET /api/circle/alerts. Evidence: FAM-06 BP 140/86. Probe flagged=false.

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
