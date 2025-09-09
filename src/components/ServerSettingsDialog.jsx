import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  Alert,
  CircularProgress,
  IconButton,
  Tooltip
} from '@mui/material'
import {
  Settings as SettingsIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material'
import config from '../utils/config'

function ServerSettingsDialog({ open, onClose, onSave }) {
  const [serverUrl, setServerUrl] = useState('')
  const [isTesting, setIsTesting] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState(null) // 'success', 'error', null
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setServerUrl(config.getServerUrl())
      setConnectionStatus(null)
      setError('')
    }
  }, [open])

  const handleTestConnection = async () => {
    if (!serverUrl.trim()) {
      setError('Please enter a server URL')
      return
    }

    setIsTesting(true)
    setConnectionStatus(null)
    setError('')

    try {
      console.log('Testing connection to server URL:', serverUrl)
      
      // Validate URL format first
      if (!config.validateServerUrl(serverUrl)) {
        setConnectionStatus('error')
        setError('Invalid URL format. Please check your server URL.')
        return
      }
      
      // Temporarily update config for testing
      const originalUrl = config.getServerUrl()
      config.updateServerUrl(serverUrl)
      
      // Test both HTTP and HTTPS if available
      let isConnected = false
      let testError = ''
      
      try {
        // First test basic connectivity
        const basicConnectivity = await config.testBasicConnectivity()
        if (!basicConnectivity) {
          testError = 'Cannot reach server. Check if server is running and URL is correct.'
        } else {
          // Then test API endpoint
          isConnected = await config.testConnection()
          if (!isConnected) {
            testError = 'Server is reachable but health endpoint is not responding. Check if server has the /health endpoint.'
          }
        }
      } catch (err) {
        testError = `Connection test failed: ${err.message}`
      }
      
      if (isConnected) {
        setConnectionStatus('success')
        console.log('✅ Server connection successful!')
      } else {
        setConnectionStatus('error')
        setError(testError)
        console.log('❌ Server connection failed:', testError)
        // Restore original URL if test failed
        config.updateServerUrl(originalUrl)
      }
    } catch (err) {
      setConnectionStatus('error')
      setError(`Connection test failed: ${err.message}`)
      console.error('❌ Connection test error:', err)
    } finally {
      setIsTesting(false)
    }
  }

  const handleSave = () => {
    if (!serverUrl.trim()) {
      setError('Please enter a server URL')
      return
    }

    // Validate the URL format
    if (!config.validateServerUrl(serverUrl)) {
      setError('Invalid URL format. Please check your server URL.')
      return
    }

    config.updateServerUrl(serverUrl)
    onSave && onSave(serverUrl)
    onClose()
  }

  const handleClose = () => {
    setServerUrl('')
    setConnectionStatus(null)
    setError('')
    onClose()
  }

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2
        }
      }}
    >
      <DialogTitle sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 1,
        borderBottom: '1px solid #e0e0e0'
      }}>
        <SettingsIcon color="primary" />
        Server Configuration
      </DialogTitle>
      
      <DialogContent sx={{ pt: 3 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Configure the server URL for API communication. Use HTTPS for ngrok links and HTTP for local IP addresses.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {connectionStatus === 'success' && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Server connection successful!
          </Alert>
        )}

        <Box sx={{ mb: 3 }}>
          <TextField
            fullWidth
            label="Server URL"
            value={serverUrl}
            onChange={(e) => setServerUrl(e.target.value)}
            placeholder="https://your-server.ngrok-free.app or http://192.168.1.100:3000"
            helperText="For ngrok links use HTTPS, for local IP addresses use HTTP with port"
            InputProps={{
              endAdornment: (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {connectionStatus === 'success' && (
                    <CheckIcon color="success" />
                  )}
                  {connectionStatus === 'error' && (
                    <ErrorIcon color="error" />
                  )}
                  <Tooltip title="Test Connection">
                    <IconButton
                      onClick={handleTestConnection}
                      disabled={isTesting || !serverUrl.trim()}
                      size="small"
                    >
                      {isTesting ? (
                        <CircularProgress size={20} />
                      ) : (
                        <RefreshIcon />
                      )}
                    </IconButton>
                  </Tooltip>
                </Box>
              )
            }}
          />
        </Box>

        <Box sx={{ 
          p: 2, 
          bgcolor: 'grey.50', 
          borderRadius: 1,
          border: '1px solid #e0e0e0'
        }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            <strong>Examples:</strong>
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ ml: 2, mb: 0.5, fontFamily: 'monospace' }}>
            • https://eeb99e02aaea.ngrok-free.app (ngrok)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ ml: 2, mb: 0.5, fontFamily: 'monospace' }}>
            • http://192.168.1.100:3000 (local IP)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1, mt: 2 }}>
            <strong>Health Check:</strong> {serverUrl}/health
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            <strong>Login Endpoints (will try in order):</strong>
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ ml: 2, mb: 0.5 }}>
            • {serverUrl}/api/auth/login
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ ml: 2, mb: 0.5 }}>
            • {serverUrl}/auth/login
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
            • {serverUrl}/login
          </Typography>
        </Box>
      </DialogContent>
      
      <DialogActions sx={{ p: 3, borderTop: '1px solid #e0e0e0' }}>
        <Button 
          onClick={() => {
            config.clearConfig()
            setServerUrl(config.getServerUrl())
            setConnectionStatus(null)
            setError('')
          }} 
          color="warning"
          size="small"
        >
          Clear Config
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        <Button onClick={handleClose} color="inherit">
          Cancel
        </Button>
        <Button 
          onClick={handleSave} 
          variant="contained"
          disabled={!serverUrl.trim()}
        >
          Save Configuration
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ServerSettingsDialog
