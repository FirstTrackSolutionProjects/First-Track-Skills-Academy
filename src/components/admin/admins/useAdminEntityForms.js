import { useState } from "react";
import { toast } from "react-toastify";
import { createAdmin } from "../../../service/adminService";
import { createBatch, createCourse } from "../../../service/courseService";
import { createMentor } from "../../../service/mentorService";
import { adminOnboardingSchema } from "../../../validator/adminProfileSchema";
import { mentorOnboardingSchema } from "../../../validator/mentorSchema";
import { createBatchSchema, createCourseSchema } from "../../../validator/courseSchema";
import { mapZodIssuesToFieldErrors } from "../../../validator/validation";
import { initialAdminForm, initialMentorForm, initialCourseForm, initialBatchForm } from "./adminDashboardConfig";
import uploadProfileImage from "../../../services/profileImageUpload";

export default function useAdminEntityForms(loadBaseData) {
  const [adminForm, setAdminForm] = useState(initialAdminForm);
  const [mentorForm, setMentorForm] = useState(initialMentorForm);
  const [adminImageFile, setAdminImageFile] = useState(null);
  const [mentorImageFile, setMentorImageFile] = useState(null);
  const [courseForm, setCourseForm] = useState(initialCourseForm);
  const [batchForm, setBatchForm] = useState(initialBatchForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formLoading, setFormLoading] = useState(false);

  const changeAdminForm = (name, value) => {
    setAdminForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const changeMentorForm = (name, value) => {
    setMentorForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const changeCourseForm = (name, value) => {
    setCourseForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const changeBatchForm = (name, value) => {
    setBatchForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const submitAdmin = async (event) => {
    event.preventDefault();

    if (!adminImageFile) {
      setFieldErrors((previous) => ({ ...previous, profile_image: "A profile image is required" }));
      toast.error("Upload an admin profile image to continue");
      return;
    }

    const parsed = adminOnboardingSchema.safeParse(adminForm);
    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setFormLoading(true);
      const profile_image = await uploadProfileImage(adminImageFile);
      await createAdmin({ ...parsed.data, profile_image });
      toast.success("Admin account created");
      setAdminForm(initialAdminForm);
      setAdminImageFile(null);
      setFieldErrors({});
      await loadBaseData(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setFormLoading(false);
    }
  };

  const submitMentor = async (event) => {
    event.preventDefault();

    if (!mentorImageFile) {
      setFieldErrors((previous) => ({ ...previous, profile_image: "A profile image is required" }));
      toast.error("Upload a mentor profile image to continue");
      return;
    }

    const mentorPayload = {
      ...mentorForm,
      subjects: mentorForm.subjects_text.split(",").map((subject) => subject.trim()).filter(Boolean),
    };
    delete mentorPayload.subjects_text;

    const parsed = mentorOnboardingSchema.safeParse(mentorPayload);
    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setFormLoading(true);
      const profile_image = await uploadProfileImage(mentorImageFile);
      await createMentor({ ...parsed.data, profile_image });
      toast.success("Mentor account created");
      setMentorForm(initialMentorForm);
      setMentorImageFile(null);
      setFieldErrors({});
      await loadBaseData(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setFormLoading(false);
    }
  };

  const submitCourse = async (event) => {
    event.preventDefault();

    const parsed = createCourseSchema.safeParse(courseForm);
    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setFormLoading(true);
      await createCourse(parsed.data);
      toast.success("Course created");
      setCourseForm(initialCourseForm);
      setFieldErrors({});
      await loadBaseData(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setFormLoading(false);
    }
  };

  const submitBatch = async (event) => {
    event.preventDefault();

    const parsed = createBatchSchema.safeParse(batchForm);
    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setFormLoading(true);
      await createBatch(parsed.data);
      toast.success("Batch created");
      setBatchForm(initialBatchForm);
      setFieldErrors({});
      await loadBaseData(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setFormLoading(false);
    }
  };
  return {
    forms: { adminForm, mentorForm, courseForm, batchForm, fieldErrors, formLoading, adminImageFile, mentorImageFile },
    actions: { setFieldErrors, setAdminImageFile, setMentorImageFile, changeAdminForm, changeMentorForm, changeCourseForm, changeBatchForm, submitAdmin, submitMentor, submitCourse, submitBatch },
  };
}
