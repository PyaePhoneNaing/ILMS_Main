import config from "../utils/config";

class RegistrationService {
  constructor() {
    this.baseUrl = "https://532a0ecb4367.ngrok-free.app/api/registrations";
  }

  async getAllRegistrations() {
    try {
      console.log("🔄 Fetching all registrations from:", this.baseUrl);

      const response = await fetch(this.baseUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          // Add auth token if available
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
      });

      console.log("📡 Registrations API Response Status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          "❌ Registrations API Error:",
          response.status,
          errorText
        );
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Registrations API Response Data:", data);

      // Handle different response formats
      if (data.registrations && Array.isArray(data.registrations)) {
        return { success: true, data: data.registrations };
      } else if (Array.isArray(data)) {
        return { success: true, data: data };
      } else if (data.data && Array.isArray(data.data)) {
        return { success: true, data: data.data };
      } else {
        console.warn("⚠️ Unexpected registrations response format:", data);
        return { success: true, data: [] };
      }
    } catch (error) {
      console.error("💥 Error fetching registrations:", error);
      throw error;
    }
  }

  async getRegistrationById(id) {
    try {
      console.log(
        `🔄 Fetching registration ${id} from:`,
        `${this.baseUrl}/${id}`
      );

      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return { success: true, data: data };
    } catch (error) {
      console.error(`💥 Error fetching registration ${id}:`, error);
      throw error;
    }
  }

  async createRegistration(registrationData) {
    try {
      console.log("🔄 Creating registration:", registrationData);

      const response = await fetch(this.baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
        body: JSON.stringify(registrationData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Registration created:", data);
      return { success: true, data: data };
    } catch (error) {
      console.error("💥 Error creating registration:", error);
      throw error;
    }
  }

  async updateRegistration(id, registrationData) {
    try {
      console.log(`🔄 Updating registration ${id}:`, registrationData);

      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
        body: JSON.stringify(registrationData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Registration updated:", data);
      return { success: true, data: data };
    } catch (error) {
      console.error(`💥 Error updating registration ${id}:`, error);
      throw error;
    }
  }

  async deleteRegistration(id) {
    try {
      console.log(`🔄 Deleting registration ${id}`);

      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Registration deleted:", data);
      return { success: true, data: data };
    } catch (error) {
      console.error(`💥 Error deleting registration ${id}:`, error);
      throw error;
    }
  }

  // Helper method to assign registration to lane
  async assignRegistrationToLane(registrationId, laneId) {
    try {
      console.log(
        `🔄 Assigning registration ${registrationId} to lane ${laneId}`
      );

      // First, get the registration details
      const registrationResponse = await this.getRegistrationById(
        registrationId
      );
      if (!registrationResponse.success) {
        throw new Error("Failed to get registration details");
      }

      const registration = registrationResponse.data;

      // Update registration status
      const updateData = {
        status: "assigned",
        assignedLane: laneId,
        assignedTime: new Date().toISOString(),
      };

      const result = await this.updateRegistration(registrationId, updateData);

      // Also need to update the lane with the vehicle assignment
      // This will be handled by the LaneAssignment component using laneApiService

      return result;
    } catch (error) {
      console.error(`💥 Error assigning registration to lane:`, error);
      throw error;
    }
  }
}

const registrationService = new RegistrationService();
export default registrationService;
