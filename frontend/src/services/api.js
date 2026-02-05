import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Remove default Content-Type so multipart/form-data can be set by browser
api.defaults.headers.common = {
  'Accept': 'application/json',
};

export const registerEmployee = async (formData) => {
  const response = await api.post('/register', formData);
  return response.data;
};

export const recognizeFace = async (imageFile) => {
  const formData = new FormData();
  formData.append('image', imageFile);
  
  const response = await api.post('/recognize', formData);
  return response.data;
};

export const getEmployees = async () => {
  const response = await api.get('/employees');
  return response.data;
};

export const getAttendance = async (params = {}) => {
  const response = await api.get('/attendance', { params });
  return response.data;
};

export const getEmployeeAttendance = async (employeeId) => {
  const response = await api.get(`/attendance/${employeeId}`);
  return response.data;
};

export const deleteEmployee = async (employeeId) => {
  const response = await api.delete(`/employees/${employeeId}`);
  return response.data;
};

export default api;