import axios from "axios";
import { attachAuthInterceptors } from "../axiosInstance/authInterceptor";

const rawBackendUrl =
  import.meta.env.VITE_APP_BACKEND_URL ||
  import.meta.env.VITE_APP_API_URL ||
  "";
const BACKEND_URL = rawBackendUrl.replace(/\/+$/, "");

const axiosMentorInstance = axios.create({
  baseURL: `${BACKEND_URL}/mentor`,
  withCredentials: true,
});

attachAuthInterceptors(axiosMentorInstance);

export const createMentor = async (payload) => {
  const response = await axiosMentorInstance.post("/", payload);
  return response.data.data;
};

export const getMentors = async (params = {}) => {
  const response = await axiosMentorInstance.get("/", {
    params,
  });
  return response.data.data;
};

export const ensureAcademyMentorRoster = async () => {
  const response = await axiosMentorInstance.post("/ensure-academy-roster");
  return response.data.data;
};

export const updateMentorProfile = async (userId, payload) => {
  const response = await axiosMentorInstance.patch(`/${userId}/profile`, payload);
  return response.data.data;
};

export const updateMyMentorProfile = async (payload) => {
  const response = await axiosMentorInstance.patch("/me/profile", payload);
  return response.data.data;
};

export const getMyMentorProfile = async () => {
  const response = await axiosMentorInstance.get("/me/profile");
  return response.data.data;
};

export const getMentorUnavailability = async (mentorId) => (await axiosMentorInstance.get(`/${mentorId}/unavailability`)).data.data;
export const addMentorUnavailability = async (mentorId, payload) => (await axiosMentorInstance.post(`/${mentorId}/unavailability`, payload)).data.data;
export const removeMentorUnavailability = async (mentorId, leaveId) => (await axiosMentorInstance.delete(`/${mentorId}/unavailability/${leaveId}`)).data;
