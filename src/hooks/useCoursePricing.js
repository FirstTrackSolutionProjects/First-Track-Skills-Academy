import { useEffect, useState } from "react";
import { getCourses } from "../service/courseService";
import { getCoursePricing } from "../utils/coursePricing";

const useCoursePricing = (courseTitle) => {
  const [course, setCourse] = useState(null);

  useEffect(() => {
    let active = true;

    getCourses()
      .then((courses) => {
        const normalizedTitle = courseTitle.toLowerCase().replace(/[^a-z0-9]/g, "");
        const matchingCourse = courses?.find(
          (item) =>
            item.title?.toLowerCase().replace(/[^a-z0-9]/g, "") === normalizedTitle
        );
        if (active) setCourse(matchingCourse || null);
      })
      .catch((error) => {
        console.warn("Failed to load public course pricing:", error);
      });

    return () => {
      active = false;
    };
  }, [courseTitle]);

  return {
    ...getCoursePricing(course, courseTitle),
    course,
    durationWeeks: course?.duration_weeks ?? null,
  };
};

export default useCoursePricing;
