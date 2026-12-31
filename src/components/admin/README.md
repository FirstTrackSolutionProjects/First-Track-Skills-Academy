# Dashboard code map

## Admin
- `src/pages/admin/AdminDashboard.jsx` is the admin dashboard route page and owns shared admin state and navigation.
- `src/components/admin/layout/AdminDashboardNavigation.jsx` contains the admin sidebar and header.
- `src/components/admin/overview/AdminOverviewPanels.jsx` contains overview cards and metrics.
- `src/components/admin/admins/AdminManagementPanel.jsx` contains the admin directory.
- `src/components/admin/students/StudentManagementPanels.jsx` contains student enrollment/account UI, filtering, and account actions.
- `src/components/admin/mentors/MentorManagementPanels.jsx` contains the mentor directory and availability UI/actions.
- `src/components/admin/attendance/StudentLeaveRequestsPanel.jsx` contains admin leave review actions.
- `src/components/admin/operations/OperationsPanel.jsx` owns operations health, queue retry, audit logs, and restore actions.
- `src/components/admin/courses/` contains course and batch data views plus course pricing/duration editing.
- `src/components/admin/batches/` contains batch roster, mentor assignment, allocation, and transfer UI/actions.
- `src/components/admin/forms/AdminEntityForms.jsx` contains admin, mentor, course, and batch create forms.
- `src/components/admin/accounts/AdminAccountModals.jsx` contains detail/edit/status/delete actions for records.
- `src/components/admin/shared/` contains reusable admin widgets and the people directory.

## Student and mentor
`src/pages/student/StudentDashboard.jsx` and `src/pages/mentor/MentorDashboard.jsx` are role-specific route entries. They share the shell in `src/pages/roles/RoleDashboard.jsx`. Student feature panels are under `src/components/student/`; mentor feature panels are under `src/components/mentor/`.

## College
`src/pages/college/CollegeDashboard.jsx` is the college dashboard route.

The older page files at `src/pages/AdminDashboard.jsx`, `src/pages/RoleDashboard.jsx`, and `src/pages/CollegeDashboard.jsx` re-export the new page modules for compatibility. The application routes import role-folder pages directly.
