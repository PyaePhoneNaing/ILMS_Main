import apiService from "./apiService";

class LaneService {
  // Get all lanes with filtering and pagination
  async getLanes(filters = {}, page = 1, limit = 10) {
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...filters,
      });
      return await apiService.get(`/lanes?${queryParams}`);
    } catch (error) {
      // If authentication fails, return empty array instead of throwing
      if (
        error.message.includes("401") ||
        error.message.includes("Access denied")
      ) {
        console.log(
          "Authentication required for lanes endpoint. Returning empty array."
        );
        return [];
      }
      throw error;
    }
  }

  // Get specific lane details
  async getLane(id) {
    return await apiService.get(`/lanes/${id}`);
  }

  // Create new lane
  async createLane(laneData) {
    console.log("🏁 LaneService.createLane() called with data:", laneData);
    console.log("🏁 About to call apiService.post with endpoint: /lanes");
    const result = await apiService.post("/lanes", laneData);
    console.log("🏁 LaneService.createLane() result:", result);
    return result;
  }

  // Update lane
  async updateLane(id, laneData) {
    return await apiService.put(`/lanes/${id}`, laneData);
  }

  // Delete lane
  async deleteLane(id) {
    return await apiService.delete(`/lanes/${id}`);
  }

  // Get vehicles available for assignment to a lane
  async getAvailableVehicles(laneId) {
    return await apiService.get(`/lanes/${laneId}/available-vehicles`);
  }

  // Assign vehicle to lane
  async assignVehicle(laneId, vehicleData) {
    return await apiService.post(
      `/lanes/${laneId}/assign-vehicle`,
      vehicleData
    );
  }

  // Remove vehicle from lane
  async removeVehicle(laneId, vehicleId) {
    return await apiService.delete(
      `/lanes/${laneId}/assign-vehicle/${vehicleId}`
    );
  }

  // Update vehicle status in lane
  async updateVehicleStatus(laneId, vehicleId, status) {
    return await apiService.patch(
      `/lanes/${laneId}/vehicle-status/${vehicleId}`,
      { status }
    );
  }

  // Control lane operation (start/stop/pause)
  async controlLaneOperation(laneId, operation) {
    // Use the lane update endpoint instead of separate operation endpoint
    // This matches the format used in lane creation/update
    const laneData = {
      operation: {
        status: operation === "start" ? "Running" : "Stopped",
      },
    };
    return await apiService.put(`/lanes/${laneId}`, laneData);
  }

  // Get lane statistics
  async getLaneStats(laneId) {
    return await apiService.get(`/lanes/${laneId}/stats`);
  }

  // Get all lanes overview statistics
  async getLanesOverview() {
    return await apiService.get("/lanes/stats/overview");
  }

  // Auto-assign vehicle to best available lane based on inspection type and 3/2/2 rule
  async autoAssignVehicle(vehicleData) {
    return await apiService.post("/lanes/auto-assign", vehicleData);
  }

  // Get lanes filtered by inspection type and availability
  async getAvailableLanesByType(inspectionType) {
    return await apiService.get(`/lanes/available/${inspectionType}`);
  }
}

export default new LaneService();
