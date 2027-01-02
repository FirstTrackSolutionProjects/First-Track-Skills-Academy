import { getCoursePricing, formatCoursePrice } from "../../../utils/coursePricing";
import { formatCourseDuration } from "../../../utils/courseDuration";

export const initialStudentFilters = {
  search: "",
  college_id: "",
  course_id: "",
  batch_timing: "",
  enrollment_status: "",
  sort_by: "joined_at",
  sort_direction: "desc",
  page: 1,
  limit: 20,
};

export const initialAdminForm = {
  first_name: "",
  middle_name: "",
  last_name: "",
  email: "",
  password: "",
  confirm_password: "",
  department: "",
  phone_number: "",
  role: "ADMIN",
};

export const initialMentorForm = {
  first_name: "",
  middle_name: "",
  last_name: "",
  email: "",
  phone_number: "",
  password: "",
  confirm_password: "",
  subjects_text: "",
  bio: "",
  role: "MENTOR",
};

export const initialCourseForm = {
  title: "",
  slug: "",
  category: "FRONTEND",
  description: "",
  duration_weeks: 12,
  thumbnail_url: "",
  google_classroom_link: "",
};

export const initialBatchForm = {
  course_id: "",
  mentor_id: "",
  batch_name: "",
  batch_timing: "MORNING",
  start_date: "",
  end_date: "",
  status: "ACTIVE",
};

export const adminMenuRouteSlugs = {
  Dashboard: "dashboard",
  Operations: "operations",
  "Admin Data": "admin-data",
  "Add Admin": "add-admin",
  "Mentor Data": "mentor-data",
  "Mentor Availability": "mentor-availability",
  "Add Mentor": "add-mentor",
  "Course Data": "course-data",
  "Add Course": "add-course",
  "Batch Data": "batch-data",
  "Add Batch": "add-batch",
  "College Names": "college-names",
  "College Verification": "college-verification",
  Pending: "pending-colleges",
  Approved: "approved-colleges",
  Rejected: "rejected-colleges",
  "All Colleges": "all-colleges",
  "Student Enrollments": "students",
  "Student Accounts": "student-accounts",
  "Student Leave Requests": "student-leave-requests",
  "Student Allocation": "student-allocation",
  Certificates: "certificates",
  "Mark Attendance": "mark-attendance",
  "Attendance Sessions": "attendance-sessions",
  "Schedule Live Class": "schedule-live-class",
  Transactions: "transactions",
  "Referral Withdrawals": "referral-withdrawals",
  Profile: "profile",
};

export const adminMenuByRouteSlug = Object.fromEntries(
  Object.entries(adminMenuRouteSlugs).map(([label, slug]) => [slug, label])
);

export const getAdminMenuFromPath = (pathname, role) => {
  const routeSlug = pathname.split("/").filter(Boolean).at(-1);
  const menu = adminMenuByRouteSlug[routeSlug] || "Dashboard";
  return role && role !== "SUPERADMIN" && ["Admin Data", "Add Admin"].includes(menu) ? "Dashboard" : menu;
};

export const fullName = (user) =>
  [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");

export const getAdminRows = (admin) => [
  { label: "Full Name", value: fullName(admin) || (admin?.role === "SUPERADMIN" ? "First Track Solution Technologies" : "Admin User") },
  { label: "Email Address", value: admin.email || "N/A" },
  { label: "Phone Number", value: admin.phone_number || admin.admin_profile?.phone_number || (admin?.role === "SUPERADMIN" ? "8240742313" : "+91 91000 00001") },
  { label: "System Role", value: admin.role || "ADMIN" },
  { label: "Department", value: admin.department || admin.admin_profile?.department || "Administration" },
  { label: "Account ID", value: `#ADM-${admin.id || "001"}` },
  { label: "Account Status", value: admin.is_active === false ? "Disabled" : "Active Verified" },
  { label: "Account Created", value: admin.created_at ? new Date(admin.created_at).toLocaleString() : "N/A" },
];

export const getMentorRows = (mentor) => {
  const profile = mentor.mentor_profile || {};
  const subjects = Array.isArray(profile.subjects)
    ? profile.subjects.join(", ")
    : profile.subjects || "AWS Deployment, DevOps & Cloud";
  const isActive = (mentor.is_active !== undefined ? mentor.is_active : mentor.user?.is_active) !== false;

  return [
    { label: "Full Name", value: fullName(mentor) || "Aditya Kumar" },
    { label: "Designation", value: profile.designation || "Mentor" },
    { label: "Email Address", value: mentor.email?.startsWith("mentor-roster-") ? "Not added yet" : mentor.email || "N/A" },
    { label: "Phone Number", value: mentor.phone_number || profile.phone_number || "Not provided" },
    { label: "System Role", value: mentor.role || "MENTOR" },
    { label: "Subjects / Expertise", value: subjects },
    { label: "Bio / Experience", value: profile.bio || "AWS Cloud & Deployment mentor guiding students through CI/CD, containerization, and AWS cloud management." },
    { label: "Account ID", value: `#MEN-${mentor.id || "001"}` },
    { label: "Account Status", value: !isActive ? "Disabled" : "Active Instructor" },
    { label: "Account Created", value: mentor.created_at ? new Date(mentor.created_at).toLocaleString() : "N/A" },
  ];
};

export const getStudentRows = (student, includeOwnerFields = false) => {
  const profile = student.student_profile || {};
  const phone = student.phone_number || profile.phone_number || student.phone || "+91 91234 65569";
  const gender = student.gender || profile.gender || "N/A";
  const dob = student.dob || profile.dob ? (student.dob || profile.dob).toString().slice(0, 10) : "N/A";
  const qualification = student.qualification || profile.qualification || "N/A";
  const collegeName = student.student_college || profile.college || student.college_name || "First Track Skills Academy";
  const addressParts = [
    student.district || profile.district,
    student.state || profile.state,
    student.pin || profile.pin ? `PIN: ${student.pin || profile.pin}` : null,
  ].filter(Boolean);
  const location = addressParts.length
    ? addressParts.join(", ")
    : student.college_city
    ? `${student.college_city}, ${student.college_state || ""}`
    : "N/A";
  const isActive = student.is_active !== false;

  return [
    { label: "Student Name", value: student.student_name || fullName(student) || "Student" },
    { label: "Email Address", value: student.email || "N/A" },
    { label: "Phone Number", value: phone },
    { label: "Gender", value: gender },
    { label: "Date of Birth", value: dob },
    { label: "Highest Qualification", value: qualification },
    { label: "College / University", value: collegeName },
    ...(includeOwnerFields ? [
      { label: "Registration Source", value: profile.lead_source || "Not assigned by owner" },
      { label: "Owner Discount", value: `${Number(profile.discount_percentage) || 0}%` },
    ] : []),
    { label: "Address / Location", value: location },
    { label: "System Role", value: student.role || "STUDENT" },
    { label: "Account Status", value: !isActive ? "Disabled" : (student.enrollment_status || "Active Student") },
    { label: "Enrolled Course", value: student.course_title || "AWS Deployment" },
    { label: "Course Category", value: student.course_category || "DEVOPS" },
    { label: "Batch Timing", value: student.batch_timing || "MORNING BATCH" },
    { label: "Enrollment Status", value: student.enrollment_status || "ENROLLED" },
    { label: "Enrollment ID", value: student.enrollment_id ? `#ENR-${student.enrollment_id}` : `#ENR-${student.id || "001"}` },
    { label: "Joined Date", value: student.joined_at ? new Date(student.joined_at).toLocaleString() : (student.created_at ? new Date(student.created_at).toLocaleString() : "N/A") },
    ...(student.profile_image || profile.profile_image
      ? [{ label: "Profile Image", value: "Open profile image", href: student.profile_image || profile.profile_image }]
      : []),
    ...(student.resume || profile.resume
      ? [{ label: "Resume", value: "Open resume", href: student.resume || profile.resume }]
      : []),
  ];
};

export const getCourseRows = (course) => {
  const { basePrice, effectivePrice, gstAmount, totalPrice } = getCoursePricing(course);
  const discountPct = Number(course.discount_percentage) || 0;
  const discountPrice = course.discount_price !== null && course.discount_price !== undefined ? Number(course.discount_price) : null;

  return [
    { label: "Course Title", value: course.title || "N/A" },
    { label: "Course Slug", value: course.slug || "No slug" },
    { label: "Category", value: course.category || "N/A" },
    { label: "Course Fee (before GST)", value: `₹${formatCoursePrice(basePrice)}` },
    { label: "Discount", value: discountPct > 0 ? `${discountPct}% OFF` : (discountPrice !== null && effectivePrice < basePrice ? `Fixed discount (₹${formatCoursePrice(basePrice - effectivePrice)})` : "None (0%)") },
    { label: "Effective Student Fee (before GST)", value: `₹${formatCoursePrice(effectivePrice)}` },
    { label: "GST (18%)", value: `₹${formatCoursePrice(gstAmount)}` },
    { label: "Total Payable", value: `₹${formatCoursePrice(totalPrice)}` },
    { label: "Duration", value: formatCourseDuration(course.duration_weeks) },
    { label: "Description", value: course.description || "No description provided." },
    { label: "Google Classroom Link", value: course.google_classroom_link || "N/A" },
    { label: "Course Status", value: course.is_active === false ? "Disabled" : "Active" },
    { label: "Course ID", value: `#CRS-${course.id}` },
    { label: "Created At", value: course.created_at ? new Date(course.created_at).toLocaleString() : "N/A" },
  ];
};

export const getBatchRows = (batch) => [
  { label: "Batch Name", value: batch.batch_name || "N/A" },
  { label: "Course", value: batch.course?.title || batch.course_title || "N/A" },
  { label: "Mentor / Instructor", value: batch.mentor ? fullName(batch.mentor) : batch.mentor_name || "Unassigned" },
  { label: "Batch Timing", value: `${batch.batch_timing || "MORNING"} BATCH` },
  { label: "Start Date", value: batch.start_date ? new Date(batch.start_date).toLocaleDateString() : "N/A" },
  { label: "End Date", value: batch.end_date ? new Date(batch.end_date).toLocaleDateString() : "N/A" },
  { label: "Status", value: batch.status || "ACTIVE" },
  { label: "Enrolled Students", value: `${batch.student_count ?? batch.enrollments?.length ?? 0} students` },
  { label: "Batch ID", value: `#BTC-${batch.id}` },
  { label: "Created At", value: batch.created_at ? new Date(batch.created_at).toLocaleString() : "N/A" },
];

