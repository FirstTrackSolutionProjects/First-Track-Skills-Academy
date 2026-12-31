import { useEffect, useRef, useState } from "react";
import { FaBookOpen, FaEye, FaEyeSlash, FaLayerGroup, FaPlus, FaSearch, FaSpinner, FaTimes, FaUsers } from "react-icons/fa";
import { formatCoursePrice, getCoursePricing } from "../../../utils/coursePricing";
import { formatCourseDuration } from "../../../utils/courseDuration";
import { withCourse } from "../courses/CourseDashboardPanels";
import { StatusBadge } from "../shared/AdminDashboardWidgets";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
const isActiveMentor = (mentor) => mentor?.is_active !== false && mentor?.user?.is_active !== false;

const useFormPopup = (loading, resetValue) => {
  const [open, setOpen] = useState(false);
  const wasLoading = useRef(false);

  // close after a successful save (the parent clears the form)
  useEffect(() => {
    if (wasLoading.current && !loading && !resetValue) setOpen(false);
    wasLoading.current = loading;
  }, [loading, resetValue]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "auto";
    };
  }, [open]);

  return [open, setOpen];
};

const PageBar = ({ title, subtitle, buttonText, onAdd, stats = [] }) => (
  <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-orange-950 p-5 text-white sm:p-6">
    <div aria-hidden="true" className="absolute -right-10 -top-24 h-56 w-56 rounded-full border-[22px] border-orange-500/30" />
    <div className="relative flex flex-wrap items-center justify-between gap-4">
      <div>
        <h3 className="text-2xl font-black">{title}</h3>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>
      <button type="button" onClick={onAdd} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-black text-slate-900 hover:bg-orange-400">
        <FaPlus /> {buttonText}
      </button>
    </div>
    <div className="relative mt-4 flex flex-wrap gap-3">
      {stats.map(([label, value]) => (
        <div key={label} className="min-w-28 rounded-2xl bg-white/10 px-4 py-2">
          <p className="text-2xl font-black">{value}</p>
          <p className="text-xs text-slate-300">{label}</p>
        </div>
      ))}
    </div>
  </div>
);

const DataList = ({ rows, columns, searchText, emptyText }) => {
  const [term, setTerm] = useState("");
  const visible = rows.filter((row) => searchText(row).toLowerCase().includes(term.trim().toLowerCase()));

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-3">
        <div className="relative w-full max-w-xs">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
          <input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search…" aria-label="Search" className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-orange-500" />
        </div>
        <span className="text-sm text-slate-500">{visible.length} of {rows.length}</span>
      </div>
      {visible.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>{columns.map(([head]) => <th key={head} className="whitespace-nowrap px-4 py-3 font-semibold">{head}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((row) => (
                <tr key={row.id} className="hover:bg-orange-50">
                  {columns.map(([head, render]) => <td key={head} className="px-4 py-3 text-slate-600">{render(row)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="p-8 text-center text-sm text-slate-500">{emptyText}</p>
      )}
    </section>
  );
};

const bold = (text) => <span className="font-bold text-slate-900">{text}</span>;
const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not set";

const FormPopup = ({ title, subtitle, icon, loading, submitText, onClose, onSubmit, children }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <form role="dialog" aria-modal="true" aria-label={title} onSubmit={onSubmit} className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
      <div className="flex shrink-0 items-center gap-3 bg-slate-900 px-5 py-4 text-white">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-slate-900">{icon}</span>
        <div>
          <h3 className="text-lg font-black">{title}</h3>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="ml-auto rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"><FaTimes /></button>
      </div>
      <div className="grid min-h-0 gap-4 overflow-y-auto p-5 md:grid-cols-6">{children}</div>
      <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700">Cancel</button>
        <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60">
          {loading ? <FaSpinner className="animate-spin" /> : <FaPlus />}
          {loading ? "Saving…" : submitText}
        </button>
      </div>
    </form>
  </div>
);

const PopupInput = ({ form, errors, onChange, name, label, span = "md:col-span-3", errorKey = name, type = "text", required, ...rest }) => {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div className={span}>
      <BatchField label={label} error={errors[errorKey]} required={required}>
        <span className="relative block">
          <input {...rest} name={name} type={isPassword && show ? "text" : type} value={form[name] ?? ""} required={required} onChange={(event) => onChange(name, event.target.value)} className={`${batchInput(errors[errorKey])} ${isPassword ? "pr-11" : ""}`} />
          {isPassword && (
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/3 text-slate-400">
              {show ? <FaEyeSlash /> : <FaEye />}
            </button>
          )}
        </span>
      </BatchField>
    </div>
  );
};

export const AdminFormPanel = ({ form, errors, loading, imageFile, onImageChange, onChange, onSubmit }) => {
  const field = { form, errors, onChange };
  const sections = [
    ["Personal details", "Name, phone and department of the new admin."],
    ["Login details", "The admin signs in with this email and password."],
    ["Profile photo", "Shown on the admin’s profile."],
  ];
  const row = "grid gap-4 border-b border-slate-200 p-6 lg:grid-cols-[14rem_1fr] lg:gap-8";
  const heading = ([title, text]) => (
    <div>
      <h4 className="font-semibold text-slate-900">{title}</h4>
      <p className="mt-1 text-sm text-slate-500">{text}</p>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h3 className="text-2xl font-semibold tracking-tight text-slate-900">Add admin</h3>
        <p className="mt-1 text-sm text-slate-500">Create an admin account for academy operations.</p>
      </header>

      <form onSubmit={onSubmit} autoComplete="off" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className={row}>
          {heading(sections[0])}
          <div className="grid gap-4 md:grid-cols-6">
            <PopupInput {...field} name="first_name" label="First name" span="md:col-span-2" required />
            <PopupInput {...field} name="middle_name" label="Middle name" span="md:col-span-2" />
            <PopupInput {...field} name="last_name" label="Last name" span="md:col-span-2" />
            <PopupInput {...field} name="phone_number" label="Phone number" type="tel" required />
            <PopupInput {...field} name="department" label="Department" required />
          </div>
        </div>

        <div className={row}>
          {heading(sections[1])}
          <div className="grid gap-4 md:grid-cols-6">
            <PopupInput {...field} name="email" label="Email" type="email" span="md:col-span-6" autoComplete="off" required />
            <PopupInput {...field} name="password" label="Password" type="password" autoComplete="new-password" required />
            <PopupInput {...field} name="confirm_password" label="Confirm password" type="password" autoComplete="new-password" required />
          </div>
        </div>

        <div className={row}>
          {heading(sections[2])}
          <RequiredImageField label="Admin profile image" imageFile={imageFile} error={errors.profile_image} onChange={onImageChange} />
        </div>

        <div className="flex justify-end bg-slate-50 px-6 py-4">
          <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 focus-visible:ring-4 focus-visible:ring-orange-200 disabled:opacity-60">
            {loading && <FaSpinner className="animate-spin" />}
            {loading ? "Creating…" : "Create admin"}
          </button>
        </div>
      </form>
    </div>
  );
};

export const MentorFormPanel = ({ form, errors, loading, imageFile, onImageChange, onChange, onSubmit, mentors = [] }) => {
  const [open, setOpen] = useFormPopup(loading, form.first_name);
  const field = { form, errors, onChange };

  return (
    <div className="space-y-4">
      <PageBar title="Mentors" subtitle="Mentor accounts, contacts and subjects." buttonText="Add mentor" onAdd={() => setOpen(true)}
        stats={[["Total", mentors.length], ["Active", mentors.filter(isActiveMentor).length], ["Inactive", mentors.length - mentors.filter(isActiveMentor).length]]} />

      <DataList
        rows={mentors}
        searchText={(mentor) => `${fullName(mentor)} ${mentor.email || ""}`}
        emptyText="No mentors found."
        columns={[
          ["Name", (mentor) => bold(fullName(mentor) || "Unnamed")],
          ["Email", (mentor) => (mentor.email?.startsWith("mentor-roster-") ? "Not added" : mentor.email)],
          ["Phone", (mentor) => mentor.phone_number || mentor.mentor_profile?.phone_number || "Not added"],
          ["Subjects", (mentor) => [mentor.mentor_profile?.subjects].flat().filter(Boolean).join(", ") || "Not added"],
          ["Status", (mentor) => <StatusBadge status={isActiveMentor(mentor) ? "ACTIVE" : "INACTIVE"} />],
        ]}
      />

      {open && (
        <FormPopup title="Add mentor" subtitle="Create a mentor account and profile." icon={<FaUsers />} loading={loading} submitText="Create mentor" onClose={() => setOpen(false)} onSubmit={onSubmit}>
          <PopupInput {...field} name="first_name" label="First name" span="md:col-span-2" required />
          <PopupInput {...field} name="middle_name" label="Middle name" span="md:col-span-2" />
          <PopupInput {...field} name="last_name" label="Last name" span="md:col-span-2" />
          <PopupInput {...field} name="email" label="Email" type="email" autoComplete="off" required />
          <PopupInput {...field} name="phone_number" label="Phone number" type="tel" />
          <PopupInput {...field} name="password" label="Password" type="password" autoComplete="new-password" required />
          <PopupInput {...field} name="confirm_password" label="Confirm password" type="password" autoComplete="new-password" required />
          <PopupInput {...field} name="subjects_text" errorKey="subjects" label="Subjects" span="md:col-span-6" placeholder="Frontend, Backend, Database" required />
          <div className="md:col-span-6">
            <BatchField label="Bio" error={errors.bio}>
              <textarea rows={3} value={form.bio} onChange={(event) => onChange("bio", event.target.value)} className={`${batchInput(errors.bio)} !h-auto py-2`} />
            </BatchField>
          </div>
          <div className="md:col-span-6">
            <RequiredImageField label="Mentor Profile Image" imageFile={imageFile} error={errors.profile_image} onChange={onImageChange} />
          </div>
        </FormPopup>
      )}
    </div>
  );
};

const RequiredImageField = ({ label, imageFile, error, onChange }) => (
  <label className="block">
    <span className="mb-2 block text-sm font-semibold text-slate-700">
      {label} <span className="text-rose-500">*</span>
    </span>
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      required
      onChange={(event) => onChange(event.target.files?.[0] || null)}
      className={`w-full rounded-xl border px-4 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:text-white ${
        error ? "border-rose-400" : "border-slate-200"
      }`}
      aria-invalid={Boolean(error)}
    />
    {imageFile && <p className="mt-1 text-xs text-emerald-600">Selected: {imageFile.name}</p>}
    <p className="mt-1 text-xs text-slate-500">JPEG, PNG, or WebP; up to 5 MB.</p>
    {error && <p className="mt-1 text-xs font-medium text-rose-500">{error}</p>}
  </label>
);

export const CourseFormPanel = ({ form, errors, loading, onChange, onSubmit, courses = [] }) => {
  const [open, setOpen] = useFormPopup(loading, form.title);
  const field = { form, errors, onChange };

  return (
    <div className="space-y-4">
      <PageBar title="Courses" subtitle="Create a course before assigning batches." buttonText="Add course" onAdd={() => setOpen(true)}
        stats={[["Total", courses.length], ["Active", courses.filter((course) => course.is_active !== false).length]]} />

      <DataList
        rows={courses}
        searchText={(course) => `${course.title || ""} ${course.category || ""}`}
        emptyText="No courses found."
        columns={[
          ["Course", (course) => bold(course.title)],
          ["Category", (course) => <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">{course.category}</span>],
          ["Duration", (course) => formatCourseDuration(course.duration_weeks)],
          ["Fee with GST", (course) => `₹${formatCoursePrice(getCoursePricing(course).totalPrice)}`],
          ["Created", (course) => shortDate(course.created_at)],
          ["Status", (course) => <StatusBadge status={course.is_active === false ? "INACTIVE" : "ACTIVE"} />],
        ]}
      />

      {open && (
        <FormPopup title="Add course" subtitle="Fill in the course details." icon={<FaBookOpen />} loading={loading} submitText="Create course" onClose={() => setOpen(false)} onSubmit={onSubmit}>
          <PopupInput {...field} name="title" label="Title" span="md:col-span-6" required />
          <div className="md:col-span-3">
            <BatchField label="Category" error={errors.category}>
              <select value={form.category} onChange={(event) => onChange("category", event.target.value)} className={batchInput(errors.category)}>
                {[["FRONTEND", "Frontend"], ["BACKEND", "Backend"], ["DATABASE", "Database"], ["FULLSTACK", "Fullstack"], ["DEVOPS", "Devops"], ["AI_ML", "AI/ML"]].map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </BatchField>
          </div>
          <PopupInput {...field} name="duration_weeks" label="Duration (weeks)" type="number" min="1" required />
          <PopupInput {...field} name="slug" label="Slug" placeholder="optional" />
          <PopupInput {...field} name="thumbnail_url" label="Thumbnail URL" />
          <PopupInput {...field} name="google_classroom_link" label="Google Classroom link" span="md:col-span-6" placeholder="https://classroom.google.com/c/..." />
          <div className="md:col-span-6">
            <BatchField label="Description" error={errors.description}>
              <textarea rows={3} value={form.description} onChange={(event) => onChange("description", event.target.value)} className={`${batchInput(errors.description)} !h-auto py-2`} />
            </BatchField>
          </div>
        </FormPopup>
      )}
    </div>
  );
};


const batchInput = (error) =>
  `mt-1.5 h-11 w-full rounded-xl border bg-white px-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100 ${error ? "border-rose-400" : "border-slate-200"}`;

const BatchField = ({ label, error, required, children }) => (
  <label className="block text-sm font-semibold text-slate-700">
    {label} {required && <span className="text-rose-500">*</span>}
    {children}
    {error && <span className="mt-1 block text-xs font-medium text-rose-600">{error}</span>}
  </label>
);

export const BatchFormPanel = ({ form, errors, loading, courses, mentors, batches, onChange, onSubmit }) => {
  const activeMentors = mentors.filter(isActiveMentor);
  const change = (event) => onChange(event.target.name, event.target.value);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "auto";
    };
  }, [open]);

  return (
    <div className="space-y-4">
      <PageBar title="Batches" subtitle="Schedule, mentor and seats for every batch." buttonText="Add batch" onAdd={() => setOpen(true)}
        stats={[["Total", batches.length], ["Active", batches.filter((batch) => batch.status === "ACTIVE").length], ["Without mentor", batches.filter((batch) => !batch.mentor).length]]} />

      <DataList
        rows={withCourse(batches, courses)}
        searchText={(batch) => `${batch.batch_name || ""} ${batch.course?.title || ""} ${fullName(batch.mentor)}`}
        emptyText="No batches found."
        columns={[
          ["Batch", (batch) => bold(batch.batch_name)],
          ["Course", (batch) => batch.course?.title || "N/A"],
          ["Mentor", (batch) => (batch.mentor ? fullName(batch.mentor) || batch.mentor.email : <span className="font-semibold text-rose-600">Unassigned</span>)],
          ["Timing", (batch) => batch.batch_timing],
          ["Start", (batch) => shortDate(batch.start_date)],
          ["End", (batch) => shortDate(batch.end_date)],
          ["Seats", (batch) => `${batch.student_count ?? batch.enrollment_count ?? batch.enrollments?.length ?? 0} / ${batch.max_capacity ?? 50}`],
          ["Status", (batch) => <StatusBadge status={batch.status} />],
        ]}
      />

      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Create a new batch" className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <form onSubmit={onSubmit} className="flex min-h-0 flex-col">
          <div className="flex shrink-0 items-center gap-3 bg-slate-900 px-5 py-4 text-white">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-slate-900"><FaLayerGroup /></span>
            <div>
              <h3 className="text-lg font-black">Create a new batch</h3>
              <p className="text-sm text-slate-300">Pick a course and mentor, then set the schedule.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="ml-auto rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"><FaTimes /></button>
          </div>

          <div className="min-h-0 space-y-4 overflow-y-auto p-5">
            <fieldset className="grid gap-4 md:grid-cols-2">
              <legend className="mb-3 font-bold text-slate-900">Batch details</legend>
              <BatchField label="Course" error={errors.course_id} required>
                <select name="course_id" value={form.course_id} onChange={change} required className={batchInput(errors.course_id)}>
                  <option value="">Select course</option>
                  {courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
              </BatchField>
              <BatchField label="Mentor" error={errors.mentor_id} required>
                <select name="mentor_id" value={form.mentor_id} onChange={change} required className={batchInput(errors.mentor_id)}>
                  <option value="">{activeMentors.length ? "Select mentor" : "No active mentors"}</option>
                  {activeMentors.map((item) => <option key={item.id} value={item.id}>{fullName(item) || item.email}</option>)}
                </select>
              </BatchField>
              <div className="md:col-span-2">
                <BatchField label="Batch name" error={errors.batch_name} required>
                  <input name="batch_name" value={form.batch_name} onChange={change} required placeholder="e.g. Frontend Morning" className={batchInput(errors.batch_name)} />
                </BatchField>
              </div>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-2">
              <legend className="mb-3 font-bold text-slate-900">Schedule</legend>
              <div className="md:col-span-2">
                <p className="mb-1.5 text-sm font-semibold text-slate-700">Batch timing</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {["MORNING", "AFTERNOON", "EVENING", "NIGHT"].map((timing) => (
                    <button
                      key={timing}
                      type="button"
                      aria-pressed={form.batch_timing === timing}
                      onClick={() => onChange("batch_timing", timing)}
                      className={`h-11 rounded-xl border text-sm font-bold ${form.batch_timing === timing ? "border-orange-500 bg-orange-500 text-slate-900" : "border-slate-200 text-slate-600 hover:border-orange-400"}`}
                    >
                      {timing.charAt(0) + timing.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
                {errors.batch_timing && <p className="mt-1 text-xs text-rose-600">{errors.batch_timing}</p>}
              </div>
              <BatchField label="Start date" error={errors.start_date}>
                <input type="date" name="start_date" value={form.start_date} onChange={change} className={batchInput(errors.start_date)} />
              </BatchField>
              <BatchField label="End date" error={errors.end_date}>
                <input type="date" name="end_date" min={form.start_date || undefined} value={form.end_date} onChange={change} className={batchInput(errors.end_date)} />
              </BatchField>
              <BatchField label="Status" error={errors.status}>
                <select name="status" value={form.status} onChange={change} className={batchInput(errors.status)}>
                  <option value="ACTIVE">Active</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </BatchField>
            </fieldset>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700">Cancel</button>
            <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60">
              {loading ? <FaSpinner className="animate-spin" /> : <FaPlus />}
              {loading ? "Creating…" : "Create batch"}
            </button>
          </div>
        </form>

          </div>
        </div>
      )}
    </div>
  );
};

