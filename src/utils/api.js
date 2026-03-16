const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
export async function apiFetch(endpoint, options) {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "69420", // Bypass ngrok warning page
            ...options?.headers,
        },
    });
    const resData = await response.json();
    if (!response.ok || !resData.success) {
        throw new Error(resData.error || "Something went wrong");
    }
    return resData.data;
}
export const api = {
    get: (endpoint) => apiFetch(endpoint, { method: "GET" }),
    post: (endpoint, body) => apiFetch(endpoint, { method: "POST", body: JSON.stringify(body) }),
    put: (endpoint, body) => apiFetch(endpoint, { method: "PUT", body: JSON.stringify(body) }),
    patch: (endpoint, body) => apiFetch(endpoint, { method: "PATCH", body: JSON.stringify(body) }),
    delete: (endpoint) => apiFetch(endpoint, { method: "DELETE" }),
};
