export const formatCourseDuration = (durationWeeks) => {
  const weeks = Number(durationWeeks);
  if (!Number.isInteger(weeks) || weeks <= 0) return "Duration not available";
  return weeks % 4 === 0 ? `${weeks / 4} ${weeks === 4 ? "month" : "months"}` : `${weeks} weeks`;
};
