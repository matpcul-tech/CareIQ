/**
 * Cited public sources used by the daily simulation report.
 * A source is attached only when it supports the claim next to it.
 * CareIQ or CareCircle defaults that are not a published cutoff are labeled as app defaults.
 * This simulation is not clinical validation.
 */

export interface Source {
  id: string;
  label: string;
  url: string;
  pmid?: string;
}

export const SOURCES: Record<string, Source> = {
  nhanes_htn: {
    id: "nhanes_htn",
    label: "CDC NCHS Data Brief 511. Hypertension prevalence, awareness, treatment, and control among adults, August 2021 to August 2023. Crude adult prevalence 47.7 percent.",
    url: "https://www.cdc.gov/nchs/products/databriefs/db511.htm",
  },
  cdc_dm: {
    id: "cdc_dm",
    label: "CDC National Diabetes Statistics Report. About 12.0 percent of the U.S. population had diagnosed or undiagnosed diabetes in the cited estimate.",
    url: "https://www.cdc.gov/diabetes/php/data-research/index.html",
  },
  aha_bp: {
    id: "aha_bp",
    label: "American Heart Association. Understanding Blood Pressure Readings. Stage 2 is 140 or higher systolic or 90 or higher diastolic. Severe hypertension is higher than 180 and/or higher than 120.",
    url: "https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings",
  },
  ada_dx: {
    id: "ada_dx",
    label: "American Diabetes Association. Diabetes diagnosis. A1C 6.5 percent or higher, fasting plasma glucose 126 mg/dL or higher.",
    url: "https://diabetes.org/about-diabetes/diagnosis",
  },
  ada_a1c: {
    id: "ada_a1c",
    label: "American Diabetes Association. Understanding A1C. For most people living with diabetes, the ADA A1C target is 7 percent or less.",
    url: "https://diabetes.org/about-diabetes/a1c",
  },
  ada_hypo: {
    id: "ada_hypo",
    label: "American Diabetes Association. Low blood glucose is usually below 70 mg/dL.",
    url: "https://diabetes.org/living-with-diabetes/treatment-care/hypoglycemia",
  },
  ada_hyper: {
    id: "ada_hyper",
    label: "American Diabetes Association. Hyperglycemia page. If blood glucose is above 240 mg/dL, check urine for ketones.",
    url: "https://diabetes.org/living-with-diabetes/treatment-care/hyperglycemia",
  },
  ada_soc6: {
    id: "ada_soc6",
    label: "ADA Standards of Care, Section 6. Level 2 hypoglycemia is below 54 mg/dL. Peak postprandial capillary plasma glucose goal for many nonpregnant adults is below 180 mg/dL. CGM time above range uses readings above 180 mg/dL.",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/",
    pmid: "PMC11040020",
  },
  careiq_glucose_default: {
    id: "careiq_glucose_default",
    label: "CareIQ clinic default in src/lib/clinic/logic.ts. Home glucose high default is 180 mg/dL and low default is 70 mg/dL. This is an app default, not a published diagnostic cutoff.",
    url: "https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/logic.ts",
  },
  careiq_glucose_very_high: {
    id: "careiq_glucose_very_high",
    label: "CareIQ alert rule in src/lib/clinic/alerts/rules.ts. Glucose over 300 mg/dL is the app's very high rule. No public page reviewed for this report states 300 mg/dL as that exact cutoff.",
    url: "https://github.com/matpcul-tech/CareIQ/blob/main/src/lib/clinic/alerts/rules.ts",
  },
  carecircle_a1c_default: {
    id: "carecircle_a1c_default",
    label: "CareCircle /api/alerts flags A1C over 6.4. That is a CareCircle app default. ADA diagnosis uses 6.5 percent or higher.",
    url: "https://github.com/matpcul-tech/care-os/blob/main/src/app/api/alerts/route.ts",
  },
  cms122: {
    id: "cms122",
    label: "CMS122v14 Diabetes: Glycemic Status Assessment Greater Than 9 percent.",
    url: "https://ecqi.healthit.gov/ecqm/ec/2026/cms0122v14",
  },
  cms165: {
    id: "cms165",
    label: "CMS165v14 Controlling High Blood Pressure. Controlled means most recent BP below 140 systolic and below 90 diastolic.",
    url: "https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14",
  },
  uspstf_crc: {
    id: "uspstf_crc",
    label: "USPSTF colorectal cancer screening. Grade A for ages 50 to 75. Grade B for ages 45 to 49.",
    url: "https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening",
  },
  uspstf_breast: {
    id: "uspstf_breast",
    label: "USPSTF breast cancer screening. Mammogram every other year for women ages 40 to 74. Grade B.",
    url: "https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/breast-cancer-screening",
  },
  uspstf_cervical: {
    id: "uspstf_cervical",
    label: "USPSTF cervical cancer screening. Grade A for women ages 21 to 65.",
    url: "https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/cervical-cancer-screening",
  },
  cdc_sleep: {
    id: "cdc_sleep",
    label: "CDC About Sleep. Adults 18 to 60: 7 or more hours. Adults 61 to 64: 7 to 9 hours. Adults 65 and older: 7 to 8 hours.",
    url: "https://www.cdc.gov/sleep/about/index.html",
  },
  nhlbi_sleep: {
    id: "nhlbi_sleep",
    label: "NHLBI How Much Sleep Is Enough. Experts recommend that adults sleep between 7 and 9 hours a night. Adults who sleep less than 7 hours a night may have more health issues.",
    url: "https://www.nhlbi.nih.gov/health/sleep/how-much-sleep",
  },
  aha_hr: {
    id: "aha_hr",
    label: "American Heart Association. All About Heart Rate. A normal resting heart rate is between 60 and 100 beats per minute if you are sitting or lying and you are calm and feeling well. A resting heart rate over 100 may be tachycardia.",
    url: "https://www.heart.org/en/health-topics/high-blood-pressure/the-facts-about-high-blood-pressure/all-about-heart-rate-pulse",
  },
  who_spo2: {
    id: "who_spo2",
    label: "WHO Pulse Oximetry Training Manual. A healthy individual breathing air at sea level has an arterial oxygen saturation of 95 to 100 percent. A saturation of less than 90 percent is a clinical emergency.",
    url: "https://www.who.int/docs/default-source/patient-safety/pulse-oximetry/who-ps-pulse-oxymetry-training-manual-en.pdf",
  },
  hhs_pa: {
    id: "hhs_pa",
    label: "Physical Activity Guidelines for Americans, current guidelines page. The guidelines describe adult activity in minutes. This report does not treat a step count as a published diagnostic cutoff.",
    url: "https://health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/current-guidelines",
  },
};

export function cite(id: keyof typeof SOURCES): string {
  const s = SOURCES[id];
  return `${s.label} ${s.url}`;
}

export function glucoseSourceIds(reading: { glucose: number; groundTruth: { glucoseLow: boolean; glucoseHighClinic: boolean; glucoseVeryHigh: boolean } }): string[] {
  if (reading.groundTruth.glucoseLow) return ["ada_hypo", "ada_soc6"];
  if (reading.groundTruth.glucoseVeryHigh) return ["ada_hyper", "careiq_glucose_very_high"];
  if (reading.groundTruth.glucoseHighClinic) return ["ada_soc6", "careiq_glucose_default"];
  return ["careiq_glucose_default"];
}
