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
CareIQ alerts: none.
Care gaps: none.
Follow-up list: no.
CareCircle family alerts fired today: none.

#### FAM-02 Fictional Pavel Renner
Readings: BP 117/75, glucose 95 mg/dL, heart rate 72, steps 8247, sleep 7.1 h, weight 178 lb.
Ground truth: no flagged problem today.
CareIQ alerts: none.
Care gaps: none.
Follow-up list: no.
CareCircle family alerts fired today: none.

#### FAM-03 Fictional Hana Quill
Readings: BP 150/87, glucose 98 mg/dL, heart rate 78, steps 5544, sleep 7 h, weight 160 lb.
Ground truth: bp_stage2.
CareIQ alerts: bp_stage2_repeated 140/83 mmHg; clinic_threshold 140/81 mmHg.
Care gaps: CMS165: BP not controlled or no BP this period.
Follow-up list: yes.
CareCircle family alerts fired today: Blood Pressure.

#### FAM-04 Fictional Theo Brant
Readings: BP 152/91, glucose 101 mg/dL, heart rate 74, steps 4721, sleep 6.3 h, weight 189 lb.
Ground truth: bp_stage2.
CareIQ alerts: bp_stage2_repeated 142/86 mmHg; clinic_threshold 141/84 mmHg.
Care gaps: CMS165: BP not controlled or no BP this period.
Follow-up list: yes.
CareCircle family alerts fired today: Blood Pressure.

#### FAM-05 Fictional Sable Ivers
Readings: BP 139/84, glucose 176 mg/dL, heart rate 79, steps 5132, sleep 6 h, weight 173 lb.
Ground truth: no flagged problem today.
CareIQ alerts: clinic_threshold 182 mg/dL.
Care gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
CareCircle family alerts fired today: A1C.

#### FAM-06 Fictional Corin Vale
Readings: BP 139/85, glucose 200 mg/dL, heart rate 80, steps 4804, sleep 6 h, weight 200 lb.
Ground truth: glucose_high.
CareIQ alerts: bp_stage2_repeated 141/87 mmHg; clinic_threshold 140/86 mmHg.
Care gaps: CMS122: A1C over 9 or no A1C this period; CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
CareCircle family alerts fired today: Blood Pressure; A1C.

#### FAM-07 Fictional Nia Calder
Readings: BP 118/73, glucose 106 mg/dL, heart rate 72, steps 6670, sleep 7.2 h, weight 149 lb.
Ground truth: no flagged problem today.
CareIQ alerts: glucose_very_low 49 mg/dL; glucose_very_low 49 mg/dL; glucose_very_low 52 mg/dL.
Care gaps: CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
CareCircle family alerts fired today: A1C.

#### FAM-08 Fictional Ellis Marlow
Readings: BP 147/90, glucose 99 mg/dL, heart rate 80, steps 4362, sleep 6.2 h, weight 184 lb.
Ground truth: bp_stage2.
CareIQ alerts: bp_crisis 187/118 mmHg; bp_crisis 185/118 mmHg; bp_crisis 191/120 mmHg; bp_stage2_repeated 145/94 mmHg; clinic_threshold 149/92 mmHg.
Care gaps: CMS165: BP not controlled or no BP this period.
Follow-up list: yes.
CareCircle family alerts fired today: Blood Pressure.

#### FAM-09 Fictional Priya Noll
Readings: BP 113/71, glucose 92 mg/dL, heart rate 71, steps 8326, sleep 7.8 h, weight 137 lb.
Ground truth: screening_gap.
CareIQ alerts: none.
Care gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS2: Depression screening or follow-up plan due; CMS138: Tobacco screening or cessation intervention due.
Follow-up list: yes.
CareCircle family alerts fired today: none.

#### FAM-10 Fictional Owen Hart
Readings: BP 113/69, glucose 81 mg/dL, heart rate 68, steps 9672, sleep 7.8 h, weight 168 lb.
Ground truth: no flagged problem today.
CareIQ alerts: none.
Care gaps: none.
Follow-up list: no.
CareCircle family alerts fired today: none.

### Fictional Larkspur Rural Health
Open CareIQ alerts: 14. Open follow-up rows: 6.

#### FAM-11 Fictional Rhea Colm
Readings: BP 115/71, glucose 89 mg/dL, heart rate 64, steps 8766, sleep 7.1 h, weight 146 lb.
Ground truth: no flagged problem today.
CareIQ alerts: none.
Care gaps: none.
Follow-up list: no.
CareCircle family alerts fired today: none.

#### FAM-12 Fictional Marek Dunn
Readings: BP 149/90, glucose 103 mg/dL, heart rate 73, steps 5593, sleep 6.4 h, weight 188 lb.
Ground truth: bp_stage2.
CareIQ alerts: bp_stage2_repeated 142/87 mmHg; clinic_threshold 142/83 mmHg.
Care gaps: CMS165: BP not controlled or no BP this period.
Follow-up list: yes.
CareCircle family alerts fired today: Blood Pressure.

#### FAM-13 Fictional Lumen Pree
Readings: BP 155/91, glucose 102 mg/dL, heart rate 75, steps 4159, sleep 6.1 h, weight 157 lb.
Ground truth: bp_stage2.
CareIQ alerts: bp_stage2_repeated 144/88 mmHg; clinic_threshold 140/86 mmHg.
Care gaps: CMS165: BP not controlled or no BP this period; CMS124: Cervical screening due.
Follow-up list: yes.
CareCircle family alerts fired today: Blood Pressure.

#### FAM-14 Fictional Yorick Ames
Readings: BP 140/87, glucose 198 mg/dL, heart rate 84, steps 3324, sleep 6.1 h, weight 211 lb.
Ground truth: bp_stage2, glucose_high.
CareIQ alerts: bp_stage2_repeated 142/90 mmHg; clinic_threshold 142/88 mmHg.
Care gaps: CMS165: BP not controlled or no BP this period; CMS122: A1C over 9 or no A1C this period; CMS130: Colorectal screening due; CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
CareCircle family alerts fired today: A1C; Blood Pressure.

#### FAM-15 Fictional Soren Pike
Readings: BP 124/77, glucose 109 mg/dL, heart rate 69, steps 5684, sleep 6.7 h, weight 176 lb.
Ground truth: no flagged problem today.
CareIQ alerts: glucose_very_low 52 mg/dL; glucose_very_low 48 mg/dL; glucose_very_low 49 mg/dL.
Care gaps: CMS951: Kidney tests due (eGFR and urine albumin-creatinine ratio).
Follow-up list: yes.
CareCircle family alerts fired today: A1C.

#### FAM-16 Fictional Vesper Holt
Readings: BP 150/93, glucose 102 mg/dL, heart rate 85, steps 2720, sleep 6.1 h, weight 151 lb.
Ground truth: bp_stage2.
CareIQ alerts: bp_crisis 190/119 mmHg; bp_crisis 184/121 mmHg; bp_crisis 190/119 mmHg; bp_stage2_repeated 149/92 mmHg; clinic_threshold 150/96 mmHg.
Care gaps: CMS165: BP not controlled or no BP this period; CMS125: Mammogram due.
Follow-up list: yes.
CareCircle family alerts fired today: Blood Pressure.

#### FAM-17 Fictional Cora Wynn
Readings: BP 116/71, glucose 97 mg/dL, heart rate 67, steps 7705, sleep 7.4 h, weight 142 lb.
Ground truth: screening_gap.
CareIQ alerts: none.
Care gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS2: Depression screening or follow-up plan due; CMS138: Tobacco screening or cessation intervention due.
Follow-up list: yes.
CareCircle family alerts fired today: none.

#### FAM-18 Fictional Bram Ellison
Readings: BP 118/75, glucose 90 mg/dL, heart rate 69, steps 7930, sleep 7.7 h, weight 173 lb.
Ground truth: no flagged problem today.
CareIQ alerts: none.
Care gaps: none.
Follow-up list: no.
CareCircle family alerts fired today: none.

#### FAM-19 Fictional Tamsin Roe
Readings: BP 124/78, glucose 96 mg/dL, heart rate 68, steps 6981, sleep 6.8 h, weight 154 lb.
Ground truth: no flagged problem today.
CareIQ alerts: none.
Care gaps: none.
Follow-up list: no.
CareCircle family alerts fired today: none.

#### FAM-20 Fictional Quinn Adler
Readings: BP 111/69, glucose 85 mg/dL, heart rate 62, steps 8626, sleep 7.9 h, weight 171 lb.
Ground truth: no flagged problem today.
CareIQ alerts: none.
Care gaps: none.
Follow-up list: no.
CareCircle family alerts fired today: none.

## Catches
- FAM-03 blood_pressure: CareIQ has an open BP alert while today's reading is 150/87. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-03 family_alert: CareCircle fired today: Blood Pressure. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-04 blood_pressure: CareIQ has an open BP alert while today's reading is 152/91. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-04 family_alert: CareCircle fired today: Blood Pressure. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-08 blood_pressure: CareIQ has an open BP alert while today's reading is 147/90. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-08 family_alert: CareCircle fired today: Blood Pressure. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-09 screening_gap: UDS listed gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS2: Depression screening or follow-up plan due; CMS138: Tobacco screening or cessation intervention due Sources: https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/breast-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/cervical-cancer-screening
- FAM-12 blood_pressure: CareIQ has an open BP alert while today's reading is 149/90. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-12 family_alert: CareCircle fired today: Blood Pressure. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-13 blood_pressure: CareIQ has an open BP alert while today's reading is 155/91. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-13 family_alert: CareCircle fired today: Blood Pressure. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-14 blood_pressure: CareIQ has an open BP alert while today's reading is 140/87. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-14 family_alert: CareCircle fired today: Blood Pressure. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-16 blood_pressure: CareIQ has an open BP alert while today's reading is 150/93. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14
- FAM-16 family_alert: CareCircle fired today: Blood Pressure. Sources: https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings
- FAM-17 screening_gap: UDS listed gaps: CMS125: Mammogram due; CMS130: Colorectal screening due; CMS124: Cervical screening due; CMS2: Depression screening or follow-up plan due; CMS138: Tobacco screening or cessation intervention due Sources: https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/breast-cancer-screening https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/cervical-cancer-screening

## Misses
- FAM-06 glucose: Ground truth glucose 200 mg/dL crossed CareIQ clinic default high glucose line of 180 mg/dL, which matches the ADA postprandial goal of under 180 mg/dL and CareIQ has no open glucose alert. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts
- FAM-14 glucose: Ground truth glucose 198 mg/dL crossed CareIQ clinic default high glucose line of 180 mg/dL, which matches the ADA postprandial goal of under 180 mg/dL and CareIQ has no open glucose alert. Sources: https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/ https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts

## False alarms
None today.

## App issues
Errors, broken flows, and gaps found while running CareIQ and CareCircle. These are reported here and are not fixed in this simulation change.
- [CareCircle] gap: CareCircle /api/alerts does not evaluate home glucose. The simulation posted glucose to CareCircle /api/alerts. The signed intake evaluates A1C, LDL, and blood pressure only, so the glucose value was ignored. Evidence: FAM-06 glucose 200 mg/dL. CareCircle metrics: none.
- [CareCircle] gap: CareCircle alert intake uses strict greater-than 140/90. CareIQ clinic thresholds flag BP at or above 140/90. CareCircle /api/alerts flags only values over 140 systolic or over 90 diastolic. Evidence: FAM-14 BP 140/87. CareCircle flagged=false.
- [CareIQ] gap: An open clinic_threshold alert can hide a later glucose or BP threshold alert. raiseAlertForReading skips a new noncritical alert when the same rule is already open for that patient. BP and glucose both use clinic_threshold. Evidence: A high or low glucose reading had no open CareIQ glucose alert while a clinic_threshold alert could already be open.

## Simulation probe notes
These notes come from probes the simulation ran. They are not scored as normal user flows.
- Simulation probe: unsupported clinic reading kinds are stored as blood pressure. The clinic HTTP reading action stores any kind other than glucose as bp. The simulation posted heart rate, steps, sleep, and weight only as a probe. The clinic UI sends bp and glucose, so this is not scored as a normal user flow. Evidence: 4 probe posts. Example: PROBE-01 requested heart_rate and stored kind bp.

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
- CDC About Sleep. Adults 18 to 60: 7 or more hours. https://www.cdc.gov/sleep/about/index.html
