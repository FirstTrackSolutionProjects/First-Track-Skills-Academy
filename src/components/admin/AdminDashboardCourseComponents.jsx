import { useState } from "react";
import { toast } from "react-toastify";
import { FaBookOpen, FaCheck, FaEdit, FaExternalLinkAlt, FaEye, FaSpinner, FaTag, FaTimes } from "react-icons/fa";
import { updateCourseDuration, updateCoursePricing } from "../../service/courseService";
import { formatCoursePrice, getCoursePricing } from "../../utils/coursePricing";
import { formatCourseDuration } from "../../utils/courseDuration";
import { EmptyState, StatusBadge } from "./AdminDashboardWidgets";
export const CourseTable = ({ courses, onOpenCourse, isSuperadmin, onEditPricing, onEditDuration }) =>
  courses.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-900 text-xs font-bold uppercase text-white">
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-3 pr-4">COURSE</th>
            <th className="py-3 pr-4">CATEGORY</th>
            <th className="py-3 pr-4">DURATION</th>
            <th className="py-3 pr-4">FEE &amp; DISCOUNT</th>
            <th className="py-3 pr-4">STATUS</th>
            <th className="py-3 pr-4 text-right">ACTION</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => {
            const { basePrice: base, effectivePrice: effective, hasDiscount: hasDisc, discountPercentage: discountPct } = getCoursePricing(course);

            return (
              <tr
                key={course.id}
                onClick={() => onOpenCourse?.(course)}
                className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 last:border-b-0 transition"
              >
                <td className="py-4 pr-4">
                  <p className="font-semibold text-orange-600 hover:underline">{course.title}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <p className="text-xs text-slate-500">{course.slug || "No slug"}</p>
                    {course.google_classroom_link && (
                      <a
                        href={course.google_classroom_link}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded bg-orange-50 border border-orange-200 px-1.5 py-0.5 text-[10px] font-bold text-orange-700 hover:bg-orange-100 transition"
                        title="Open Google Classroom"
                      >
                        <span>Classroom</span>
                        <FaExternalLinkAlt className="text-[8px]" />
                      </a>
                    )}
                  </div>
                </td>
                <td className="py-4 pr-4 text-slate-600">{course.category}</td>
                <td className="py-4 pr-4 text-slate-600">{formatCourseDuration(course.duration_weeks)}</td>
                <td className="py-4 pr-4">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900">₹{formatCoursePrice(effective)} + 18% GST</span>
                      {hasDisc && (
                        <span className="text-[10px] text-slate-400 line-through">
                          ₹{formatCoursePrice(base)} + 18% GST
                        </span>
                      )}
                    </div>
                    {hasDisc ? (
                      <span className="inline-block mt-0.5 rounded px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                        {discountPct > 0 ? `${discountPct}% OFF` : `Save ₹${formatCoursePrice(base - effective)}`}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Regular catalog fee</span>
                    )}
                  </div>
                </td>
                <td className="py-4 pr-4">
                  <StatusBadge status={course.is_active !== false ? "ACTIVE" : "INACTIVE"} />
                </td>
                <td className="py-4 pr-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {isSuperadmin && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditDuration?.(course);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-700 shadow-2xs hover:bg-orange-100 transition cursor-pointer"
                          title="Edit Course Duration (Superadmin Only)"
                        >
                          <FaEdit className="text-[10px] text-orange-600" />
                          <span>Duration</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditPricing?.(course);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-700 shadow-2xs hover:bg-orange-100 transition cursor-pointer"
                          title="Edit Course Pricing & Discount (Superadmin Only)"
                        >
                          <FaTag className="text-[10px] text-orange-600" />
                          <span>Pricing</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCourse?.(course);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 shadow-xs transition hover:bg-orange-100 hover:text-orange-800 cursor-pointer"
                      title="View Course Details"
                    >
                      <FaEye className="text-sm text-orange-500" />
                      <span>View</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState text="No courses found." />
  );

export const EditCourseDurationModal = ({ course, onClose, onSuccess }) => {
  const [durationWeeks, setDurationWeeks] = useState(String(course.duration_weeks ?? ""));
  const [saving, setSaving] = useState(false);

  const handleSave = async (event) => {
    event.preventDefault();
    const duration = Number(durationWeeks);
    if (!Number.isInteger(duration) || duration <= 0) {
      toast.error("Duration must be a positive number of weeks");
      return;
    }

    try {
      setSaving(true);
      await updateCourseDuration(course.id, { duration_weeks: duration });
      toast.success(`Duration for "${course.title}" updated successfully`);
      onClose();
      onSuccess?.();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to update course duration");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border-t-8 border-orange-500 bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <span className="rounded border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-orange-700">
              Superadmin Only
            </span>
            <h3 className="mt-2 text-lg font-bold text-slate-900">Edit Course Duration</h3>
            <p className="mt-1 text-sm text-slate-500">{course.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <FaTimes />
          </button>
        </div>
        <form onSubmit={handleSave}>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="course-duration-weeks">
            Duration (weeks)
          </label>
          <input
            id="course-duration-weeks"
            type="number"
            min="1"
            step="1"
            required
            value={durationWeeks}
            onChange={(event) => setDurationWeeks(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-hidden focus:ring-2 focus:ring-orange-200"
          />
          <p className="mt-2 text-xs text-slate-500">
            Public course pages and backend responses use this value.
          </p>
          <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} disabled={saving} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-full bg-orange-500 px-6 py-2.5 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-50">
              {saving ? "Saving..." : "Save Duration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const EditCoursePricingModal = ({ course, onClose, onSuccess }) => {
  const defaultPricing = getCoursePricing(course);
  const [basePrice, setBasePrice] = useState(defaultPricing.basePrice);
  const [discountPercentage, setDiscountPercentage] = useState(defaultPricing.discountPercentage);
  const [discountPrice, setDiscountPrice] = useState(defaultPricing.effectivePrice);
  const [saving, setSaving] = useState(false);

  // When basePrice changes, recompute discountPrice based on current discountPercentage
  const handleBasePriceChange = (val) => {
    const p = Math.max(0, Number(val) || 0);
    setBasePrice(p);
    setDiscountPrice(Math.round(p * (1 - discountPercentage / 100) * 100) / 100);
  };

  // When discount % changes, recompute discountPrice
  const handleDiscountPercentageChange = (val) => {
    const pct = Math.min(100, Math.max(0, Number(val) || 0));
    setDiscountPercentage(pct);
    setDiscountPrice(Math.round(basePrice * (1 - pct / 100) * 100) / 100);
  };

  // When discount price changes, recompute discount %
  const handleDiscountPriceChange = (val) => {
    const dp = Math.max(0, Number(val) || 0);
    setDiscountPrice(dp);
    if (basePrice > 0) {
      const pct = Math.max(0, Math.min(100, Math.round(((basePrice - dp) / basePrice) * 100 * 10) / 10));
      setDiscountPercentage(pct);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (basePrice <= 0) {
      toast.error("Base price must be greater than 0");
      return;
    }
    try {
      setSaving(true);
      await updateCoursePricing(course.id, {
        price: basePrice,
        discount_percentage: discountPercentage,
        discount_price: discountPercentage > 0 ? discountPrice : null,
      });
      toast.success(`Pricing for "${course.title}" updated successfully!`);
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to update pricing");
    } finally {
      setSaving(false);
    }
  };

  const savings = Math.max(0, basePrice - discountPrice);
  const previewGst = Math.round((discountPrice * 0.18 + Number.EPSILON) * 100) / 100;
  const previewTotal = Math.round((discountPrice + previewGst + Number.EPSILON) * 100) / 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border-t-8 border-orange-500 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-700 font-bold">
              <FaTag className="text-lg" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-orange-700 bg-orange-50 border border-orange-200 rounded px-2 py-0.5">
                Superadmin Only
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">Manage Course Pricing &amp; Discount</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
          >
            <FaTimes />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
          <p className="font-bold text-slate-800 text-sm">{course.title}</p>
          <p className="text-slate-500 mt-0.5">{course.category} &bull; {formatCourseDuration(course.duration_weeks)}</p>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Base Course Fee (₹, before GST) *
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-slate-500 text-sm">₹</span>
              <input
                type="number"
                min="1"
                step="0.01"
                value={basePrice}
                onChange={(e) => handleBasePriceChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-8 pr-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-hidden transition"
                required
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Enter the regular course fee before 18% GST. GST is calculated at checkout.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Discount (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={discountPercentage}
                  onChange={(e) => handleDiscountPercentageChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-hidden transition"
                />
                <span className="absolute inset-y-0 right-0 pr-3 flex items-center font-bold text-slate-400 text-sm">%</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Discounted Course Fee (₹, before GST)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-slate-500 text-sm">₹</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discountPrice}
                  onChange={(e) => handleDiscountPriceChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-8 pr-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-hidden transition"
                />
              </div>
            </div>
          </div>

          {/* Quick Discount Presets */}
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
              Quick Discount Presets:
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[0, 10, 15, 20, 25, 30, 40, 50].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleDiscountPercentageChange(pct)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold border transition cursor-pointer ${
                    discountPercentage === pct
                      ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {pct === 0 ? "No Discount" : `${pct}%`}
                </button>
              ))}
            </div>
          </div>

          {/* Live Student Checkout Preview Card */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">
              Live Student Enrollment Preview
            </span>
            <div className="mt-2 flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl font-black text-slate-900">
                ₹{formatCoursePrice(discountPrice)} + 18% GST
              </span>
              {discountPercentage > 0 && (
                <>
                  <span className="text-sm text-slate-400 line-through">
                    ₹{formatCoursePrice(basePrice)} + GST
                  </span>
                  <span className="rounded bg-emerald-200 border border-emerald-300 px-1.5 py-0.5 text-[10px] font-black text-emerald-900">
                    {discountPercentage}% OFF
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 font-semibold text-emerald-800">
              GST: ₹{formatCoursePrice(previewGst)} &middot; Total payable: ₹{formatCoursePrice(previewTotal)}
            </p>
            {discountPercentage > 0 ? (
              <p className="text-emerald-700 font-semibold mt-1">
                🎉 Students save ₹{formatCoursePrice(savings)} ({discountPercentage}% discount) upon individual admission checkout.
              </p>
            ) : (
              <p className="text-slate-500 mt-1">
                Standard full course fee without discounts applied.
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-orange-500 hover:bg-orange-400 px-6 py-2.5 text-xs font-black text-slate-900 shadow-md transition disabled:opacity-60 cursor-pointer"
            >
              {saving ? <FaSpinner className="animate-spin" /> : <FaCheck />}
              <span>Save Pricing &amp; Discount</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};