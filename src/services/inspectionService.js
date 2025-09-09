import apiService from './apiService'
import config from '../utils/config'

class InspectionService {
  // Get all inspections
  async getAllInspections(params = {}) {
    const queryParams = new URLSearchParams(params).toString()
    return await apiService.get(`/inspections${queryParams ? `?${queryParams}` : ''}`)
  }

  // Get specific inspection
  async getInspection(inspectionId) {
    return await apiService.get(`/inspections/${inspectionId}`)
  }

  // Create new inspection
  async createInspection(inspectionData) {
    return await apiService.post('/inspections', inspectionData)
  }

  // Create repeat inspection
  async createRepeatInspection(originalInspectionId, repeatData) {
    return await apiService.post(`/inspections/repeat/${originalInspectionId}`, repeatData)
  }

  // Update inspection
  async updateInspection(inspectionId, inspectionData) {
    return await apiService.put(`/inspections/${inspectionId}`, inspectionData)
  }

  // Start inspection
  async startInspection(inspectionId) {
    return await apiService.patch(`/inspections/${inspectionId}/start`)
  }

  // Complete inspection
  async completeInspection(inspectionId) {
    return await apiService.patch(`/inspections/${inspectionId}/complete`)
  }

  // Fail inspection
  async failInspection(inspectionId) {
    return await apiService.patch(`/inspections/${inspectionId}/fail`)
  }

  // Get inspection types for vehicle type
  async getInspectionTypes(vehicleType) {
    return await apiService.get(`/inspections/types/${vehicleType}`)
  }

  // Get inspections for specific vehicle
  async getInspectionsByVehicle(vehicleId) {
    return await apiService.get(`/inspections/vehicle/${vehicleId}`)
  }

  // Get inspections for specific lane
  async getInspectionsByLane(laneId) {
    return await apiService.get(`/inspections/lane/${laneId}`)
  }

  // Get inspection statistics
  async getInspectionStats() {
    return await apiService.get('/inspections/stats/overview')
  }

  // Delete inspection
  async deleteInspection(inspectionId) {
    return await apiService.delete(`/inspections/${inspectionId}`)
  }

  // Get only repeated inspections
  async getRepeatedInspections() {
    return await apiService.get('/inspections?isRepeated=true')
  }

  // Get failed inspections (for repeat)
  async getFailedInspections() {
    return await apiService.get('/inspections?status=Failed')
  }
}

export default new InspectionService()
