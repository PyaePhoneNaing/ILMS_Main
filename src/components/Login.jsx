import React, { useState } from 'react'
import {
  Container,
  Typography,
  Box,
  Paper,
  TextField,
  Button,
  Alert,
  Card,
  CardContent,
  Avatar,
  IconButton,
  InputAdornment,
  FormControlLabel,
  Checkbox,
  Tooltip
} from '@mui/material'
import {
  Security as SecurityIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Login as LoginIcon,
  Person as PersonIcon,
  Lock as LockIcon,
  Settings as SettingsIcon
} from '@mui/icons-material'
import ServerSettingsDialog from './ServerSettingsDialog'
import authService from '../services/authService'

function Login({ onLogin }) {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [serverSettingsOpen, setServerSettingsOpen] = useState(false)
  const [serverStatus, setServerStatus] = useState(null) // 'online', 'offline', null

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError('') // Clear error when user types
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Use the authentication service
      const result = await authService.login(formData.username, formData.password)

      if (result.success) {
        // Store login info if remember me is checked
        if (rememberMe) {
          localStorage.setItem('rememberedUser', JSON.stringify({
            username: formData.username,
            role: result.user.role
          }))
        } else {
          localStorage.removeItem('rememberedUser')
        }

        // Call the parent component's onLogin function
        onLogin({
          username: formData.username,
          role: result.user.role,
          isAuthenticated: true,
          token: result.token
        })
      } else {
        setError(result.error || 'Authentication failed. Please try again.')
        setLoading(false)
      }
    } catch (error) {
      console.error('Login error:', error)
      setError('An unexpected error occurred. Please try again.')
      setLoading(false)
    }
  }

  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  // Check for remembered user on component mount and test server connection
  React.useEffect(() => {
    const rememberedUser = localStorage.getItem('rememberedUser')
    if (rememberedUser) {
      const user = JSON.parse(rememberedUser)
      setFormData(prev => ({ ...prev, username: user.username }))
      setRememberMe(true)
    }

    // Test server connection on component mount
    const testServerConnection = async () => {
      try {
        const isConnected = await authService.testServerConnection()
        setServerStatus(isConnected ? 'online' : 'offline')
      } catch (error) {
        setServerStatus('offline')
      }
    }
    
    testServerConnection()
  }, [])

  return (
    <Container maxWidth="sm" sx={{ 
      height: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center' 
    }}>
      <Paper elevation={8} sx={{ 
        p: 4, 
        width: '100%', 
        maxWidth: 400,
        borderRadius: 2
      }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Avatar sx={{ 
            width: 80, 
            height: 80, 
            mx: 'auto', 
            mb: 2,
            bgcolor: 'primary.main'
          }}>
            <SecurityIcon sx={{ fontSize: 40 }} />
          </Avatar>
          <Typography variant="h4" component="h1" gutterBottom>
            Vehicle Data Receiver
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Please sign in to continue
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleSubmit}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {/* Server Status and Settings */}
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between', 
            mb: 2,
            p: 1.5,
            bgcolor: 'grey.50',
            borderRadius: 1,
            border: '1px solid #e0e0e0'
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Server:
              </Typography>
              <Typography 
                variant="body2" 
                sx={{ 
                  color: serverStatus === 'online' ? 'success.main' : 'error.main',
                  fontWeight: 'bold'
                }}
              >
                {serverStatus === 'online' ? 'Online' : serverStatus === 'offline' ? 'Offline' : 'Checking...'}
              </Typography>
            </Box>
            <Tooltip title="Server Settings">
              <IconButton
                size="small"
                onClick={() => setServerSettingsOpen(true)}
                sx={{ color: 'primary.main' }}
              >
                <SettingsIcon />
              </IconButton>
            </Tooltip>
          </Box>

          <TextField
            fullWidth
            label="Username"
            value={formData.username}
            onChange={(e) => handleInputChange('username', e.target.value)}
            required
            margin="normal"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonIcon />
                </InputAdornment>
              ),
            }}
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={formData.password}
            onChange={(e) => handleInputChange('password', e.target.value)}
            required
            margin="normal"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockIcon />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={handleTogglePasswordVisibility}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
            sx={{ mb: 2 }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  color="primary"
                />
              }
              label="Remember me"
            />
          </Box>

          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            startIcon={<LoginIcon />}
            disabled={loading}
            sx={{ mb: 2 }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </Box>

        <Card sx={{ mt: 3, bgcolor: 'grey.50' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Server Authentication
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              This application authenticates against your server. Please use your server credentials to log in.
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ 
              fontSize: '0.875rem',
              fontStyle: 'italic'
            }}>
              💡 <strong>Tip:</strong> Click the settings icon above to configure the server URL for API communication.
            </Typography>
          </CardContent>
        </Card>
      </Paper>

      {/* Server Settings Dialog */}
      <ServerSettingsDialog
        open={serverSettingsOpen}
        onClose={() => setServerSettingsOpen(false)}
        onSave={() => {
          // Test connection after saving
          const testConnection = async () => {
            try {
              const isConnected = await authService.testServerConnection()
              setServerStatus(isConnected ? 'online' : 'offline')
            } catch (err) {
              setServerStatus('offline')
            }
          }
          testConnection()
        }}
      />
    </Container>
  )
}

export default Login
