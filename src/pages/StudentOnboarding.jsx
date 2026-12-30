import { useState, useRef, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FaPaperPlane, FaSpinner, FaEye, FaEyeSlash, FaCheckCircle, FaCloudUploadAlt, FaArrowLeft, FaArrowRight, FaCheck } from "react-icons/fa";
import { createStudent, validateReferralCode } from "../service/userService";
import { login } from "../service/authService";
import { storeActions } from "../store/useStore";
import { userRegistrationSchema } from "../validator/userSchema";
import { mapZodIssuesToFieldErrors } from "../validator/validation";
import getEnrollUploadUrls from "@/services/courses/get_enroll_upload_urls.courses.service";
import putObjectService from "@/services/putObjectService";
import uploadProfileImage from "@/services/profileImageUpload";
import { getCourses } from "../service/courseService";
import { COURSES_ENUM } from "../constants/enums";

const INITIAL_FORM = {
  first_name: "", middle_name: "", last_name: "", email: "", password: "", confirm_password: "",
  phone_number: "", dob: "", gender: "Male", district: "", state: "", pin: "", qualification: "",
  college: "", course_interest: "", role: "STUDENT", referral_code: "", agree: false,
};

const inputClass = (error) =>
  `mt-2 w-full h-[52px] rounded-xl border-2 bg-slate-50 px-4 text-slate-900 outline-none transition focus:bg-white focus:ring-4 ${
    error ? "border-red-400 focus:ring-red-100" : "border-slate-100 focus:border-orange-500 focus:ring-orange-100"
  }`;

const Label = ({ text, required }) => (
  <span className="text-sm font-bold text-slate-700">
    {text} {required && <span className="text-red-500">*</span>}
  </span>
);

const ErrorText = ({ children }) => children ? <p className="mt-1.5 text-xs font-semibold text-red-600">{children}</p> : null;

const Field = ({ label, error, type = "text", ...props }) => {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label>
        <Label text={label} required={props.required} />
        <span className="relative block">
          <input
            type={isPassword && show ? "text" : type}
            aria-invalid={Boolean(error)}
            className={`${inputClass(error)} ${isPassword ? "pr-12" : ""}`}
            {...props}
          />
          {isPassword && (
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute bottom-4 right-4 text-slate-500 hover:text-orange-600">
              {show ? <FaEyeSlash /> : <FaEye />}
            </button>
          )}
        </span>
      </label>
      <ErrorText>{error}</ErrorText>
    </div>
  );
};

const STEPS = [
  { title: "Personal details", hint: "Tell us who you are", fields: ["first_name", "middle_name", "last_name", "dob", "gender", "phone_number"] },
  { title: "Account login", hint: "You will use these to log in", fields: ["email", "password", "confirm_password"] },
  { title: "Address and education", hint: "Where you live and what you study", fields: ["district", "state", "pin", "qualification", "college", "course_interest", "referral_code"] },
  { title: "Documents", hint: "Add your photo and resume", fields: ["profile_image", "resume"] },
];
const LAST_STEP = STEPS.length - 1;

// Saare steps page par rehte hain, sirf current wala dikhta hai, taaki data aur files bane rahein
const Section = ({ index, step, children }) => (
  <section data-step={index} className={index === step ? "grid gap-5 md:grid-cols-2" : "hidden"}>
    {children}
  </section>
);

const FileBox = ({ label, hint, file, error, inputRef, ...props }) => (
  <div>
    <label className={`block rounded-2xl border-2 border-dashed p-6 text-center transition ${file ? "border-emerald-400 bg-emerald-50" : "border-orange-300 bg-orange-50 hover:border-orange-500"}`}>
      {file ? <FaCheckCircle className="mx-auto text-3xl text-emerald-500" /> : <FaCloudUploadAlt className="mx-auto text-3xl text-orange-500" />}
      <span className="mt-2 block"><Label text={label} required /></span>
      <span className="mt-1 block break-all text-xs text-slate-500">{file ? file.name : hint}</span>
      <input ref={inputRef} type="file" required className="mt-4 w-full text-xs file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:font-bold file:text-white" {...props} />
    </label>
    <ErrorText>{error}</ErrorText>
  </div>
);

const StudentOnboarding = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState(() => ({ ...INITIAL_FORM, referral_code: (searchParams.get("ref") || "").trim().toUpperCase() }));
  const [files, setFiles] = useState({ profileImage: null, resume: null });
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [courses, setCourses] = useState([]);
  const resumeRef = useRef(null);
  const formRef = useRef(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const fallback = () => Object.values(COURSES_ENUM).map((title) => ({ title }));
    getCourses()
      .then((response) => {
        const active = Array.isArray(response) ? response.filter((course) => course?.is_active !== false) : [];
        if (!cancelled) setCourses(active.length ? active : fallback());
      })
      .catch(() => {
        if (!cancelled) setCourses(fallback());
      });
    return () => { cancelled = true; };
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked, files: inputFiles } = event.target;
    if (type === "file") {
      setFiles((prev) => ({ ...prev, [name]: inputFiles[0] || null }));
      const errorField = name === "profileImage" ? "profile_image" : name;
      setFieldErrors((prev) => ({ ...prev, [errorField]: "" }));
    } else if (type === "checkbox") {
      setForm((prev) => ({ ...prev, [name]: checked }));
    } else {
      const nextValue = name === "referral_code" ? value.toUpperCase() : value;
      setForm((prev) => ({ ...prev, [name]: nextValue }));
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.agree) {
      toast.error("Please agree to the Terms & Conditions and Privacy Policy");
      return;
    }

    const parsed = userRegistrationSchema.safeParse(form);

    if (!parsed.success) {
      const errors = mapZodIssuesToFieldErrors(parsed.error);
      setFieldErrors(errors);
      const wrongStep = STEPS.findIndex((item) => item.fields.some((name) => errors[name]));
      if (wrongStep >= 0) setStep(wrongStep);
      toast.error("Please fix the highlighted errors");
      return;
    }
    if (!files.profileImage) {
      setFieldErrors((previous) => ({ ...previous, profile_image: "A profile image is required" }));
      toast.error("Upload a profile image to continue");
      return;
    }
    if (!files.resume) {
      setFieldErrors((previous) => ({ ...previous, resume: "A resume is required" }));
      toast.error("Upload your resume to continue");
      resumeRef.current?.focus();
      return;
    }

    try {
      setLoading(true);

      const referralCode = form.referral_code.trim().toUpperCase();
      if (referralCode) {
        const referralCheck = await validateReferralCode(referralCode);
        if (!referralCheck.valid) {
          setFieldErrors((previous) => ({ ...previous, referral_code: "This referral code is invalid or inactive" }));
          setStep(2);
          toast.error("Please check the referral code and try again");
          return;
        }
      }

      const profile_image = await uploadProfileImage(files.profileImage);

      const resumeType = files.resume.type || "application/octet-stream";
      const uploadUrlObject = await getEnrollUploadUrls([{ inputName: "resume", filename: files.resume.name, filetype: resumeType }]);
      if (!uploadUrlObject.resume?.uploadUrl || !uploadUrlObject.resume?.fileKey) {
        throw new Error("AWS did not return a usable resume upload URL");
      }
      await putObjectService(uploadUrlObject.resume.uploadUrl, files.resume, resumeType);

      await createStudent({
        ...parsed.data,
        referral_code: referralCode || undefined,
        profile_image,
        resume: uploadUrlObject.resume.fileKey,
      });

      const authData = await login({ email: parsed.data.email, password: parsed.data.password });
      storeActions.setAuth({
        user: authData.user,
        token: authData.tokens.access_token,
        refreshToken: authData.tokens.refresh_token,
      });

      toast.success("Student account and profile created successfully!");
      const requestedReturn = searchParams.get("returnTo");
      const safeReturn = requestedReturn?.startsWith("/") && !requestedReturn.startsWith("//") ? requestedReturn : "/dashboard";
      navigate(safeReturn);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to create account");
    } finally {
      setLoading(false);
    }
  };

  const bind = (name) => ({ name, value: form[name], onChange: handleChange, error: fieldErrors[name] });

  const handleStepSubmit = (event) => {
    event.preventDefault();
    if (loading) return;
    // Aakhri step par poora form check hota hai, warna sirf current step
    const scope = step === LAST_STEP ? formRef.current : formRef.current.querySelector(`[data-step="${step}"]`);
    const invalid = scope.querySelector("input:invalid, select:invalid");
    if (invalid) {
      const section = invalid.closest("[data-step]");
      if (section) setStep(Number(section.dataset.step));
      setTimeout(() => invalid.reportValidity(), 50);
      return;
    }
    if (step < LAST_STEP) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    handleSubmit(event);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 pb-16 pt-32">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-2xl lg:grid-cols-[320px_1fr]">
        {/* Step list */}
        <aside className="bg-gradient-to-b from-orange-500 to-amber-400 p-7 text-slate-900 sm:p-9">
          <h1 className="text-3xl font-black leading-tight">Join First Track</h1>
          <p className="mt-2 text-sm font-semibold">Four short steps to your student account.</p>
          <ol className="mt-8 flex gap-3 lg:block lg:space-y-6">
            {STEPS.map((item, index) => (
              <li key={item.title}>
                <button type="button" disabled={index > step || loading} onClick={() => setStep(index)} aria-current={index === step ? "step" : undefined} className="flex items-center gap-4 text-left enabled:cursor-pointer">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-black ${index === step ? "bg-slate-900 text-white ring-4 ring-white/60" : index < step ? "bg-white text-emerald-600" : "bg-white/40"}`}>
                    {index < step ? <FaCheck /> : index + 1}
                  </span>
                  <span className="hidden lg:block">
                    <span className="block font-black">{item.title}</span>
                    <span className="block text-xs font-semibold">{item.hint}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-10 text-sm font-semibold">
            Already registered? <Link to="/login" className="font-black underline">Log in</Link>
          </p>
        </aside>

        <form ref={formRef} onSubmit={handleStepSubmit} noValidate className="flex min-w-0 flex-col p-6 sm:p-10">
          <div className="mb-8">
            <p className="text-sm font-bold text-orange-600">Step {step + 1} of {STEPS.length}</p>
            <h2 className="mt-1 text-3xl font-black text-slate-900">{STEPS[step].title}</h2>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-orange-100">
              <div className="h-full rounded-full bg-orange-500 transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
            </div>
          </div>

          <Section index={0} step={step}>
            <Field label="First Name" autoComplete="given-name" required {...bind("first_name")} />
            <Field label="Middle Name" autoComplete="additional-name" {...bind("middle_name")} />
            <Field label="Last Name" autoComplete="family-name" {...bind("last_name")} />
            <Field label="Date of Birth" type="date" max={new Date().toISOString().slice(0, 10)} required {...bind("dob")} />
            <label>
              <Label text="Gender" required />
              <select name="gender" value={form.gender} onChange={handleChange} required className={inputClass()}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <Field label="Phone Number" type="tel" autoComplete="tel" placeholder="+91 9876543210" required {...bind("phone_number")} />
          </Section>

          <Section index={1} step={step}>
            <div className="md:col-span-2">
              <Field label="Email Address" type="email" autoComplete="email" placeholder="you@example.com" required {...bind("email")} />
            </div>
            <Field label="Password" type="password" autoComplete="new-password" placeholder="Min 8: A-Z, 0-9, symbol" required {...bind("password")} />
            <Field label="Confirm Password" type="password" autoComplete="new-password" placeholder="Re-enter password" required {...bind("confirm_password")} />
          </Section>

          <Section index={2} step={step}>
            <Field label="District / City" required {...bind("district")} />
            <Field label="State" required {...bind("state")} />
            <Field label="PIN Code" inputMode="numeric" maxLength={6} required {...bind("pin")} />
            <Field label="Highest Qualification" placeholder="e.g. B.Tech / BCA / MCA / Diploma" required {...bind("qualification")} />
            <Field label="College / University" placeholder="Your college name" required {...bind("college")} />
            <div>
              <label>
                <Label text="Course of Interest" required />
                <select name="course_interest" value={form.course_interest} onChange={handleChange} required aria-invalid={Boolean(fieldErrors.course_interest)} className={inputClass(fieldErrors.course_interest)}>
                  <option value="">Select a course</option>
                  {courses.map((course) => (
                    <option key={course.id || course.title} value={course.title}>{course.title}</option>
                  ))}
                </select>
              </label>
              <ErrorText>{fieldErrors.course_interest}</ErrorText>
              <p className="mt-1.5 text-xs text-slate-500">This records your interest. Enrollment and payment are done separately.</p>
            </div>
            <div className="md:col-span-2">
              <Field label="Referral Code (optional)" placeholder="Enter your friend's code, e.g. FTS..." maxLength={24} autoComplete="off" {...bind("referral_code")} />
              <p className="mt-1.5 text-xs text-slate-500">Your referrer gets a reward after your first successful course payment.</p>
            </div>
          </Section>

          <Section index={3} step={step}>
            <FileBox label="Profile Image" hint="JPEG, PNG or WebP, up to 5 MB" name="profileImage" accept="image/jpeg,image/png,image/webp" file={files.profileImage} error={fieldErrors.profile_image} onChange={handleChange} />
            <FileBox label="Resume" hint="PDF, DOC or DOCX" name="resume" accept=".pdf,.doc,.docx" file={files.resume} error={fieldErrors.resume} inputRef={resumeRef} onChange={handleChange} />
          </Section>

          {step === LAST_STEP && (
            <label className="mt-6 flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <input type="checkbox" name="agree" checked={form.agree} onChange={handleChange} required className="mt-0.5 h-5 w-5 accent-orange-500" />
              <span>
                I agree to the <Link to="/terms-of-use" className="font-bold text-orange-600 underline">Terms &amp; Conditions</Link> and{" "}
                <Link to="/privacy-policy" className="font-bold text-orange-600 underline">Privacy Policy</Link>.
              </span>
            </label>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-8">
            {step > 0 ? (
              <button type="button" disabled={loading} onClick={() => setStep(step - 1)} className="inline-flex items-center gap-2 rounded-full border-2 border-slate-200 px-6 py-3 font-bold text-slate-700 hover:border-orange-400 disabled:opacity-60">
                <FaArrowLeft /> Back
              </button>
            ) : <span />}
            <button type="submit" disabled={loading} className="inline-flex items-center gap-3 rounded-full bg-slate-900 px-8 py-4 font-black text-white shadow-lg transition hover:bg-slate-700 disabled:opacity-60">
              {step < LAST_STEP ? <>Continue <FaArrowRight /></> : loading ? <>Registering... <FaSpinner className="animate-spin" /></> : <>Register as Student <FaPaperPlane /></>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentOnboarding;
