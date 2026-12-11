const API_BASE = import.meta.env.VITE_API_URL || "";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `API request failed (${res.status})`);
  }
  return data;
}

export async function checkApiHealth() {
  try {
    return await request("/api/health");
  } catch {
    return null;
  }
}

export async function fetchProfile(address) {
  const data = await request(`/api/profile/${address}`);
  return data.profile;
}

export async function saveProfile(address, payload) {
  const data = await request(`/api/profile/${address}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return data.profile;
}

export async function fetchApplications() {
  const data = await request("/api/applications");
  return data.applications || [];
}

export async function submitApplication(payload) {
  const data = await request("/api/applications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.application;
}

export async function reviewApplication(id, payload) {
  const data = await request(`/api/applications/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data.application;
}

export async function fetchTokenMetadataMap() {
  const data = await request("/api/tokens");
  return data.tokens || {};
}

export async function saveTokenMetadata(address, payload) {
  const data = await request(`/api/tokens/${address}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return data.metadata;
}

export async function fetchOffChainActivity() {
  const data = await request("/api/activity");
  return data.activity || [];
}
