import React, { useState, useEffect } from 'react'
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  TextField,
  Button,
  Card,
  CardContent,
  CardHeader,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import { 
  Assessment as ReportIcon,
  Download as DownloadIcon,
  PictureAsPdf as PdfIcon,
  TableChart as TableIcon,
  BarChart as ChartIcon,
  DateRange as DateIcon,
  FilterList as FilterIcon,
  TrendingUp as TrendingIcon
} from '@mui/icons-material'
import logger from '../utils/logger'

function ReportGeneration({ user }) {
  const [vehicles, setVehicles] = useState([])
  const [lanes, setLanes] = useState([])
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [reportType, setReportType] = useState('vehicle_summary')
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  })
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' })

  useEffect(() => {
    // Load data from JSON files
    Promise.all([
      fetch('/all_vehicles.json').then(res => res.json()).catch(() => []),
      fetch('/lanes.json').then(res => res.json()).catch(() => [])
    ]).then(([vehicleData, laneData]) => {
      setVehicles(vehicleData)
      setLanes(laneData)
      setLoading(false)
    }).catch(error => {
      console.error('Error loading data:', error)
      setLoading(false)
    })
  }, [])

  const generateReport = async () => {
    setGenerating(true)
    
    // Simulate report generation
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    const reportId = Date.now()
    const timestamp = new Date().toISOString()
    
    let reportData = {}
    let reportTitle = ''
    
    switch (reportType) {
      case 'vehicle_summary':
        reportTitle = 'Vehicle Summary Report'
        reportData = {
          totalVehicles: vehicles.length,
          activeVehicles: vehicles.filter(v => v.status === 'active').length,
          inactiveVehicles: vehicles.filter(v => v.status === 'inactive').length,
          maintenanceVehicles: vehicles.filter(v => v.status === 'maintenance').length,
          byMake: vehicles.reduce((acc, v) => {
            acc[v.make] = (acc[v.make] || 0) + 1
            return acc
          }, {}),
          byYear: vehicles.reduce((acc, v) => {
            acc[v.year] = (acc[v.year] || 0) + 1
            return acc
          }, {})
        }
        break
        
      case 'lane_status':
        reportTitle = 'Lane Status Report'
        reportData = {
          totalLanes: lanes.length,
          activeLanes: lanes.filter(l => l.status === 'active').length,
          maintenanceLanes: lanes.filter(l => l.status === 'maintenance').length,
          closedLanes: lanes.filter(l => l.status === 'closed').length,
          byDirection: lanes.reduce((acc, l) => {
            acc[l.direction] = (acc[l.direction] || 0) + 1
            return acc
          }, {})
        }
        break
        
      case 'traffic_analysis':
        reportTitle = 'Traffic Analysis Report'
        reportData = {
          totalCapacity: lanes.reduce((sum, l) => sum + parseInt(l.capacity || 0), 0),
          averageSpeedLimit: lanes.reduce((sum, l) => sum + parseInt(l.speedLimit || 0), 0) / lanes.length,
          laneUtilization: lanes.map(l => ({
            lane: l.laneNumber,
            capacity: l.capacity,
            utilization: Math.random() * 100 // Simulated data
          }))
        }
        break
        
      case 'system_health':
        reportTitle = 'System Health Report'
        reportData = {
          systemStatus: 'Healthy',
          uptime: '99.8%',
          lastMaintenance: '2024-01-15',
          nextMaintenance: '2024-04-15',
          criticalAlerts: 0,
          warnings: 2,
          recommendations: [
            'Schedule routine maintenance for Lane 3',
            'Update vehicle registration database',
            'Review traffic flow patterns'
          ]
        }
        break
    }
    
    const newReport = {
      id: reportId,
      title: reportTitle,
      type: reportType,
      timestamp,
      data: reportData,
      status: 'completed'
    }
    
    setReports(prev => [newReport, ...prev])
    setGenerating(false)
    
    // Log report generation
    logger.log(user?.username || 'Unknown', 'Report Generation', 'GENERATE_REPORT', {
      reportId: reportId,
      reportTitle: reportTitle,
      reportType: reportType,
      dataPoints: Object.keys(reportData).length,
      generatedBy: user?.username
    })
    
    setSnackbar({
      open: true,
      message: `${reportTitle} generated successfully!`,
      severity: 'success'
    })
  }

  const downloadReport = (report) => {
    const reportContent = JSON.stringify(report.data, null, 2)
    const blob = new Blob([reportContent], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${report.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    // Log download action
    logger.log(user?.username || 'Unknown', 'Report Generation', 'DOWNLOAD_REPORT', {
      reportId: report.id,
      reportTitle: report.title,
      reportType: report.type,
      downloadedBy: user?.username
    })
  }

  const getReportIcon = (type) => {
    switch (type) {
      case 'vehicle_summary': return <TableIcon />
      case 'lane_status': return <ChartIcon />
      case 'traffic_analysis': return <TrendingIcon />
      case 'system_health': return <ReportIcon />
      default: return <ReportIcon />
    }
  }

  const columns = [
    { field: 'id', headerName: 'ID', width: 80 },
    { 
      field: 'title', 
      headerName: 'Report Title', 
      width: 250,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {getReportIcon(params.row.type)}
          <Typography sx={{ ml: 1 }}>
            {params.value}
          </Typography>
        </Box>
      )
    },
    { field: 'type', headerName: 'Type', width: 150 },
    { field: 'timestamp', headerName: 'Generated', width: 180 },
    { 
      field: 'status', 
      headerName: 'Status', 
      width: 120,
      renderCell: (params) => (
        <Chip 
          label={params.value} 
          color={params.value === 'completed' ? 'success' : 'warning'}
          size="small"
        />
      )
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      renderCell: (params) => (
        <Button
          size="small"
          startIcon={<DownloadIcon />}
          onClick={() => downloadReport(params.row)}
        >
          Download
        </Button>
      )
    }
  ]

  const getReportSummary = () => {
    const vehicleSummary = {
      total: vehicles.length,
      active: vehicles.filter(v => v.status === 'active').length,
      inactive: vehicles.filter(v => v.status === 'inactive').length,
      maintenance: vehicles.filter(v => v.status === 'maintenance').length
    }
    
    const laneSummary = {
      total: lanes.length,
      active: lanes.filter(l => l.status === 'active').length,
      maintenance: lanes.filter(l => l.status === 'maintenance').length,
      closed: lanes.filter(l => l.status === 'closed').length
    }
    
    return { vehicleSummary, laneSummary }
  }

  const { vehicleSummary, laneSummary } = getReportSummary()

  return (
    <Container maxWidth="xl" sx={{ py: 2 }}>
      <Typography variant="h4" component="h1" gutterBottom align="center">
        Report Generation
      </Typography>
      
      <Grid container spacing={3}>
        {/* Report Controls */}
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Generate Report
            </Typography>
            
            <Box sx={{ mt: 2 }}>
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Report Type</InputLabel>
                <Select
                  value={reportType}
                  label="Report Type"
                  onChange={(e) => {
                    const newReportType = e.target.value
                    setReportType(newReportType)
                    
                    // Log report type change
                    logger.log(user?.username || 'Unknown', 'Report Generation', 'CHANGE_REPORT_TYPE', {
                      reportType: newReportType,
                      changedBy: user?.username
                    })
                  }}
                >
                  <MenuItem value="vehicle_summary">Vehicle Summary</MenuItem>
                  <MenuItem value="lane_status">Lane Status</MenuItem>
                  <MenuItem value="traffic_analysis">Traffic Analysis</MenuItem>
                  <MenuItem value="system_health">System Health</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label="Start Date"
                type="date"
                value={dateRange.startDate}
                onChange={(e) => {
                  const newStartDate = e.target.value
                  setDateRange(prev => ({ ...prev, startDate: newStartDate }))
                  
                  // Log date range change
                  logger.log(user?.username || 'Unknown', 'Report Generation', 'CHANGE_DATE_RANGE', {
                    startDate: newStartDate,
                    endDate: dateRange.endDate,
                    changedBy: user?.username
                  })
                }}
                InputLabelProps={{ shrink: true }}
                sx={{ mb: 2 }}
              />

              <TextField
                fullWidth
                label="End Date"
                type="date"
                value={dateRange.endDate}
                onChange={(e) => {
                  const newEndDate = e.target.value
                  setDateRange(prev => ({ ...prev, endDate: newEndDate }))
                  
                  // Log date range change
                  logger.log(user?.username || 'Unknown', 'Report Generation', 'CHANGE_DATE_RANGE', {
                    startDate: dateRange.startDate,
                    endDate: newEndDate,
                    changedBy: user?.username
                  })
                }}
                InputLabelProps={{ shrink: true }}
                sx={{ mb: 2 }}
              />

              <Button
                variant="contained"
                fullWidth
                startIcon={<ReportIcon />}
                onClick={generateReport}
                disabled={generating || loading}
                sx={{ mb: 2 }}
              >
                {generating ? 'Generating...' : 'Generate Report'}
              </Button>
            </Box>

            {/* System Summary */}
            <Card sx={{ mt: 3 }}>
              <CardHeader title="System Summary" />
              <CardContent>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="h6" color="primary">
                      {vehicleSummary.total}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Vehicles
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="h6" color="success.main">
                      {vehicleSummary.active}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Active Vehicles
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="h6" color="primary">
                      {laneSummary.total}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Lanes
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="h6" color="success.main">
                      {laneSummary.active}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Active Lanes
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Paper>
        </Grid>

        {/* Generated Reports */}
        <Grid item xs={12} md={8}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Generated Reports
            </Typography>
            
            {loading ? (
              <Typography>Loading data...</Typography>
            ) : reports.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <ReportIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  No reports generated yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Select a report type and click "Generate Report" to create your first report
                </Typography>
              </Box>
            ) : (
              <Box sx={{ height: 600, width: '100%' }}>
                <DataGrid
                  rows={reports}
                  columns={columns}
                  pageSize={10}
                  rowsPerPageOptions={[10, 25, 50]}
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
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  )
}

export default ReportGeneration
