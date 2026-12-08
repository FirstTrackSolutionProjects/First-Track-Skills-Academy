export const formatCourseDuration = (durationWeeks) => {
  const weeks = Number(durationWeeks);
  return Number.isInteger(weeks) && weeks > 0
    ? `${weeks} weeks`
    : "Duration not available";
};
