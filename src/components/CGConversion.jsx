import React, { useState, useEffect } from 'react'
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Button,
  Card,
  CardContent,
  CardHeader,
  Alert,
  Snackbar,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import { 
  FolderOpen as FolderIcon,
  Download as DownloadIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Settings as SettingsIcon,
  FileDownload as FileDownloadIcon
} from '@mui/icons-material'

function CGConversion() {
  const [vehicles, setVehicles] = useState([])
  const [selectedVehicles, setSelectedVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [converting, setConverting] = useState(false)
  const [conversionProgress, setConversionProgress] = useState(0)
  const [cgFolderPath, setCgFolderPath] = useState('')
  const [conversionResults, setConversionResults] = useState([])
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' })

  useEffect(() => {
    // Load vehicle data from the JSON file
    console.log('Attempting to load vehicle data...')
    
    const loadData = async () => {
      try {
        const response = await fetch('/all_vehicles.json')
        console.log('Fetch response status:', response.status)
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }
        
        const data = await response.json()
        console.log('Loaded vehicle data:', data)
        
        // Transform the data to match our form fields
        const transformedData = data.map((vehicle, index) => ({
          id: vehicle.file_name || `vehicle_${index}`,
          plate: vehicle.formatted_data?.Registration_Number || '',
          ownerName: vehicle.formatted_data?.Owner_Name || '',
          make: vehicle.formatted_data?.Make || '',
          model: vehicle.formatted_data?.Model || '',
          year: vehicle.formatted_data?.Registration_Year || '',
          chassisNumber: vehicle.formatted_data?.Chassis_Number || '',
          engineCapacity: vehicle.formatted_data?.Engine_Capacity || '',
          powerRating: vehicle.formatted_data?.Power_Rating || '',
          color: vehicle.formatted_data?.Color_Code || '',
          status: vehicle.formatted_data?.Status === '1' ? 'Active' : 'Inactive',
          address: vehicle.formatted_data?.Address_Line1 || '',
          city: vehicle.formatted_data?.City || '',
          state: vehicle.formatted_data?.State || '',
          postalCode: vehicle.formatted_data?.Postal_Code || '',
          engineNumber: vehicle.formatted_data?.Engine_Number || '',
          countryCode: vehicle.formatted_data?.Country_Code || '',
          lastUpdated: vehicle.formatted_data?.Registration_Date || '',
          fileName: vehicle.file_name || ''
        }))
        
        console.log('Transformed data:', transformedData)
        setVehicles(transformedData)
        setLoading(false)
      } catch (error) {
        console.error('Error loading vehicle data:', error)
        setLoading(false)
      }
    }
    
    loadData()
  }, [])

  // CRC computation function based on the formula from the image
  const computeCRC = (message) => {
    let crc = 0
    let multiplier = 1
    
    for (let i = 0; i < message.length; i++) {
      const asciiValue = message.charCodeAt(i)
      crc += asciiValue * multiplier
      
      multiplier++
      if (multiplier > 5) {
        multiplier = 1
      }
    }
    
    return crc
  }

  // Convert vehicle data to CG format
  const convertToCGFormat = (vehicle) => {
    const cgData = {
      cartegrise: {},
      crc: {}
    }

    // Map vehicle data to CG format
    if (vehicle.plate) cgData.cartegrise['0200'] = vehicle.plate
    if (vehicle.year) cgData.cartegrise['0201'] = vehicle.year
    if (vehicle.chassisNumber) cgData.cartegrise['0202'] = vehicle.chassisNumber
    if (vehicle.lastUpdated) cgData.cartegrise['0203'] = vehicle.lastUpdated
    if (vehicle.countryCode) cgData.cartegrise['0204'] = vehicle.countryCode
    if (vehicle.engineCapacity) cgData.cartegrise['0205'] = vehicle.engineCapacity
    if (vehicle.powerRating) cgData.cartegrise['0206'] = vehicle.powerRating
    if (vehicle.ownerName) cgData.cartegrise['0207'] = vehicle.ownerName
    if (vehicle.address) cgData.cartegrise['0208'] = vehicle.address
    if (vehicle.city) cgData.cartegrise['0209'] = vehicle.city
    if (vehicle.postalCode) cgData.cartegrise['0210'] = vehicle.postalCode
    if (vehicle.city) cgData.cartegrise['0211'] = vehicle.city
    if (vehicle.state) cgData.cartegrise['0212'] = vehicle.state
    if (vehicle.make) cgData.cartegrise['0213'] = vehicle.make
    if (vehicle.model) cgData.cartegrise['0214'] = vehicle.model
    if (vehicle.engineNumber) cgData.cartegrise['0215'] = vehicle.engineNumber
    if (vehicle.color) cgData.cartegrise['0216'] = vehicle.color
    
    // Status is always 1 for active vehicles
    cgData.cartegrise['7000'] = vehicle.status === 'Active' ? '1' : '0'

    // Compute CRC for each field
    Object.keys(cgData.cartegrise).forEach(key => {
      const value = cgData.cartegrise[key]
      if (value) {
        cgData.crc[key] = computeCRC(value.toString())
      }
    })

    return cgData
  }

  // Generate CG file content
  const generateCGContent = (vehicle) => {
    const cgData = convertToCGFormat(vehicle)
    
    let content = '[CARTEGRISE]\n'
    
    // Add cartegrise data
    Object.keys(cgData.cartegrise).forEach(key => {
      content += `${key}=${cgData.cartegrise[key]}\n`
    })
    
    content += '[CRC]\n'
    
    // Add CRC data
    Object.keys(cgData.crc).forEach(key => {
      content += `${key}=${cgData.crc[key]}\n`
    })
    
    return content
  }

  // Select CG folder path
  const selectCGFolder = async () => {
    try {
      // Use Electron's dialog to select folder
      const result = await window.electronAPI.selectDirectory()
      if (result) {
        setCgFolderPath(result)
        setSnackbar({
          open: true,
          message: `CG folder selected: ${result}`,
          severity: 'success'
        })
      }
    } catch (error) {
      console.error('Error selecting folder:', error)
      setSnackbar({
        open: true,
        message: 'Error selecting folder',
        severity: 'error'
      })
    }
  }

  // Convert selected vehicles to CG files
  const convertVehicles = async () => {
    if (selectedVehicles.length === 0) {
      setSnackbar({
        open: true,
        message: 'Please select vehicles to convert',
        severity: 'warning'
      })
      return
    }

    if (!cgFolderPath) {
      setSnackbar({
        open: true,
        message: 'Please select a CG folder path',
        severity: 'warning'
      })
      return
    }

    setConverting(true)
    setConversionProgress(0)
    setConversionResults([])

    const results = []
    const totalVehicles = selectedVehicles.length

    for (let i = 0; i < selectedVehicles.length; i++) {
      const vehicle = selectedVehicles[i]
      
      try {
        const cgContent = generateCGContent(vehicle)
        const fileName = `${vehicle.fileName || vehicle.plate}.cg`
        const filePath = `${cgFolderPath}/${fileName}`

        // Write file using Electron's file system
        await window.electronAPI.writeFile(filePath, cgContent)
        
        results.push({
          vehicle: vehicle,
          fileName: fileName,
          status: 'success',
          message: `Successfully converted ${vehicle.plate}`
        })
      } catch (error) {
        results.push({
          vehicle: vehicle,
          fileName: `${vehicle.fileName || vehicle.plate}.cg`,
          status: 'error',
          message: `Error converting ${vehicle.plate}: ${error.message}`
        })
      }

      setConversionProgress(((i + 1) / totalVehicles) * 100)
      await new Promise(resolve => setTimeout(resolve, 100)) // Small delay for UI
    }

    setConversionResults(results)
    setConverting(false)

    const successCount = results.filter(r => r.status === 'success').length
    const errorCount = results.filter(r => r.status === 'error').length

    setSnackbar({
      open: true,
      message: `Conversion complete: ${successCount} successful, ${errorCount} errors`,
      severity: errorCount > 0 ? 'warning' : 'success'
    })
  }

  const columns = [
    { field: 'fileName', headerName: 'File Name', width: 150 },
    { field: 'plate', headerName: 'License Plate', width: 120 },
    { field: 'ownerName', headerName: 'Owner', width: 200 },
    { field: 'make', headerName: 'Make', width: 100 },
    { field: 'model', headerName: 'Model', width: 100 },
    { field: 'year', headerName: 'Year', width: 80 },
    { field: 'chassisNumber', headerName: 'Chassis', width: 150 },
    { field: 'status', headerName: 'Status', width: 100 },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      renderCell: (params) => (
        <Button
          size="small"
          variant="outlined"
          onClick={() => {
            const isSelected = selectedVehicles.some(v => v.id === params.row.id)
            if (isSelected) {
              setSelectedVehicles(prev => prev.filter(v => v.id !== params.row.id))
            } else {
              setSelectedVehicles(prev => [...prev, params.row])
            }
          }}
        >
          {selectedVehicles.some(v => v.id === params.row.id) ? 'Deselect' : 'Select'}
        </Button>
      )
    }
  ]

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return <CheckIcon color="success" />
      case 'error': return <ErrorIcon color="error" />
      case 'warning': return <WarningIcon color="warning" />
      default: return <CheckIcon color="action" />
    }
  }

  return (
    <Container maxWidth="xl" sx={{ py: 2 }}>
      <Typography variant="h4" component="h1" gutterBottom align="center">
        CG File Conversion
      </Typography>
      
      <Grid container spacing={3}>
        {/* Conversion Controls */}
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Conversion Settings
            </Typography>
            
            <Box sx={{ mt: 2 }}>
              <Button
                variant="outlined"
                fullWidth
                startIcon={<FolderIcon />}
                onClick={selectCGFolder}
                sx={{ mb: 2 }}
              >
                Select CG Folder
              </Button>

              {cgFolderPath && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Selected: {cgFolderPath}
                </Typography>
              )}

              <Button
                variant="contained"
                fullWidth
                startIcon={<FileDownloadIcon />}
                onClick={convertVehicles}
                disabled={converting || selectedVehicles.length === 0 || !cgFolderPath}
                sx={{ mb: 2 }}
              >
                {converting ? 'Converting...' : `Convert ${selectedVehicles.length} Vehicles`}
              </Button>

              {converting && (
                <Box sx={{ mb: 2 }}>
                  <LinearProgress variant="determinate" value={conversionProgress} />
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {Math.round(conversionProgress)}% Complete
                  </Typography>
                </Box>
              )}
            </Box>

            {/* Conversion Summary */}
            {conversionResults.length > 0 && (
              <Card sx={{ mt: 3 }}>
                <CardHeader title="Conversion Results" />
                <CardContent>
                  <List dense>
                    {conversionResults.map((result, index) => (
                      <ListItem key={index}>
                        <ListItemIcon>
                          {getStatusIcon(result.status)}
                        </ListItemIcon>
                        <ListItemText 
                          primary={result.fileName}
                          secondary={result.message}
                        />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            )}
          </Paper>
        </Grid>

        {/* Vehicle Selection */}
        <Grid item xs={12} md={8}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Select Vehicles to Convert
            </Typography>
            
            {loading ? (
              <Typography>Loading vehicle data...</Typography>
            ) : (
              <Box sx={{ height: 600, width: '100%' }}>
                <DataGrid
                  rows={vehicles}
                  columns={columns}
                  pageSize={10}
                  rowsPerPageOptions={[10, 25, 50]}
                  checkboxSelection
                  disableSelectionOnClick
                  sx={{
                    '& .MuiDataGrid-cell': {
                      borderBottom: '1px solid #e0e0e0',
                    },
                    '& .MuiDataGrid-columnHeaders': {
                      backgroundColor: '#f5f5f5',
                      borderBottom: '2px solid #e0e0e0',
                    },
                  }}
                />
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  )
}

export default CGConversion
