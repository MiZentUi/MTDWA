const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'realty_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function request(path, options = {}) {
  const { method = 'GET', body, token, headers = {}, raw = false } = options;
  const authToken = token !== undefined ? token : getToken();
  const isFormData = body instanceof FormData;
  const requestHeaders = { ...headers };
  if (!isFormData && body !== undefined) requestHeaders['Content-Type'] = 'application/json';
  if (authToken) requestHeaders.Authorization = `Bearer ${authToken}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: requestHeaders,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (_error) {
    throw new Error('Сервер недоступен. Проверьте подключение.');
  }

  if (raw) {
    if (!response.ok) throw new Error('Не удалось скачать файл');
    return response.blob();
  }

  const text = await response.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch (_error) {
    payload = { message: text };
  }

  if (!response.ok) {
    const error = new Error(payload?.message || `Ошибка запроса (${response.status})`);
    error.status = response.status;
    error.fields = payload?.fields || null;
    throw error;
  }
  return payload;
}

export function uploadDocument(dealId, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/deals/${dealId}/documents`);
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      let payload = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch (_error) {
        payload = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload);
      } else {
        reject(new Error(payload?.message || `Ошибка загрузки (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Сетевая ошибка при загрузке файла'));
    xhr.send(formData);
  });
}

export async function downloadDocument(id, fileName = 'document') {
  const blob = await request(`/documents/${id}/download`, { raw: true });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export { API_BASE };
