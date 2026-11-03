import axiosInstance from './axiosInstance';

/**
 * Login with credentials
 * @param {string} login_id - User email, mobile or login ID
 * @param {string} password - User password
 * @returns {Promise} - Response object with user details and token
 */
export const loginWithCredentials = async (login_id, password) => {
  try {
    const response = await axiosInstance.post('/auth/login', {
      login_id,
      password,
    });

    // The response data contains token and user details nested in 'data'
    const responseData = response.data.data || response.data;
    const user = responseData.user || responseData.owner;
    return {
      success: true,
      token: responseData.token,
      user: user
        ? {
            ...user,
            setup_required:
              responseData.setup_required ?? user.setup_required,
            tenant_ready: responseData.tenant_ready ?? user.tenant_ready,
          }
        : user,
      setup_required: responseData.setup_required,
      tenant_ready: responseData.tenant_ready,
      message: response.data.message || responseData.message || response.data.msg,
    };
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.msg || error.message;
    throw new Error(message);
  }
};

/**
 * Logout logic - can be used to notify backend if needed
 */
export const logoutApi = async () => {
  const response = await axiosInstance.post('/auth/logout');
  return {
    success: true,
    message: response.data?.message || 'Logged out successfully',
  };
};

/**
 * Send OTP to user's mobile/email
 * @param {string} own_login_id - User email, mobile or login ID
 * @returns {Promise} - Response object with message
 */
export const sendOtp = async (own_login_id) => {
  try {
    const response = await axiosInstance.post('/auth/send-otp', {
      own_login_id,
    });
    return {
      success: true,
      message: response.data.message || response.data.msg,
      data: response.data,
    };
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.msg || error.message;
    throw new Error(message);
  }
};

/**
 * Verify OTP and login user
 * @param {string} own_login_id - User email, mobile or login ID
 * @param {string} otp - User OTP
 * @returns {Promise} - Response object with user details and token
 */
export const verifyAndLogin = async (own_login_id, otp) => {
  try {
    const response = await axiosInstance.post('/auth/verify-otp', {
      own_login_id,
      otp,
    });
    // The response data contains token and user details nested in 'data'
    const responseData = response.data.data || response.data;
    const user = responseData.user || responseData.owner;
    return {
      success: true,
      token: responseData.token,
      user: user
        ? {
            ...user,
            setup_required:
              responseData.setup_required ?? user.setup_required,
            tenant_ready: responseData.tenant_ready ?? user.tenant_ready,
          }
        : user,
      message: response.data.message || responseData.message || response.data.msg,
    };
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.msg || error.message;
    throw new Error(message);
  }
};

export const verifyToken = async () => {
  try {
    const response = await axiosInstance.get('/auth/verify-token');
    return { valid: true, data: response.data };
  } catch (error) {
    return { valid: false };
  }
};

export const provisionLocalTenant = async () => {
  try {
    const response = await axiosInstance.post('/auth/provision-local-tenant');
    return response.data?.data || response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message);
  }
};

const LOCAL_DB_MAINTENANCE_TIMEOUT = 120000;

export const applyLocalTenantMigration = async () => {
  try {
    const response = await axiosInstance.post(
      '/auth/local-tenant/apply-migration',
      {},
      { timeout: LOCAL_DB_MAINTENANCE_TIMEOUT }
    );
    return {
      data: response.data?.data,
      message: response.data?.message,
    };
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message);
  }
};

export const applyLocalTenantSeeds = async () => {
  try {
    const response = await axiosInstance.post(
      '/auth/local-tenant/apply-seeds',
      {},
      { timeout: LOCAL_DB_MAINTENANCE_TIMEOUT }
    );
    return {
      data: response.data?.data,
      message: response.data?.message,
    };
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message);
  }
};

export const getMyProfile = async () => {
  try {
    const response = await axiosInstance.get('/auth/me');
    return {
      success: true,
      data: response.data.data || response.data,
      message: response.data.message,
    };
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message);
  }
};

export const updateMyProfile = async (formData) => {
  try {
    const response = await axiosInstance.patch('/auth/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      success: true,
      data: response.data.data || response.data,
      message: response.data.message || 'Profile updated successfully.',
    };
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message);
  }
};

export const changePassword = async ({ old_password, new_password, confirm_password }) => {
  try {
    const response = await axiosInstance.post('/auth/change-password', {
      old_password,
      new_password,
      confirm_password,
    });
    return {
      success: true,
      message: response.data.message || 'Password updated successfully.',
    };
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(message);
  }
};
