import React, { useState, useEffect } from 'react'
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Chip,
  Button,
  Card,
  CardContent,
  CardHeader
} from '@mui/material'
import {
  History as HistoryIcon,
  FilterList as FilterIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon
} from '@mui/icons-material'

function LogViewer() {
  const [logs, setLogs] = useState([])
  const [filteredLogs, setFilteredLogs] = useState([])
  const [selectedTab, setSelectedTab] = useState('all')
  const [loading, setLoading] = useState(false)

  const tabs = [
    { value: 'all', label: 'All Tabs' },
    { value: 'Vehicle Registration', label: 'Vehicle Registration' },
    { value: 'Lane Management', label: 'Lane Management' },
    { value: 'CRC Validation', label: 'CRC Validation' },
    { value: 'Report Generation', label: 'Report Generation' }
  ]

  useEffect(() => {
    loadLogs()
  }, [])

  useEffect(() => {
    filterLogs()
  }, [logs, selectedTab])

  const loadLogs = async () => {
    setLoading(true)
    try {
      const allLogs = []
      
      // First try to load from localStorage (fallback)
      try {
        const localStorageLogs = localStorage.getItem('app_logs')
        if (localStorageLogs) {
          const parsedLogs = JSON.parse(localStorageLogs)
          allLogs.push(...parsedLogs)
          console.log('Loaded logs from localStorage:', parsedLogs.length)
        }
      } catch (localStorageError) {
        console.error('Error loading from localStorage:', localStorageError)
      }
      
      // Try to read log files for each tab (if Electron API is available)
      if (window.electronAPI && window.electronAPI.readFile) {
        for (const tab of tabs.slice(1)) { // Skip 'all'
          try {
            const logFileName = `${tab.value.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.log`
            const result = await window.electronAPI.readFile(`logs/${logFileName}`)
            if (result.success) {
              const lines = result.content.split('\n').filter(line => line.trim())
              lines.forEach(line => {
                try {
                  // Parse log line format: [timestamp] user - tab - action - details
                  const match = line.match(/\[(.*?)\] (.*?) - (.*?) - (.*?) - (.*)/)
                  if (match) {
                    allLogs.push({
                      timestamp: match[1],
                      user: match[2],
                      tab: match[3],
                      action: match[4],
                      details: JSON.parse(match[5] || '{}')
                    })
                  }
                } catch (parseError) {
                  console.error('Error parsing log line:', line, parseError)
                }
              })
            }
          } catch (error) {
            console.log(`No log file found for ${tab.value}`)
          }
        }
      }
      
      // Sort by timestamp (newest first)
      allLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      setLogs(allLogs)
    } catch (error) {
      console.error('Error loading logs:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterLogs = () => {
    if (selectedTab === 'all') {
      setFilteredLogs(logs)
    } else {
      setFilteredLogs(logs.filter(log => log.tab === selectedTab))
    }
  }

  const getActionColor = (action) => {
    if (action.includes('SUCCESS') || action.includes('REGISTER') || action.includes('UPDATE')) {
      return 'success'
    } else if (action.includes('ERROR') || action.includes('DELETE')) {
      return 'error'
    } else if (action.includes('WARNING')) {
      return 'warning'
    } else {
      return 'default'
    }
  }

  const formatTimestamp = (timestamp) => {
    try {
      return new Date(timestamp).toLocaleString()
    } catch (error) {
      return timestamp
    }
  }

  const formatDetails = (details) => {
    if (typeof details === 'object' && details !== null) {
      return Object.entries(details)
        .map(([key, value]) => `${key}: ${value}`)
        .join(', ')
    }
    return details
  }

  return (
    <Container maxWidth="xl" sx={{ py: 2 }}>
      <Typography variant="h4" component="h1" gutterBottom align="center">
        User Action Logs
      </Typography>
      
      <Grid container spacing={3}>
        {/* Filters */}
        <Grid item xs={12}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <HistoryIcon color="primary" />
              <Typography variant="h6">
                Activity Logs
              </Typography>
            </Box>
            
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6} md={4}>
                <FormControl fullWidth>
                  <InputLabel>Filter by Tab</InputLabel>
                  <Select
                    value={selectedTab}
                    label="Filter by Tab"
                    onChange={(e) => setSelectedTab(e.target.value)}
                    startAdornment={<FilterIcon />}
                  >
                    {tabs.map((tab) => (
                      <MenuItem key={tab.value} value={tab.value}>
                        {tab.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} sm={6} md={4}>
                <Button
                  variant="outlined"
                  startIcon={<RefreshIcon />}
                  onClick={loadLogs}
                  disabled={loading}
                  fullWidth
                >
                  {loading ? 'Loading...' : 'Refresh Logs'}
                </Button>
              </Grid>
              
              <Grid item xs={12} sm={6} md={4}>
                <Typography variant="body2" color="text.secondary">
                  Total Logs: {filteredLogs.length}
                </Typography>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Logs Display */}
        <Grid item xs={12}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Recent Activity
            </Typography>
            
            {filteredLogs.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body1" color="text.secondary">
                  {loading ? 'Loading logs...' : 'No logs found for the selected filter.'}
                </Typography>
              </Box>
            ) : (
              <List>
                {filteredLogs.map((log, index) => (
                  <React.Fragment key={index}>
                    <ListItem>
                      <ListItemIcon>
                        <Chip 
                          label={log.action} 
                          color={getActionColor(log.action)}
                          size="small"
                        />
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body1" fontWeight="medium">
                              {log.user}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              on {log.tab}
                            </Typography>
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2" color="text.secondary">
                              {formatTimestamp(log.timestamp)}
                            </Typography>
                            {log.details && Object.keys(log.details).length > 0 && (
                              <Typography variant="body2" sx={{ mt: 1 }}>
                                {formatDetails(log.details)}
                              </Typography>
                            )}
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < filteredLogs.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Container>
  )
}

export default LogViewer
