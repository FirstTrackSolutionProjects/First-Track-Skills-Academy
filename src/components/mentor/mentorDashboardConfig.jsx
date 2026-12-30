import { FaBookOpen, FaCalendarCheck, FaClock, FaHome, FaLayerGroup, FaUserTie } from "react-icons/fa";

export const mentorRoleCopy = {
  label: "MENTOR PANEL",
  title: "Mentor Dashboard",
  subtitle: "Your batches, course assignments, attendance and profile.",
  icon: <FaUserTie />,
};

export const mentorMenu = [
  { title: "Overview", icon: <FaHome />, items: [{ name: "Dashboard", icon: <FaHome /> }] },
  { title: "Batches", icon: <FaLayerGroup />, items: [{ name: "Batches", icon: <FaLayerGroup /> }, { name: "Batch Timings", icon: <FaClock /> }] },
  { title: "Teaching", icon: <FaBookOpen />, items: [{ name: "Courses", icon: <FaBookOpen /> }, { name: "Attendance", icon: <FaCalendarCheck /> }] },
  { title: "Leave", icon: <FaCalendarCheck />, items: [{ name: "Leave Requests", icon: <FaCalendarCheck /> }] },
  { title: "Account", icon: <FaUserTie />, items: [{ name: "Profile", icon: <FaUserTie /> }] },
];
