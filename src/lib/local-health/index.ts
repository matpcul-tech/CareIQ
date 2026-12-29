export type {
  BpReading,
  LocalMarker,
  LocalSex,
  LocalStatus,
  MarkerValue,
} from "./types";

export {
  A1C_LOWER,
  A1C_UPPER,
  BP_STAGE_1,
  BP_STAGE_2,
  GLUCOSE_LOWER,
  GLUCOSE_UPPER,
  HDL_FEMALE,
  HDL_MALE_OR_UNKNOWN,
  LDL_BORDERLINE,
  LDL_HIGH,
  LDL_VERY_HIGH,
  TG_BORDERLINE,
  TG_HIGH,
  TG_VERY_HIGH,
  TSH_HIGH,
  TSH_LOW,
  VITAMIN_D_LOW,
  hdlCut,
  statusOf,
} from "./ranges";

export { phraseFor } from "./phrases";
export { buildHealthNarrative, type NarrativeInput, type NarrativeLabs } from "./narrative";
export { buildMealPlan, buildWorkoutPlan, planBucket, type PlanInput } from "./plans";
export {
  answerLocally,
  LOCAL_TEMPLATE_COUNT,
  localTemplateId,
  SUGGESTED_QUESTIONS,
  type ChatContext,
  type LocalAnswer,
} from "./chat";
export { DISCLAIMER, finishOutput, wordingProblems } from "./wording";
export { bpCategory, BP_CRISIS_LOOKBACK_DAYS, buildWeeklyPlan, isCriticalBp, isUnresolvedCriticalBpAlert, readingInLookback, stepGoalFrom, URGENT_ALERT_MESSAGE, URGENT_MESSAGE, URGENT_RECENT_MESSAGE, URGENT_UNAVAILABLE_MESSAGE, wearableBpReadings, WEEKLY_TARGET_MINUTES, type BpAlertSignal, type BpCategory, type PlanDay, type RecentBpReading, type WeeklyPlan, type WeeklyPlanInput } from "./weekly-plan";
