// API service for making authenticated requests to the server

import config from "../utils/config";

class ApiService {
  // Get authentication headers
  getAuthHeaders() {
    console.log("🔧 getAuthHeaders() called");
    const token = localStorage.getItem("auth_token");
    const headers = {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
      console.log("Auth token found:", token.substring(0, 20) + "...");
    } else {
      console.log("No auth token found in localStorage");
    }

    console.log("🔧 getAuthHeaders() returning:", headers);
    console.log(
      "🔧 Ngrok header value:",
      headers["ngrok-skip-browser-warning"]
    );
    return headers;
  }

  // Make a GET request
  async get(endpoint) {
    try {
      const url = config.getApiUrl(endpoint);
      const headers = this.getAuthHeaders();

      console.log(`Making GET request to: ${url}`);
      console.log("Headers:", headers);
      console.log(
        "🔍 GET: Ngrok header check:",
        headers["ngrok-skip-browser-warning"]
      );

      const response = await fetch(url, {
        method: "GET",
        headers: headers,
      });

      console.log(`Response status: ${response.status}`);
      console.log(
        `Response headers:`,
        Object.fromEntries(response.headers.entries())
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error response body:", errorText);

        // Check if the response is HTML (error page)
        if (errorText.includes("<!DOCTYPE") || errorText.includes("<html")) {
          throw new Error(
            `Server returned HTML error page. Status: ${response.status}. Check if the server URL is correct and the API endpoint exists.`
          );
        }

        throw new Error(
          `HTTP error! status: ${response.status}, message: ${errorText}`
        );
      }

      // Check content type to ensure we're getting JSON
      const contentType = response.headers.get("content-type");
      if (contentType && !contentType.includes("application/json")) {
        const responseText = await response.text();
        console.error("Non-JSON response:", responseText);
        throw new Error(
          `Expected JSON response but got ${contentType}. Response: ${responseText.substring(
            0,
            200
          )}...`
        );
      }

      const data = await response.json();
      console.log("Response data:", data);
      return data;
    } catch (error) {
      console.error(`GET request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Make a POST request
  async post(endpoint, data) {
    console.log("🚀 POST: Starting POST request");
    console.log("🚀 POST: Input endpoint:", endpoint);
    console.log("🚀 POST: Input data:", data);

    try {
      // Call getApiUrl step by step for debugging
      console.log("🚀 POST: Getting API URL...");
      const url = config.getApiUrl(endpoint);
      console.log("🚀 POST: Got URL:", url);
      console.log("🚀 POST: URL type:", typeof url);
      console.log("🚀 POST: URL length:", url.length);

      const headers = this.getAuthHeaders();
      console.log("🚀 POST: Got headers:", headers);
      console.log(
        "🚀 POST: Ngrok header check:",
        headers["ngrok-skip-browser-warning"]
      );

      console.log(`🚀 Making POST request to: ${url}`);
      console.log("🚀 POST Headers:", headers);
      console.log("🚀 POST Data:", data);

      const fetchOptions = {
        method: "POST",
        headers: headers,
        body: JSON.stringify(data),
      };
      console.log("🚀 POST: Fetch options:", fetchOptions);

      console.log("🚀 POST: About to call fetch()...");
      const response = await fetch(url, fetchOptions);
      console.log("🚀 POST: Fetch completed");

      console.log(`🚀 POST Response status: ${response.status}`);
      console.log(`🚀 POST Response ok: ${response.ok}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("🚀 POST Error response body:", errorText);

        // Check if the response is HTML (error page)
        if (errorText.includes("<!DOCTYPE") || errorText.includes("<html")) {
          throw new Error(
            `Server returned HTML error page. Status: ${response.status}. Check if the server URL is correct and the API endpoint exists.`
          );
        }

        let errorData = {};
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          // Response is not JSON
        }

        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`
        );
      }

      const result = await response.json();
      console.log("🚀 POST Response data:", result);
      return result;
    } catch (error) {
      console.error(`🚀 POST request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Make a PUT request
  async put(endpoint, data) {
    try {
      const response = await fetch(config.getApiUrl(endpoint), {
        method: "PUT",
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`
        );
      }

      return await response.json();
    } catch (error) {
      console.error(`PUT request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Make a DELETE request
  async delete(endpoint) {
    try {
      const response = await fetch(config.getApiUrl(endpoint), {
        method: "DELETE",
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`DELETE request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Make a PATCH request
  async patch(endpoint, data) {
    try {
      const response = await fetch(config.getApiUrl(endpoint), {
        method: "PATCH",
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error(`PATCH ${endpoint} failed:`, {
          status: response.status,
          statusText: response.statusText,
          errorData: errorData,
        });
        throw new Error(
          errorData.message ||
            errorData.error ||
            `HTTP error! status: ${response.status}`
        );
      }

      return await response.json();
    } catch (error) {
      console.error(`PATCH request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Upload file
  async uploadFile(endpoint, file, onProgress) {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const xhr = new XMLHttpRequest();

      return new Promise((resolve, reject) => {
        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable && onProgress) {
            const progress = (event.loaded / event.total) * 100;
            onProgress(progress);
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response);
            } catch (error) {
              resolve(xhr.responseText);
            }
          } else {
            reject(new Error(`Upload failed with status: ${xhr.status}`));
          }
        });

        xhr.addEventListener("error", (err) => {
          reject(new Error("Upload failed"));
        });

        xhr.open("POST", config.getApiUrl(endpoint));

        const token = localStorage.getItem("auth_token");
        if (token) {
          xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        }
        xhr.setRequestHeader("ngrok-skip-browser-warning", "true");

        xhr.send(formData);
      });
    } catch (error) {
      console.error(`File upload failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Check if user is authenticated
  isAuthenticated() {
    return !!localStorage.getItem("auth_token");
  }

  // Get current token
  getToken() {
    return localStorage.getItem("auth_token");
  }

  // Clear authentication
  clearAuth() {
    localStorage.removeItem("auth_token");
  }
}

// Create singleton instance
const apiService = new ApiService();

export default apiService;
