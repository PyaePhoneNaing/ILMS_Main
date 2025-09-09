// Authentication service for API communication

import config from "../utils/config";
import logger from "../utils/logger";

class AuthService {
  // Login with server API - try multiple endpoints
  async loginWithServer(username, password) {
    const loginEndpoints = [
      config.getLoginUrl(), // /api/auth/login
      config.getLoginUrlAlt(), // /auth/login
      config.getLoginUrlDirect(), // /login
    ];

    for (const endpoint of loginEndpoints) {
      try {
        console.log("Attempting server login to:", endpoint);

        const controller = new AbortController();
        const timeoutId = setTimeout(
          () => controller.abort(),
          config.getApiTimeout()
        );

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify({
            username,
            password,
          }),
          signal: controller.signal,
          mode: "cors",
          credentials: "omit",
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.message || `HTTP error! status: ${response.status}`
          );
        }

        const data = await response.json();

        // Extract server URL from the successful login URL and update config
        try {
          const url = new URL(endpoint);
          const hostname = url.hostname;

          console.log("🔍 Processing login endpoint:", endpoint);
          console.log("🔍 Hostname:", hostname);
          console.log("🔍 Protocol:", url.protocol);
          console.log("🔍 Original port:", url.port || "none");

          // Only process if it's not localhost
          if (
            hostname &&
            hostname !== "localhost" &&
            hostname !== "127.0.0.1"
          ) {
            let newServerUrl;

            // Check if it's an IP address (contains only numbers and dots)
            const isIPAddress = /^\d+\.\d+\.\d+\.\d+$/.test(hostname);
            console.log("🔍 Is IP address:", isIPAddress);

            if (isIPAddress) {
              // For IP addresses, use HTTP and always include the port (default to 3000 if not specified)
              newServerUrl = `http://${hostname}:${url.port || "3000"}`;
              console.log(
                "✅ IP address detected - using HTTP with port:",
                newServerUrl
              );
            } else {
              // For domain names (like ngrok), use HTTPS and preserve the original structure
              // This means using HTTPS for security and keeping the original hostname and port (if any)
              newServerUrl = `https://${hostname}${
                url.port ? `:${url.port}` : ""
              }`;
              console.log(
                "✅ Domain name detected - using HTTPS:",
                newServerUrl
              );
            }

            // Only update if the URL is different from current config
            const currentUrl = config.getServerUrl();
            console.log("🔍 Current config URL:", currentUrl);

            if (newServerUrl !== currentUrl) {
              config.updateServerUrl(newServerUrl);
              console.log(
                "🔄 Updated server configuration from:",
                currentUrl,
                "to:",
                newServerUrl
              );
            } else {
              console.log("ℹ️ Server URL unchanged:", newServerUrl);
            }
          } else {
            console.log("ℹ️ Localhost detected - no processing needed");
          }
        } catch (error) {
          console.error("❌ Failed to update server configuration:", error);
        }

        // Log successful server login
        logger.log(username, "Authentication", "SERVER_LOGIN_SUCCESS", {
          username,
          serverUrl: config.getServerUrl(),
          responseStatus: response.status,
        });

        return {
          success: true,
          user: data.user || {
            username: data.username || username,
            role: data.role || "Normal User",
            email: data.email,
            firstName: data.firstName,
            lastName: data.lastName,
            fullName:
              data.fullName ||
              `${data.firstName || ""} ${data.lastName || ""}`.trim(),
          },
          token: data.token,
        };
      } catch (error) {
        console.error(`Server login failed for ${endpoint}:`, error);
        // Continue to next endpoint if this one fails
        continue;
      }
    }

    // If all endpoints failed, log and return error
    console.error("All login endpoints failed");
    logger.log(username, "Authentication", "SERVER_LOGIN_FAILED", {
      username,
      serverUrl: config.getServerUrl(),
      error: "All login endpoints failed",
    });

    return {
      success: false,
      error: "Failed to connect to server - all endpoints failed",
    };
  }

  // Fallback to local authentication (only for development/testing)
  async loginWithLocal(username, password) {
    try {
      // Only allow local authentication in development mode
      if (process.env.NODE_ENV === "production") {
        return {
          success: false,
          error: "Local authentication disabled in production",
        };
      }

      // Get users from localStorage or use minimal fallback
      const savedUsers = localStorage.getItem("app_users");
      let validCredentials = [];

      if (savedUsers) {
        validCredentials = JSON.parse(savedUsers);
      } else {
        // Minimal fallback for development only
        validCredentials = [
          {
            username: "admin",
            password: "admin123",
            role: "Admin",
            email: "admin@system.com",
            firstName: "System",
            lastName: "Administrator",
          },
        ];
        localStorage.setItem("app_users", JSON.stringify(validCredentials));
      }

      const credential = validCredentials.find(
        (cred) => cred.username === username && cred.password === password
      );

      if (credential) {
        // Log successful local login
        logger.log(username, "Authentication", "LOCAL_LOGIN_SUCCESS", {
          username,
          role: credential.role,
        });

        return {
          success: true,
          user: {
            username: credential.username,
            role: credential.role,
            email: credential.email,
            firstName: credential.firstName,
            lastName: credential.lastName,
            fullName: `${credential.firstName} ${credential.lastName}`,
          },
        };
      } else {
        // Log failed local login
        logger.log(username, "Authentication", "LOCAL_LOGIN_FAILED", {
          username,
          error: "Invalid credentials",
        });

        return {
          success: false,
          error: "Invalid username or password",
        };
      }
    } catch (error) {
      console.error("Local login error:", error);

      logger.log(username, "Authentication", "LOCAL_LOGIN_ERROR", {
        username,
        error: error.message,
      });

      return {
        success: false,
        error: "Authentication error occurred",
      };
    }
  }

  // Combined login method that tries server first, then falls back to local
  async login(username, password) {
    // First try server authentication
    const serverResult = await this.loginWithServer(username, password);

    if (serverResult.success) {
      return serverResult;
    }

    // If server fails, try local authentication
    console.log("Server authentication failed, trying local authentication...");
    const localResult = await this.loginWithLocal(username, password);

    if (localResult.success) {
      // Log that we're using local fallback
      logger.log(username, "Authentication", "USING_LOCAL_FALLBACK", {
        username,
        serverError: serverResult.error,
      });
    }

    return localResult;
  }

  // Test server connectivity
  async testServerConnection() {
    return await config.testConnection();
  }

  // Get current server URL
  getServerUrl() {
    return config.getServerUrl();
  }
}

// Create singleton instance
const authService = new AuthService();

export default authService;
