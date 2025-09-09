import apiService from './apiService'

class UserService {
  // Get all users
  async getUsers(page = 1, limit = 10) {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString()
    })
    return await apiService.get(`/users?${queryParams}`)
  }

  // Get user by ID
  async getUser(userId) {
    return await apiService.get(`/users/${userId}`)
  }

  // Create new user
  async createUser(userData) {
    return await apiService.post('/users', userData)
  }

  // Update user
  async updateUser(userId, userData) {
    return await apiService.put(`/users/${userId}`, userData)
  }

  // Delete user
  async deleteUser(userId) {
    return await apiService.delete(`/users/${userId}`)
  }

  // Get user statistics overview
  async getUserStats() {
    return await apiService.get('/users/stats/overview')
  }
}

export default new UserService()
