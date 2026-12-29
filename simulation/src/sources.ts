/**
 * Cited public sources used by the daily simulation report.
 * Every threshold or research claim in the report points at one of these.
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
    label: "CDC NCHS Data Brief 511. Hypertension prevalence, awareness, treatment, and control among adults, August 2021 to August 2023. Crude adult prevalence 47.7 percent. Age 18 to 39: 23.4 percent. Age 40 to 59: 52.5 percent. Age 60 and older: 71.6 percent. Hypertension defined as SBP at least 130 or DBP at least 80, or BP medication.",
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
  ada_soc6: {
    id: "ada_soc6",
    label: "ADA Standards of Care, Section 6, Glycemic Goals and Hypoglycemia. Level 1 hypoglycemia is below 70 and at least 54 mg/dL. Level 2 is below 54 mg/dL. PMC summary of the 2024 standards.",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11040020/",
    pmid: "PMC11040020",
  },
  cms122: {
    id: "cms122",
    label: "CMS122v14 Diabetes: Glycemic Status Assessment Greater Than 9 percent. eCQI Resource Center, 2026 performance period.",
    url: "https://ecqi.healthit.gov/ecqm/ec/2026/cms0122v14",
  },
  cms165: {
    id: "cms165",
    label: "CMS165v14 Controlling High Blood Pressure. Numerator uses most recent BP below 140 systolic and below 90 diastolic.",
    url: "https://ecqi.healthit.gov/ecqm/ec/2026/cms0165v14",
  },
  uspstf_bp: {
    id: "uspstf_bp",
    label: "USPSTF hypertension screening in adults 18 years or older. Grade A.",
    url: "https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/hypertension-in-adults-screening",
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
};

export function cite(id: keyof typeof SOURCES): string {
  const s = SOURCES[id];
  return `${s.label} ${s.url}`;
}
