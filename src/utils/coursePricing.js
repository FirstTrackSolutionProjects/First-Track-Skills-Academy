const GST_RATE = 0.18;

const COURSE_PRICE_DEFAULTS = {
  "frontend development": { price: 12500, legacyPrices: [7999, 9438.82, 25000, 25750] },
  "backend development": { price: 22500, legacyPrices: [15999, 18878.82, 25000, 55750] },
  "full stack development": { price: 35500, legacyPrices: [22999, 27138.82, 25000, 75750] },
  "digital marketing": { price: 12500, legacyPrices: [12750] },
  "hr management": { price: 12500, legacyPrices: [10000, 12750] },
};

const normalizeCourseTitle = (title = "") =>
  title.toLowerCase().replace(/[^a-z0-9]/g, "");

export const getDefaultCoursePrice = (title, fallbackPrice = 25000) => {
  const key = normalizeCourseTitle(title);
  const matchingCourse = Object.entries(COURSE_PRICE_DEFAULTS).find(
    ([courseTitle]) => normalizeCourseTitle(courseTitle) === key
  );
  return matchingCourse?.[1].price ?? fallbackPrice;
};

export const getCoursePricing = (course, courseTitle, fallbackPrice = 25000) => {
  const title = course?.title || courseTitle || "";
  const key = normalizeCourseTitle(title);
  const defaults = Object.entries(COURSE_PRICE_DEFAULTS).find(
    ([courseName]) => normalizeCourseTitle(courseName) === key
  )?.[1];
  const coursePrice = Number(course?.price);
  const useUpdatedDefault =
    course?.price === null ||
    course?.price === undefined ||
    !Number.isFinite(coursePrice) ||
    coursePrice <= 0 ||
    defaults?.legacyPrices.includes(coursePrice);
  const basePrice = useUpdatedDefault
    ? defaults?.price ?? fallbackPrice
    : coursePrice;
  const discountPercentage = Number(course?.discount_percentage) || 0;
  const discountPrice = Number(course?.discount_price);
  const effectivePriceFromApi = Number(course?.effective_price);
  const hasDiscountPrice =
    course?.discount_price !== null &&
    course?.discount_price !== undefined &&
    Number.isFinite(discountPrice);
  const hasEffectivePrice =
    course?.effective_price !== null &&
    course?.effective_price !== undefined &&
    Number.isFinite(effectivePriceFromApi);
  const hasLegacyPrice = Boolean(defaults?.legacyPrices.includes(coursePrice));
  const calculatedEffectivePrice = useUpdatedDefault
    ? discountPercentage > 0
      ? basePrice * (1 - discountPercentage / 100)
      : hasLegacyPrice &&
          hasDiscountPrice &&
          discountPrice >= 0 &&
          discountPrice < coursePrice
        ? basePrice * (discountPrice / coursePrice)
        : hasLegacyPrice &&
            hasEffectivePrice &&
            effectivePriceFromApi >= 0 &&
            effectivePriceFromApi < coursePrice
          ? basePrice * (effectivePriceFromApi / coursePrice)
        : basePrice
    : hasEffectivePrice
      ? effectivePriceFromApi
      : hasDiscountPrice && discountPrice >= 0
        ? discountPrice
        : discountPercentage > 0
          ? basePrice * (1 - discountPercentage / 100)
          : basePrice;
  const effectivePrice = Math.round((calculatedEffectivePrice + Number.EPSILON) * 100) / 100;
  const hasDiscount = effectivePrice < basePrice;
  const actualDiscountPercentage = hasDiscount
    ? discountPercentage ||
      Math.round(((basePrice - effectivePrice) / basePrice) * 1000) / 10
    : 0;
  const gstAmount =
    Math.round((effectivePrice * GST_RATE + Number.EPSILON) * 100) / 100;
  const totalPrice =
    Math.round((effectivePrice + gstAmount + Number.EPSILON) * 100) / 100;

  return {
    basePrice,
    effectivePrice,
    gstAmount,
    totalPrice,
    discountPercentage: actualDiscountPercentage,
    hasDiscount,
  };
};

export const formatCoursePrice = (price) => {
  const amount = Number(price);
  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
};
