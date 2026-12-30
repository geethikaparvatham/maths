const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(
  /\/+$/,
  ""
);

/**
 * Perform a JSON request against the FastAPI backend.
 * Throws a structured Error carrying optional `.hint`, `.position`, and `.status`.
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  let response;
  try {
    response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    const networkErr = new Error(
      "Unable to reach the FastAPI backend. Make sure uvicorn is running on port 8000."
    );
    networkErr.status = 0;
    throw networkErr;
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let hint = "";
    let position = null;

    try {
      const body = await response.json();
      const detail = body?.detail;
      if (typeof detail === "string") {
        message = detail;
      } else if (detail && typeof detail === "object" && !Array.isArray(detail)) {
        message = detail.message || message;
        hint = detail.hint || "";
        position = typeof detail.position === "number" ? detail.position : null;
      } else if (Array.isArray(detail) && detail.length > 0) {
        message = detail[0]?.msg || message;
      }
    } catch {
      if (response.status >= 500) {
        message =
          "Backend API is unreachable or returned a server error. Confirm FastAPI is running on port 8000.";
      }
    }

    const apiErr = new Error(message);
    apiErr.hint = hint;
    apiErr.position = position;
    apiErr.status = response.status;
    throw apiErr;
  }

  return response.json();
}

export function getBackendHealth(signal) {
  return request("/health", { signal });
}

export function analyzeEquation(equation, signal) {
  return request("/equations/analyze", {
    method: "POST",
    body: JSON.stringify({ equation }),
    signal,
  });
}

export function solveEquation(equation, method = "auto", signal) {
  return request("/equations/solve", {
    method: "POST",
    body: JSON.stringify({ equation, method }),
    signal,
  });
}

export function verifyEquation(equation, roots = null, signal) {
  const payload = roots ? { equation, roots } : { equation };
  return request("/equations/verify", {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

export function fetchGraphData(equation, options = {}, signal) {
  const payload = {
    equation,
    num_points: options.numPoints ?? 400,
  };
  if (typeof options.xMin === "number" && typeof options.xMax === "number") {
    payload.x_min = options.xMin;
    payload.x_max = options.xMax;
  }
  return request("/equations/graph", {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

export function fetchGraphAnalysis(equation, signal) {
  return request("/equations/graph-analysis", {
    method: "POST",
    body: JSON.stringify({ equation }),
    signal,
  });
}

export { API_BASE_URL };
