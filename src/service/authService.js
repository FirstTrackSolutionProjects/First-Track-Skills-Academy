import axiosAuthInstance from '../axiosInstance/axiosAuthInstance';
import { storeActions } from '../store/useStore';

export const login = async (payload) => {
  const response = await axiosAuthInstance.post('/login', payload);
  return response.data.data;
};

export const refreshTokenApi = async (refreshToken) => {
  const response = await axiosAuthInstance.post('/refresh-token', {
    refresh_token: refreshToken,
  });
  return response.data.data;
};

export const logoutUser = async () => {
  const refreshToken = storeActions.getRefreshToken();
  const accessToken = storeActions.getAccessToken();

  // End the local session immediately so the user must authenticate again,
  // even if the server logout request is slow or unavailable.
  storeActions.clearAuth();

  try {
    if (refreshToken) {
      await axiosAuthInstance.post(
        '/logout',
        { refresh_token: refreshToken },
        accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined
      );
    }
  } catch (err) {
    console.warn("Server logout notification failed:", err);
  }
};

export const forgotPassword = async (payload) => {
  const response = await axiosAuthInstance.post('/forgot-password', payload);
  return response.data;
};

export const resetPassword = async (payload) => {
  const response = await axiosAuthInstance.post('/reset-password', payload);
  return response.data;
};
