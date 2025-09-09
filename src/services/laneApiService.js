import config from "../utils/config";

class LaneApiService {
  constructor() {
    this.baseUrl = "https://532a0ecb4367.ngrok-free.app/api/lanes";
  }

  async getAllLanes() {
    try {
      console.log("🔄 Fetching all lanes from:", this.baseUrl);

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

      console.log("📡 Lanes API Response Status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Lanes API Error:", response.status, errorText);
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Lanes API Response Data:", data);

      // Handle different response formats
      if (data.lanes && Array.isArray(data.lanes)) {
        return { success: true, data: data.lanes };
      } else if (Array.isArray(data)) {
        return { success: true, data: data };
      } else if (data.data && Array.isArray(data.data)) {
        return { success: true, data: data.data };
      } else {
        console.warn("⚠️ Unexpected lanes response format:", data);
        return { success: true, data: [] };
      }
    } catch (error) {
      console.error("💥 Error fetching lanes:", error);
      throw error;
    }
  }

  async getLaneById(id) {
    try {
      console.log(`🔄 Fetching lane ${id} from:`, `${this.baseUrl}/${id}`);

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
      console.error(`💥 Error fetching lane ${id}:`, error);
      throw error;
    }
  }

  async createLane(laneData) {
    try {
      console.log("🔄 Creating lane:", laneData);

      const response = await fetch(this.baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
        body: JSON.stringify(laneData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Lane created:", data);
      return { success: true, data: data };
    } catch (error) {
      console.error("💥 Error creating lane:", error);
      throw error;
    }
  }

  async updateLane(id, laneData) {
    try {
      console.log(`🔄 Updating lane ${id}:`, laneData);

      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
        body: JSON.stringify(laneData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Lane updated:", data);
      return { success: true, data: data };
    } catch (error) {
      console.error(`💥 Error updating lane ${id}:`, error);
      throw error;
    }
  }

  async deleteLane(id) {
    try {
      console.log(`🔄 Deleting lane ${id}`);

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
      console.log("✅ Lane deleted:", data);
      return { success: true, data: data };
    } catch (error) {
      console.error(`💥 Error deleting lane ${id}:`, error);
      throw error;
    }
  }

  // Helper method to assign vehicle to lane
  async assignVehicleToLane(laneId, vehicleData) {
    try {
      console.log(`🔄 Assigning vehicle to lane ${laneId}:`, vehicleData);

      // Get current lane data
      const laneResponse = await this.getLaneById(laneId);
      if (!laneResponse.success) {
        throw new Error("Failed to get lane data");
      }

      const lane = laneResponse.data;
      const updatedAssignedVehicles = [
        ...(lane.assignedVehicles || []),
        vehicleData,
      ];

      // Update lane with new vehicle
      const updateData = {
        ...lane,
        assignedVehicles: updatedAssignedVehicles,
        currentQueue: {
          vehicles: updatedAssignedVehicles,
          totalVehicles: updatedAssignedVehicles.length,
        },
      };

      return await this.updateLane(laneId, updateData);
    } catch (error) {
      console.error(`💥 Error assigning vehicle to lane:`, error);
      throw error;
    }
  }

  // Helper method to remove vehicle from lane
  async removeVehicleFromLane(laneId, vehicleId) {
    try {
      console.log(`🔄 Removing vehicle ${vehicleId} from lane ${laneId}`);

      // Get current lane data
      const laneResponse = await this.getLaneById(laneId);
      if (!laneResponse.success) {
        throw new Error("Failed to get lane data");
      }

      const lane = laneResponse.data;
      const updatedAssignedVehicles = (lane.assignedVehicles || []).filter(
        (vehicle) => (vehicle.id || vehicle._id) !== vehicleId
      );

      // Update lane without the vehicle
      const updateData = {
        ...lane,
        assignedVehicles: updatedAssignedVehicles,
        currentQueue: {
          vehicles: updatedAssignedVehicles,
          totalVehicles: updatedAssignedVehicles.length,
        },
      };

      return await this.updateLane(laneId, updateData);
    } catch (error) {
      console.error(`💥 Error removing vehicle from lane:`, error);
      throw error;
    }
  }
}

const laneApiService = new LaneApiService();
export default laneApiService;
