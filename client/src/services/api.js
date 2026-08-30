import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

export const submitApplication = async (formData) => {
  const res = await api.post('/apply', formData);
  return res.data;
};

export const getApplicants = async (domain = 'all', status = 'all', search = '', page = 1, adminKey = '') => {
  const res = await api.get('/admin/applicants', {
    params: { domain, status, search, page },
    headers: { 'x-admin-key': adminKey }
  });
  return res.data;
};

export const updateApplicantStatus = async (id, status, adminKey) => {
  const res = await api.put(`/admin/applicants/${id}/status`, { status }, {
    headers: { 'x-admin-key': adminKey }
  });
  return res.data;
};

export const deleteApplicant = async (id, adminKey) => {
  const res = await api.delete(`/admin/applicants/${id}`, {
    headers: { 'x-admin-key': adminKey }
  });
  return res.data;
};

export const downloadCSV = async (adminKey) => {
  const res = await api.get('/admin/export', {
    headers: { 'x-admin-key': adminKey },
    responseType: 'blob'
  });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'CodeLABS_Fall2026_Applicants.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
};
