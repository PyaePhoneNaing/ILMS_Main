import apiService from './apiService'

class LogService {
  // Get all logs
  async getLogs(page = 1, limit = 10) {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString()
    })
    return await apiService.get(`/logs?${queryParams}`)
  }

  // Get logs by user
  async getLogsByUser(userId, page = 1, limit = 10) {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString()
    })
    return await apiService.get(`/logs/user/${userId}?${queryParams}`)
  }

  // Get logs by category
  async getLogsByCategory(category, page = 1, limit = 10) {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString()
    })
    return await apiService.get(`/logs/category/${encodeURIComponent(category)}?${queryParams}`)
  }

  // Search logs
  async searchLogs(query, page = 1, limit = 10) {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString()
    })
    return await apiService.get(`/logs/search/${encodeURIComponent(query)}?${queryParams}`)
  }

  // Get logs statistics overview
  async getLogStats() {
    return await apiService.get('/logs/stats/overview')
  }

  // Get logs by date range
  async getLogsByDateRange(startDate, endDate, page = 1, limit = 10) {
    const queryParams = new URLSearchParams({
      startDate: startDate,
      endDate: endDate,
      page: page.toString(),
      limit: limit.toString()
    })
    return await apiService.get(`/logs/date-range?${queryParams}`)
  }

  // Export logs
  async exportLogs(format = 'json', filters = {}) {
    const queryParams = new URLSearchParams({
      format: format,
      ...filters
    })
    return await apiService.get(`/logs/export?${queryParams}`)
  }

  // Clean up old logs
  async cleanupLogs(daysToKeep = 30) {
    return await apiService.delete(`/logs/cleanup?daysToKeep=${daysToKeep}`)
  }
}

export default new LogService()
