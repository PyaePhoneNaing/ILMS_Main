// Logger utility for tracking user actions
class Logger {
  constructor() {
    this.logs = []
  }

  // Log an action with timestamp, user, tab, and details
  log(user, tab, action, details = {}) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      user: user,
      tab: tab,
      action: action,
      details: details
    }
    
    this.logs.push(logEntry)
    
    // Save to file via Electron API
    this.saveToFile(logEntry)
    
    console.log('User Action Logged:', logEntry)
  }

  // Save log entry to file
  async saveToFile(logEntry) {
    try {
      const logContent = this.formatLogEntry(logEntry)
      const fileName = `${logEntry.tab.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.log`
      
      // Try to use Electron API to write to logs folder
      if (window.electronAPI && window.electronAPI.appendToLogFile) {
        await window.electronAPI.appendToLogFile(`logs/${fileName}`, logContent)
      } else {
        // Fallback: store in localStorage for now
        const existingLogs = localStorage.getItem('app_logs') || '[]'
        const logs = JSON.parse(existingLogs)
        logs.push(logEntry)
        localStorage.setItem('app_logs', JSON.stringify(logs))
        console.log('Log saved to localStorage (Electron API not available):', logEntry)
      }
    } catch (error) {
      console.error('Error saving log:', error)
      // Fallback to localStorage
      try {
        const existingLogs = localStorage.getItem('app_logs') || '[]'
        const logs = JSON.parse(existingLogs)
        logs.push(logEntry)
        localStorage.setItem('app_logs', JSON.stringify(logs))
        console.log('Log saved to localStorage (fallback):', logEntry)
      } catch (fallbackError) {
        console.error('Failed to save log even to localStorage:', fallbackError)
      }
    }
  }

  // Format log entry for file storage
  formatLogEntry(logEntry) {
    return `[${logEntry.timestamp}] ${logEntry.user} - ${logEntry.tab} - ${logEntry.action} - ${JSON.stringify(logEntry.details)}\n`
  }

  // Get logs for a specific tab
  getLogsByTab(tab) {
    return this.logs.filter(log => log.tab === tab)
  }

  // Get logs for a specific user
  getLogsByUser(user) {
    return this.logs.filter(log => log.user === user)
  }

  // Get all logs
  getAllLogs() {
    return this.logs
  }

  // Clear logs (for memory management)
  clearLogs() {
    this.logs = []
  }
}

// Create singleton instance
const logger = new Logger()

export default logger
