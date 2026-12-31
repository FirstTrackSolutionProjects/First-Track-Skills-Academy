import { useState } from "react";
import { toast } from "react-toastify";
import { FaCheck, FaEllipsisH, FaSpinner, FaTimes } from "react-icons/fa";
import { updateCourseDuration, updateCoursePricing } from "../../../service/courseService";
import { formatCoursePrice, getCoursePricing } from "../../../utils/coursePricing";
import { formatCourseDuration } from "../../../utils/courseDuration";
import { EmptyState } from "../shared/AdminDashboardWidgets";

const button = "whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-slate-900 hover:bg-slate-900 hover:text-white";
const menuItem = "block w-full px-4 py-2 text-left text-sm hover:bg-slate-50";
const columns = "lg:grid lg:grid-cols-[minmax(0,1fr)_7rem_10rem_6rem_14rem] lg:items-center lg:gap-4";

export const CourseTable = ({ courses, onOpenCourse, isSuperadmin, onEditPricing, onEditDuration, onToggleCourse, onRemoveCourse }) => {
  const [search, setSearch] = useState("");
  const [menuId, setMenuId] = useState(null);

  if (!courses.length) return <EmptyState text="No courses found." />;

  const term = search.trim().toLowerCase();
  const visible = courses.filter((course) => `${course.title || ""} ${course.category || ""}`.toLowerCase().includes(term));
  const run = (action, course) => {
    setMenuId(null);
    action?.(course);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-4">
        <input type="search" aria-label="Search courses" placeholder="Search courses" value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-full max-w-sm rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
      </div>
      <div className={`hidden border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-500 ${columns}`}>
        <span>Course</span><span>Duration</span><span>Fee before GST</span><span>Status</span><span className="text-right">Actions</span>
      </div>

      {!visible.length && <p className="p-10 text-center text-sm text-slate-500">No course matches this search.</p>}

      <ul className="divide-y divide-slate-100">
        {visible.map((course) => {
          const { basePrice, effectivePrice, hasDiscount } = getCoursePricing(course);
          const active = course.is_active !== false;
          return (
            <li key={course.id} className={`flex flex-col gap-2 px-5 py-4 hover:bg-slate-50 ${columns}`}>
              <div className="min-w-0">
                <button type="button" onClick={() => onOpenCourse?.(course)} className="text-left text-sm font-semibold text-slate-900 hover:text-orange-600">{course.title}</button>
                <p className="text-xs text-slate-500">
                  {course.category}
                  {course.google_classroom_link && (
                    <a href={course.google_classroom_link} target="_blank" rel="noreferrer" className="ml-2 underline">Classroom</a>
                  )}
                </p>
              </div>
              <span className="text-sm text-slate-600">{formatCourseDuration(course.duration_weeks)}</span>
              <span className="text-sm font-semibold tabular-nums text-slate-900">
                ₹{formatCoursePrice(effectivePrice)}
                {hasDiscount && <span className="ml-2 font-normal text-slate-400 line-through">₹{formatCoursePrice(basePrice)}</span>}
              </span>
              <span className="flex items-center gap-2 text-sm text-slate-600">
                <span className={`h-2 w-2 rounded-full ${active ? "bg-emerald-500" : "bg-slate-300"}`} />{active ? "Active" : "Inactive"}
              </span>
              <div className="flex items-center gap-2 lg:justify-end">
                <button type="button" onClick={() => onOpenCourse?.(course)} className={button}>View</button>
                {isSuperadmin && (
                  <>
                    <button type="button" onClick={() => onEditPricing?.(course)} className={button}>Edit price</button>
                    <div className="relative">
                      <button type="button" aria-label={`More actions for ${course.title}`} aria-expanded={menuId === course.id} onClick={() => setMenuId(menuId === course.id ? null : course.id)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-100">
                        <FaEllipsisH />
                      </button>
                      {menuId === course.id && (
                        <>
                          <button type="button" aria-label="Close menu" onClick={() => setMenuId(null)} className="fixed inset-0 z-10 cursor-default" />
                          <div className="absolute left-0 top-full z-20 mt-1 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg lg:left-auto lg:right-0">
                            <button type="button" onClick={() => run(onEditDuration, course)} className={`${menuItem} text-slate-700`}>Edit duration</button>
                            {onToggleCourse && <button type="button" onClick={() => run(onToggleCourse, course)} className={`${menuItem} text-slate-700`}>{active ? "Disable" : "Enable"}</button>}
                            {onRemoveCourse && <button type="button" onClick={() => run(onRemoveCourse, course)} className={`${menuItem} text-rose-600`}>Remove</button>}
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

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

  const field = "mt-1.5 h-12 w-full rounded-xl border border-slate-300 px-4 text-base font-bold text-slate-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <form onSubmit={handleSave} role="dialog" aria-modal="true" aria-label="Course pricing" className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex shrink-0 items-start justify-between gap-4 bg-slate-900 p-5 text-white sm:px-6">
          <div>
            <h3 className="text-2xl font-black">{course.title}</h3>
            <p className="text-sm text-slate-300">Pricing and discount, {formatCourseDuration(course.duration_weeks)} course</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full bg-white/10 p-2.5 hover:bg-white/20"><FaTimes /></button>
        </div>

        <div className="grid min-h-0 overflow-y-auto md:grid-cols-[1fr_18rem]">
          <div className="space-y-5 p-5 sm:p-6">
            <label className="block text-sm font-semibold text-slate-700">Course fee before GST (₹)
              <input type="number" min="1" step="0.01" required value={basePrice} onChange={(e) => handleBasePriceChange(e.target.value)} className={field} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">Discount (%)
                <input type="number" min="0" max="100" step="0.5" value={discountPercentage} onChange={(e) => handleDiscountPercentageChange(e.target.value)} className={field} />
              </label>
              <label className="block text-sm font-semibold text-slate-700">Fee after discount (₹)
                <input type="number" min="0" step="0.01" value={discountPrice} onChange={(e) => handleDiscountPriceChange(e.target.value)} className={field} />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {[0, 10, 15, 20, 25, 30, 40, 50].map((pct) => (
                <button key={pct} type="button" aria-pressed={discountPercentage === pct} onClick={() => handleDiscountPercentageChange(pct)} className={`rounded-full px-4 py-2 text-xs font-bold ${discountPercentage === pct ? "bg-orange-500 text-slate-900" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                  {pct === 0 ? "None" : `${pct}%`}
                </button>
              ))}
            </div>
          </div>

          <aside className="bg-orange-50 p-5 sm:p-6">
            <h4 className="text-sm font-extrabold text-slate-900">Student will pay</h4>
            <p className="mt-2 break-words text-4xl font-black text-slate-900">₹{formatCoursePrice(previewTotal)}</p>
            <dl className="mt-4 space-y-2 border-t border-orange-200 pt-4 text-sm text-slate-700">
              <div className="flex justify-between"><dt>Course fee</dt><dd>₹{formatCoursePrice(basePrice)}</dd></div>
              <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>− ₹{formatCoursePrice(savings)}</dd></div>
              <div className="flex justify-between"><dt>GST 18%</dt><dd>₹{formatCoursePrice(previewGst)}</dd></div>
            </dl>
          </aside>
        </div>

        <div className="flex shrink-0 justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700">Cancel</button>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60">
            {saving ? <FaSpinner className="animate-spin" /> : <FaCheck />} Save pricing
          </button>
        </div>
      </form>
    </div>
  );
};