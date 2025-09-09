// Configuration utility for server settings and API endpoints

class Config {
  constructor() {
    this.defaultServerUrl = "http://localhost:3000";
    this.loadConfig();
  }

  // Load configuration from localStorage
  loadConfig() {
    console.log("🔧 Config.loadConfig() starting...");
    const savedConfig = localStorage.getItem("app_server_config");
    console.log("🔧 Saved config from localStorage:", savedConfig);

    if (savedConfig) {
      const config = JSON.parse(savedConfig);
      console.log("🔧 Parsed config:", config);
      this.serverUrl = config.serverUrl || this.defaultServerUrl;
      this.apiTimeout = config.apiTimeout || 10000;
    } else {
      console.log("🔧 No saved config found, using defaults");
      this.serverUrl = this.defaultServerUrl;
      this.apiTimeout = 10000;
      this.saveConfig();
    }

    console.log("🔧 Final config - serverUrl:", this.serverUrl);
    console.log("🔧 Final config - apiTimeout:", this.apiTimeout);
  }

  // Save configuration to localStorage
  saveConfig() {
    const config = {
      serverUrl: this.serverUrl,
      apiTimeout: this.apiTimeout,
    };
    localStorage.setItem("app_server_config", JSON.stringify(config));
  }

  // Update server URL
  updateServerUrl(newUrl) {
    // Ensure URL has protocol
    if (!newUrl.startsWith("http://") && !newUrl.startsWith("https://")) {
      newUrl = "http://" + newUrl;
    }

    // Remove trailing slash
    this.serverUrl = newUrl.replace(/\/$/, "");

    // Log the update for debugging
    console.log("🔧 Config: Updated server URL to:", this.serverUrl);

    this.saveConfig();
  }

  // Validate server URL format
  validateServerUrl(url) {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;

      // Check if it's an IP address
      const isIPAddress = /^\d+\.\d+\.\d+\.\d+$/.test(hostname);

      if (isIPAddress) {
        // For IP addresses, HTTP is recommended
        if (urlObj.protocol === "https:") {
          console.warn(
            "⚠️ Warning: Using HTTPS with IP address. HTTP is recommended for local IPs."
          );
        }
      } else {
        // For domain names, HTTPS is recommended
        if (urlObj.protocol === "http:") {
          console.warn(
            "⚠️ Warning: Using HTTP with domain name. HTTPS is recommended for security."
          );
        }
      }

      return true;
    } catch (error) {
      console.error("❌ Invalid URL format:", error.message);
      return false;
    }
  }

  // Get API endpoint URL
  getApiUrl(endpoint) {
    const url = `${this.serverUrl}/api${endpoint}`;
    console.log("🔧 Config.getApiUrl() - Input endpoint:", endpoint);
    console.log("🔧 Config.getApiUrl() - Server URL:", this.serverUrl);
    console.log("🔧 Config.getApiUrl() - Final URL:", url);
    return url;
  }

  // Get login API URL - try different possible endpoints
  getLoginUrl() {
    // Try the standard API path first
    return this.getApiUrl("/auth/login");
  }

  // Get alternative login URL (without /api prefix)
  getLoginUrlAlt() {
    return `${this.serverUrl}/auth/login`;
  }

  // Get alternative login URL (direct path)
  getLoginUrlDirect() {
    return `${this.serverUrl}/login`;
  }

  // Get current server URL
  getServerUrl() {
    return this.serverUrl;
  }

  // Get API timeout
  getApiTimeout() {
    return this.apiTimeout;
  }

  // Clear stored configuration (useful for debugging)
  clearConfig() {
    localStorage.removeItem("app_server_config");
    this.serverUrl = this.defaultServerUrl;
    this.apiTimeout = 10000;
    console.log("Configuration cleared, reset to defaults");
  }

  // Test server connectivity with better error handling for Electron
  async testConnection() {
    try {
      console.log("Testing connection to:", `${this.serverUrl}/api/health`);

      // Create AbortController for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.apiTimeout);

      const response = await fetch(`${this.serverUrl}/api/health`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        signal: controller.signal,
        mode: "cors", // Explicitly set CORS mode
        credentials: "omit", // Don't send cookies for health check
      });

      clearTimeout(timeoutId);
      console.log("Server response status:", response.status);
      return response.ok;
    } catch (error) {
      console.error("Server connection test failed:", error);
      if (error.name === "AbortError") {
        console.error("Request timed out after", this.apiTimeout, "ms");
      } else if (
        error.name === "TypeError" &&
        error.message.includes("fetch")
      ) {
        console.error("Network error - possible CORS or connectivity issue");
      }
      return false;
    }
  }

  // Test basic connectivity (without API endpoint)
  async testBasicConnectivity() {
    try {
      console.log("Testing basic connectivity to:", this.serverUrl);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(this.serverUrl, {
        method: "GET",
        headers: {
          "ngrok-skip-browser-warning": "true",
        },
        signal: controller.signal,
        mode: "cors",
        credentials: "omit",
      });

      clearTimeout(timeoutId);
      console.log("Basic connectivity response status:", response.status);
      return true;
    } catch (error) {
      console.error("Basic connectivity test failed:", error);
      return false;
    }
  }
}

// Create singleton instance
const config = new Config();

export default config;
