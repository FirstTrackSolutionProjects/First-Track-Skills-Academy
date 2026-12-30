import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FaPaperPlane, FaSignInAlt, FaSpinner, FaBuilding } from "react-icons/fa";
import AuthFormShell from "../components/forms/AuthFormShell";
import FormInput from "../components/forms/FormInput";
import FormSelect from "../components/forms/FormSelect";
import { login } from "../service/authService";
import { verifyPartner } from "../service/collegeService";
import { getCourses } from "../service/courseService";
import { formatCoursePrice, getCoursePricing } from "../utils/coursePricing";
import { formatCourseDuration } from "../utils/courseDuration";
import { createStudent } from "../service/userService";
import useStore from "../store/useStore";
import { storeActions } from "../store/useStore";
import { loginSchema } from "../validator/loginSchema";
import { userRegistrationSchema } from "../validator/userSchema";
import { mapZodIssuesToFieldErrors } from "../validator/validation";
import uploadProfileImage from "../services/profileImageUpload";
import getEnrollUploadUrls from "../services/courses/get_enroll_upload_urls.courses.service";
import putObjectService from "../services/putObjectService";

const INITIAL_FORM = {
  first_name: "",
  middle_name: "",
  last_name: "",
  email: "",
  password: "",
  confirm_password: "",
  role: "STUDENT",
};

const PartnerJoin = () => {
  const { partnerCode } = useParams();
  const navigate = useNavigate();
  const { auth } = useStore();
  const [form, setForm] = useState(INITIAL_FORM);
  const [profileImage, setProfileImage] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [loginFieldErrors, setLoginFieldErrors] = useState({});
  const [partner, setPartner] = useState(null);
  const [courses, setCourses] = useState([]);
  const [courseBatchTiming, setCourseBatchTiming] = useState({});
  const [mode, setMode] = useState("signup");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const isStudentLoggedIn = auth?.token && auth?.user?.role === "STUDENT";

  const loadCourses = useCallback(async () => {
    try {
      const courseData = await getCourses();
      setCourses(courseData || []);
    } catch (error) {
      console.warn("Could not load courses:", error);
    }
  }, []);

  useEffect(() => {
    const loadPartner = async () => {
      try {
        const data = await verifyPartner(partnerCode);
        setPartner(data);
      } catch (error) {
        toast.error(error.message);
      } finally {
        setChecking(false);
      }
    };

    loadPartner();
    const courseLoadTimer = window.setTimeout(() => { void loadCourses(); }, 0);
    return () => window.clearTimeout(courseLoadTimer);
  }, [partnerCode, loadCourses]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleLoginChange = (event) => {
    const { name, value } = event.target;
    setLoginForm((prev) => ({ ...prev, [name]: value }));
    setLoginFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const saveAuthAndLoadCourses = async (authData) => {
    storeActions.setAuth({
      user: authData.user,
      token: authData.tokens.access_token,
      refreshToken: authData.tokens.refresh_token,
    });
    await loadCourses(authData.tokens.access_token);
  };

  const handleAccountSubmit = async (event) => {
    event.preventDefault();

    if (!profileImage) {
      setFieldErrors((previous) => ({ ...previous, profile_image: "A profile image is required" }));
      toast.error("Upload a student profile image to continue");
      return;
    }
    if (!resumeFile) {
      setFieldErrors((previous) => ({ ...previous, resume: "A resume is required" }));
      toast.error("Upload your resume to continue");
      return;
    }

    const accountPayload = {
      first_name: form.first_name,
      middle_name: form.middle_name,
      last_name: form.last_name,
      email: form.email,
      password: form.password,
      confirm_password: form.confirm_password,
      role: "STUDENT",
    };

    const parsed = userRegistrationSchema.safeParse(accountPayload);

    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    const loginPayload = loginSchema.safeParse({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (!loginPayload.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(loginPayload.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setLoading(true);
      const profile_image = await uploadProfileImage(profileImage);
      const uploadUrlObject = await getEnrollUploadUrls([{
        inputName: "resume",
        filename: resumeFile.name,
        filetype: resumeFile.type || "application/octet-stream",
      }]);
      if (!uploadUrlObject.resume?.uploadUrl || !uploadUrlObject.resume?.fileKey) {
        throw new Error("AWS did not return a usable resume upload URL");
      }
      await putObjectService(uploadUrlObject.resume.uploadUrl, resumeFile, resumeFile.type || "application/octet-stream");
      await createStudent({ ...parsed.data, profile_image, resume: uploadUrlObject.resume.fileKey });

      const authData = await login(loginPayload.data);

      await saveAuthAndLoadCourses(authData);
      setFieldErrors({});
      toast.success("Student account created");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();

    const parsed = loginSchema.safeParse(loginForm);

    if (!parsed.success) {
      setLoginFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setLoading(true);
      const authData = await login(parsed.data);
      if (authData.user.role !== "STUDENT") {
        toast.error("Please login with a student account to join this college cohort.");
        return;
      }
      await saveAuthAndLoadCourses(authData);
      setLoginFieldErrors({});
      toast.success("Logged in successfully");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const continueToEnroll = (courseId) => {
    const batchTiming = courseBatchTiming[courseId] || "EVENING";
    navigate(`/join/${partnerCode}/enroll?courseId=${courseId}&batchTiming=${batchTiming}`);
  };

  if (checking) {
    return (
      <AuthFormShell badge="Partner Link" title="Checking Partner Link">
        <div className="flex items-center justify-center gap-3 text-orange-600 font-semibold">
          <FaSpinner className="animate-spin" />
          Verifying partner link...
        </div>
      </AuthFormShell>
    );
  }

  if (!partner) {
    return (
      <AuthFormShell badge="Partner Link" title="Invalid Partner Link">
        <p className="text-center text-gray-600">
          This partner link is inactive, invalid, or not approved.
        </p>
      </AuthFormShell>
    );
  }

  return (
    <AuthFormShell
      badge="Student Onboarding"
      title={`Join ${partner.college_name}`}
      subtitle={`${partner.city}, ${partner.state} college cohort enrollment.`}
    >
      {/* COHORT ADMISSION & FEE POLICY BANNER (Always visible) */}
      <div className="mb-6 rounded-2xl border p-4 sm:p-5 shadow-xs transition bg-gradient-to-r from-orange-50/90 to-amber-50/70 border-orange-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-orange-500 text-white flex items-center justify-center text-base font-bold shadow-xs shrink-0">
              <FaBuilding />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-orange-700">
                Official College Cohort Portal
              </p>
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                {partner.college_name}
              </h3>
            </div>
          </div>
          <span className="shrink-0 self-start sm:self-auto rounded-full border border-orange-200 bg-white px-3 py-1 text-xs font-mono font-bold text-orange-800">
            Partner Code: {partner.partner_code}
          </span>
        </div>
      </div>

      {!isStudentLoggedIn ? (
        <div className="space-y-6">
          {/* PREVIEW OF AVAILABLE COURSES */}
          {courses.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Available Cohort Programs ({courses.length})
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {courses.map((c) => (
                  <div key={c.id} className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">{c.title}</p>
                      <p className="text-[11px] text-slate-500">{formatCourseDuration(c.duration_weeks)}</p>
                    </div>
                    {(() => {
                      const pricing = getCoursePricing(c);
                      return (
                        <span className="shrink-0 text-right">
                          <span className="block text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-md">
                            ₹{formatCoursePrice(pricing.effectivePrice)} + 18% GST
                          </span>
                          {pricing.hasDiscount && (
                            <span className="mt-1 block text-[10px] text-slate-400 line-through">
                              ₹{formatCoursePrice(pricing.basePrice)} + 18% GST
                            </span>
                          )}
                        </span>
                      );
                    })()}
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode === "signup" ? (
      <form onSubmit={handleAccountSubmit}>
        <div className="grid md:grid-cols-3 gap-6">
          <FieldErrorInput label="First Name" name="first_name" value={form.first_name} onChange={handleChange} error={fieldErrors.first_name} required />
          <FieldErrorInput label="Middle Name" name="middle_name" value={form.middle_name} onChange={handleChange} error={fieldErrors.middle_name} />
          <FieldErrorInput label="Last Name" name="last_name" value={form.last_name} onChange={handleChange} error={fieldErrors.last_name} />
          <FieldErrorInput label="Email" type="email" name="email" value={form.email} onChange={handleChange} error={fieldErrors.email} required />
          <FieldErrorInput label="Password" type="password" name="password" value={form.password} onChange={handleChange} error={fieldErrors.password} required />
          <FieldErrorInput label="Confirm Password" type="password" name="confirm_password" value={form.confirm_password} onChange={handleChange} error={fieldErrors.confirm_password} required />
        </div>
        <label className="mt-6 block">
          <span className="mb-2 block font-semibold">Profile Image <span className="text-red-500">*</span></span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            onChange={(event) => {
              setProfileImage(event.target.files?.[0] || null);
              setFieldErrors((previous) => ({ ...previous, profile_image: "" }));
            }}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 file:mr-3 file:rounded-lg file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:text-white"
          />
          {profileImage && <p className="mt-1 text-xs text-emerald-600">Selected: {profileImage.name}</p>}
          <p className="mt-1 text-xs text-gray-500">JPEG, PNG, or WebP; up to 5 MB.</p>
          {fieldErrors.profile_image && <p className="mt-1.5 text-sm font-medium text-red-500">{fieldErrors.profile_image}</p>}
        </label>

        <label className="mt-6 block">
          <span className="mb-2 block font-semibold">Resume <span className="text-red-500">*</span></span>
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            required
            onChange={(event) => {
              setResumeFile(event.target.files?.[0] || null);
              setFieldErrors((previous) => ({ ...previous, resume: "" }));
            }}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 file:mr-3 file:rounded-lg file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:text-white"
          />
          {resumeFile && <p className="mt-1 text-xs text-emerald-600">Selected: {resumeFile.name}</p>}
          <p className="mt-1 text-xs text-gray-500">PDF, DOC, or DOCX.</p>
          {fieldErrors.resume && <p className="mt-1.5 text-sm font-medium text-red-500">{fieldErrors.resume}</p>}
        </label>

        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white py-4 rounded-xl text-lg font-semibold flex items-center justify-center gap-3 transition"
        >
          {loading ? "Submitting..." : "Create Account & Continue"}
          {loading ? <FaSpinner className="animate-spin" /> : <FaPaperPlane />}
        </button>

        <button
          type="button"
          onClick={() => setMode("login")}
          className="mt-5 w-full rounded-xl border border-orange-200 py-4 text-lg font-semibold text-orange-600 transition hover:bg-orange-50"
        >
          Already have an account? Login
        </button>
      </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="grid gap-6">
            <FormInput
              label="Email"
              type="email"
              name="email"
              value={loginForm.email}
              onChange={handleLoginChange}
              className={loginFieldErrors.email ? "border-red-400 focus:ring-red-300" : ""}
              aria-invalid={Boolean(loginFieldErrors.email)}
              required
            />
            {loginFieldErrors.email && <p className="-mt-4 text-sm font-medium text-red-500">{loginFieldErrors.email}</p>}
            <FormInput
              label="Password"
              type="password"
              name="password"
              value={loginForm.password}
              onChange={handleLoginChange}
              className={loginFieldErrors.password ? "border-red-400 focus:ring-red-300" : ""}
              aria-invalid={Boolean(loginFieldErrors.password)}
              required
            />
            {loginFieldErrors.password && <p className="-mt-4 text-sm font-medium text-red-500">{loginFieldErrors.password}</p>}
            <button
              type="submit"
              disabled={loading}
              className="bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white py-4 rounded-xl text-lg font-semibold flex items-center justify-center gap-3 transition"
            >
              {loading ? "Logging in..." : "Login and Continue"}
              {loading ? <FaSpinner className="animate-spin" /> : <FaSignInAlt />}
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className="rounded-xl border border-orange-200 py-4 text-lg font-semibold text-orange-600 transition hover:bg-orange-50"
            >
              Need an account? Sign up
            </button>
          </form>
        )}
        </div>
      ) : (
        <div>
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 mb-8">
            <p className="font-semibold text-gray-900">College</p>
            <p className="text-orange-600 mt-2">{partner.college_name}</p>
          </div>

          <h2 className="text-2xl font-bold mb-6">Choose a Course</h2>

          {courses.length === 0 ? (
            <p className="text-gray-600">No active courses found.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {courses.map((course) => (
                <div key={course.id} className="border border-gray-200 rounded-2xl p-5">
                  <p className="text-sm font-semibold text-orange-600">{course.category}</p>
                  <h3 className="text-xl font-bold mt-2">{course.title}</h3>
                  <p className="text-gray-600 mt-2 text-sm">{course.description}</p>
                  
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs font-semibold text-gray-700">{formatCourseDuration(course.duration_weeks)}</span>
                    {(() => {
                      const pricing = getCoursePricing(course);
                      return (
                        <span className="text-right">
                          <span className="block text-lg font-black text-slate-900">
                            ₹{formatCoursePrice(pricing.effectivePrice)} + 18% GST
                          </span>
                          {pricing.hasDiscount && (
                            <span className="block text-xs text-slate-400 line-through">
                              ₹{formatCoursePrice(pricing.basePrice)} + 18% GST
                            </span>
                          )}
                        </span>
                      );
                    })()}
                  </div>

                  <div className="mt-3">
                    <FormSelect
                      label="Batch Timing"
                      value={courseBatchTiming[course.id] || "EVENING"}
                      onChange={(event) =>
                        setCourseBatchTiming((prev) => ({
                          ...prev,
                          [course.id]: event.target.value,
                        }))
                      }
                    >
                      <option value="MORNING">Morning</option>
                      <option value="AFTERNOON">Afternoon</option>
                      <option value="EVENING">Evening</option>
                      <option value="NIGHT">Night</option>
                    </FormSelect>
                  </div>

                  <button
                    onClick={() => continueToEnroll(course.id)}
                    className="mt-5 w-full py-3.5 rounded-xl font-bold transition shadow-sm cursor-pointer flex items-center justify-center gap-2 text-white bg-purple-600 hover:bg-purple-700"
                  >
                    <span>Apply for Cohort</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AuthFormShell>
  );
};

const FieldErrorInput = ({ error, ...props }) => (
  <div>
    <FormInput
      {...props}
      className={error ? "border-red-400 focus:ring-red-300" : ""}
      aria-invalid={Boolean(error)}
    />
    {error && <p className="mt-1.5 text-sm font-medium text-red-500">{error}</p>}
  </div>
);

export default PartnerJoin;
