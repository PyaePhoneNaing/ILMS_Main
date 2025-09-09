import React, { useState, useEffect } from 'react'
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Alert,
  Chip,
  Card,
  CardContent,
  CardHeader
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Person as PersonIcon,
  Security as SecurityIcon,
  Group as GroupIcon
} from '@mui/icons-material'
import logger from '../utils/logger'

function UserManagement({ user }) {
  const [users, setUsers] = useState([])
  const [openDialog, setOpenDialog] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'User',
    email: '',
    fullName: ''
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Load initial users from localStorage
  useEffect(() => {
    const savedUsers = localStorage.getItem('app_users')
    if (savedUsers) {
      setUsers(JSON.parse(savedUsers))
    } else {
      // Default users
      const defaultUsers = [
        { id: 1, username: 'admin', password: 'admin123', role: 'Administrator', email: 'admin@company.com', fullName: 'System Administrator' },
        { id: 2, username: 'user', password: 'user123', role: 'User', email: 'user@company.com', fullName: 'Regular User' },
        { id: 3, username: 'operator', password: 'operator123', role: 'Operator', email: 'operator@company.com', fullName: 'System Operator' }
      ]
      setUsers(defaultUsers)
      localStorage.setItem('app_users', JSON.stringify(defaultUsers))
    }
  }, [])

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError('')
  }

  const handleOpenDialog = (user = null) => {
    if (user) {
      setEditingUser(user)
      setFormData({
        username: user.username,
        password: user.password,
        role: user.role,
        email: user.email || '',
        fullName: user.fullName || ''
      })
    } else {
      setEditingUser(null)
      setFormData({
        username: '',
        password: '',
        role: 'User',
        email: '',
        fullName: ''
      })
    }
    setOpenDialog(true)
  }

  const handleCloseDialog = () => {
    setOpenDialog(false)
    setEditingUser(null)
    setFormData({
      username: '',
      password: '',
      role: 'User',
      email: '',
      fullName: ''
    })
    setError('')
  }

  const handleSubmit = () => {
    // Validation
    if (!formData.username || !formData.password) {
      setError('Username and password are required')
      return
    }

    if (editingUser) {
      // Update existing user
      const updatedUsers = users.map(u => 
        u.id === editingUser.id ? { ...u, ...formData } : u
      )
      setUsers(updatedUsers)
      localStorage.setItem('app_users', JSON.stringify(updatedUsers))
      
      logger.log(user?.username || 'Unknown', 'User Management', 'UPDATE_USER', {
        username: formData.username,
        role: formData.role,
        updatedBy: user?.username
      })
      
      setSuccess('User updated successfully')
    } else {
      // Add new user
      const newUser = {
        id: Date.now(),
        ...formData
      }
      const updatedUsers = [...users, newUser]
      setUsers(updatedUsers)
      localStorage.setItem('app_users', JSON.stringify(updatedUsers))
      
      logger.log(user?.username || 'Unknown', 'User Management', 'CREATE_USER', {
        username: formData.username,
        role: formData.role,
        createdBy: user?.username
      })
      
      setSuccess('User created successfully')
    }

    handleCloseDialog()
    setTimeout(() => setSuccess(''), 3000)
  }

  const handleDeleteUser = (userId) => {
    const userToDelete = users.find(u => u.id === userId)
    if (userToDelete.username === 'admin') {
      setError('Cannot delete the administrator account')
      setTimeout(() => setError(''), 3000)
      return
    }

    const updatedUsers = users.filter(u => u.id !== userId)
    setUsers(updatedUsers)
    localStorage.setItem('app_users', JSON.stringify(updatedUsers))
    
    logger.log(user?.username || 'Unknown', 'User Management', 'DELETE_USER', {
      deletedUsername: userToDelete.username,
      deletedBy: user?.username
    })
    
    setSuccess('User deleted successfully')
    setTimeout(() => setSuccess(''), 3000)
  }

  const columns = [
    { field: 'username', headerName: 'Username', width: 150 },
    { field: 'fullName', headerName: 'Full Name', width: 200 },
    { field: 'email', headerName: 'Email', width: 200 },
    { 
      field: 'role', 
      headerName: 'Role', 
      width: 150,
      renderCell: (params) => (
        <Chip 
          label={params.value} 
          color={params.value === 'Administrator' ? 'error' : params.value === 'Operator' ? 'warning' : 'default'}
          size="small"
        />
      )
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 200,
      renderCell: (params) => (
        <Box>
          <IconButton 
            size="small" 
            onClick={() => handleOpenDialog(params.row)}
            sx={{ mr: 1 }}
          >
            <EditIcon />
          </IconButton>
          <IconButton 
            size="small" 
            color="error" 
            onClick={() => handleDeleteUser(params.row.id)}
            disabled={params.row.username === 'admin'}
          >
            <DeleteIcon />
          </IconButton>
        </Box>
      )
    }
  ]

  return (
    <Container maxWidth="xl" sx={{ py: 2 }}>
      <Typography variant="h4" component="h1" gutterBottom align="center">
        User Management
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* User Statistics */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardHeader
              avatar={<GroupIcon />}
              title="User Statistics"
            />
            <CardContent>
              <Typography variant="h4" color="primary">
                {users.length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Users
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2">
                  Administrators: {users.filter(u => u.role === 'Administrator').length}
                </Typography>
                <Typography variant="body2">
                  Operators: {users.filter(u => u.role === 'Operator').length}
                </Typography>
                <Typography variant="body2">
                  Users: {users.filter(u => u.role === 'User').length}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* User Management */}
        <Grid item xs={12} md={8}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6">
                User Accounts
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => handleOpenDialog()}
              >
                Add User
              </Button>
            </Box>

            <DataGrid
              rows={users}
              columns={columns}
              pageSize={10}
              rowsPerPageOptions={[10, 25, 50]}
              disableSelectionOnClick
              autoHeight
              sx={{ minHeight: 400 }}
            />
          </Paper>
        </Grid>
      </Grid>

      {/* Add/Edit User Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingUser ? 'Edit User' : 'Add New User'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Username"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Password"
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Full Name"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  value={formData.role}
                  label="Role"
                  onChange={(e) => handleInputChange('role', e.target.value)}
                >
                  <MenuItem value="User">User</MenuItem>
                  <MenuItem value="Operator">Operator</MenuItem>
                  <MenuItem value="Administrator">Administrator</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">
            {editingUser ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

export default UserManagement
