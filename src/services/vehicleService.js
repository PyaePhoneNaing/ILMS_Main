import apiService from './apiService'

class VehicleService {
  // Get all vehicles
  async getVehicles(page = 1, limit = 10) {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString()
    })
    return await apiService.get(`/vehicles?${queryParams}`)
  }

  // Search vehicles
  async searchVehicles(query) {
    return await apiService.get(`/vehicles/search/${encodeURIComponent(query)}`)
  }

  // Get vehicle by registration number
  async getVehicleByRegistration(registrationNumber) {
    return await apiService.get(`/vehicles/registration/${encodeURIComponent(registrationNumber)}`)
  }

  // Get vehicle by ID
  async getVehicle(vehicleId) {
    return await apiService.get(`/vehicles/${vehicleId}`)
  }

  // Get vehicle statistics overview
  async getVehicleStats() {
    return await apiService.get('/vehicles/stats/overview')
  }
}

export default new VehicleService()
