import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Snackbar,
  Tabs,
  Tab,
  Badge,
  Tooltip,
  LinearProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar,
} from "@mui/material";
import {
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
  Assignment as AssignIcon,
  Schedule as ScheduleIcon,
  DirectionsCar as CarIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Refresh as RefreshIcon,
  QueuePlayNext as QueueIcon,
  Timeline as TimelineIcon,
  Speed as SpeedIcon,
  AccessTime as TimeIcon,
  TrendingUp as TrendingIcon,
  Dashboard as DashboardIcon,
} from "@mui/icons-material";
import bookingRegistrationService from "../services/bookingRegistrationService";
import enhancedLaneService from "../services/enhancedLaneService";
import laneService from "../services/laneService";
import bookingService from "../services/bookingService";
import logger from "../utils/logger";

function EnhancedLaneAssignment({ user }) {
  const [loading, setLoading] = useState(false);
  const [currentTab, setCurrentTab] = useState(0);

  // Data states
  const [walkInBookings, setWalkInBookings] = useState([]);
  const [laneQueues, setLaneQueues] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [assignmentStats, setAssignmentStats] = useState({
    pendingBookings: 0,
    assignedToday: 0,
    totalQueued: 0,
    averageWaitTime: 0,
  });

  // Dialog states
  const [assignmentDialog, setAssignmentDialog] = useState({
    open: false,
    booking: null,
  });

  // Notification state
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  useEffect(() => {
    loadLaneAssignmentData();
    // Auto-refresh every 30 seconds
    const interval = setInterval(loadLaneAssignmentData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadLaneAssignmentData = async () => {
    setLoading(true);
    try {
      console.log("🔄 Loading lane assignment and queue data...");

      // Load walk-in bookings (all bookings that can be confirmed for registration)
      const bookingsResponse = await bookingService.getAllBookings();
      const bookings = bookingsResponse.data || bookingsResponse || [];
      setWalkInBookings(Array.isArray(bookings) ? bookings : []);

      // Load lane queue data
      const lanes = await laneService.getLanes();
      console.log("🔍 Raw lanes response:", lanes);
      const lanesData = Array.isArray(lanes)
        ? lanes
        : lanes?.lanes || lanes?.data || [];
      console.log("🔍 Processed lanes data:", lanesData);
      setLaneQueues(lanesData);

      // Load time slots
      const slots = enhancedLaneService.getTimeSlots();
      console.log("🔍 Time slots:", slots);
      setTimeSlots(Array.isArray(slots) ? slots : []);

      // Calculate statistics
      const stats = await calculateAssignmentStats(bookings, lanesData);
      setAssignmentStats(stats);

      console.log("✅ Lane assignment data loaded:", {
        bookings: bookings.length,
        lanes: lanesData.length,
        slots: slots.length,
      });
    } catch (error) {
      console.error("💥 Error loading lane assignment data:", error);
      setSnackbar({
        open: true,
        message: "Failed to load lane assignment data",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateAssignmentStats = async (bookings, lanes) => {
    // Ensure lanes is an array
    const lanesArray = Array.isArray(lanes) ? lanes : [];

    const totalQueued = lanesArray.reduce(
      (sum, lane) => sum + (lane.assignedVehicles?.length || 0),
      0
    );

    return {
      pendingBookings: Array.isArray(bookings) ? bookings.length : 0,
      assignedToday: totalQueued, // Simplified for now
      totalQueued: totalQueued,
      averageWaitTime: totalQueued > 0 ? Math.round((totalQueued * 10) / 6) : 0, // Estimate based on 10 min per car
    };
  };

  const handleConfirmBooking = async (booking) => {
    try {
      setLoading(true);
      console.log(`🎯 Confirming booking for registration ${booking.id}...`);

      // Create registration from booking and auto-assign
      await bookingRegistrationService.createRegistrationFromBooking(
        booking.id,
        {
          submittedBy: user?.username || "System",
        }
      );

      // Log the action
      logger.log(
        user?.username || "System",
        "Lane Assignment",
        "BOOKING_CONFIRMED",
        {
          bookingId: booking.id,
          vehicleRegistration:
            booking.vehicleDetails?.plateNumber ||
            booking.vehicleRegistration ||
            "Unknown",
          customerName:
            booking.ownerDetails?.name || booking.customerName || "Unknown",
        }
      );

      setSnackbar({
        open: true,
        message: `Booking confirmed! Vehicle ${
          booking.vehicleDetails?.plateNumber ||
          booking.vehicleRegistration ||
          "Unknown"
        } has been registered successfully. ${
          laneQueues.length > 0
            ? "Auto-assignment to optimal lane attempted."
            : "No lanes available for auto-assignment - please assign manually."
        }`,
        severity: "success",
      });

      // Reload data with a small delay to avoid rate limiting
      setTimeout(async () => {
        await loadLaneAssignmentData();
      }, 1000);
    } catch (error) {
      console.error("💥 Error confirming booking:", error);

      let errorMessage = "Failed to confirm booking. Please try again.";

      // Handle specific error types
      if (
        error.message.includes("duplicate key") ||
        error.message.includes("E11000")
      ) {
        errorMessage =
          "This registration number already exists. The vehicle may already be registered. Please check the vehicle details or contact support.";
      } else if (error.message.includes("validation failed")) {
        errorMessage = "Please check all required fields are filled correctly.";
      } else if (error.message.includes("createdBy")) {
        errorMessage = "Authentication error. Please log out and log back in.";
      } else if (error.message.includes("booking")) {
        errorMessage = "Invalid booking. Please refresh and try again.";
      } else if (
        error.message.includes("429") ||
        error.message.includes("Too many requests")
      ) {
        errorMessage = "Server is busy. Please wait a moment and try again.";
      }

      setSnackbar({
        open: true,
        message: errorMessage,
        severity: "error",
      });
    } finally {
      setLoading(false);
      setAssignmentDialog({ open: false, booking: null });
    }
  };

  const formatDateTime = (dateTime) => {
    if (!dateTime) return "N/A";
    return new Date(dateTime).toLocaleString();
  };

  const formatVehicleType = (type) => {
    return type || "Universal";
  };

  const getVehicleTypeColor = (type) => {
    switch (type) {
      case "Heavy":
        return "error";
      case "Light":
        return "success";
      default:
        return "primary";
    }
  };

  const renderStatsDashboard = () => (
    <Grid container spacing={3} sx={{ mb: 3 }}>
      <Grid item xs={12} sm={6} md={3}>
        <Card>
          <CardContent>
            <Box
              display="flex"
              alignItems="center"
              justifyContent="space-between"
            >
              <Box>
                <Typography color="textSecondary" gutterBottom variant="body2">
                  Pending Bookings
                </Typography>
                <Typography variant="h4" color="warning.main">
                  {assignmentStats.pendingBookings}
                </Typography>
              </Box>
              <Badge
                badgeContent={assignmentStats.pendingBookings}
                color="warning"
              >
                <WarningIcon color="warning" />
              </Badge>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <Card>
          <CardContent>
            <Box
              display="flex"
              alignItems="center"
              justifyContent="space-between"
            >
              <Box>
                <Typography color="textSecondary" gutterBottom variant="body2">
                  Assigned Today
                </Typography>
                <Typography variant="h4" color="success.main">
                  {assignmentStats.assignedToday}
                </Typography>
              </Box>
              <AssignIcon color="success" />
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <Card>
          <CardContent>
            <Box
              display="flex"
              alignItems="center"
              justifyContent="space-between"
            >
              <Box>
                <Typography color="textSecondary" gutterBottom variant="body2">
                  Total in Queue
                </Typography>
                <Typography variant="h4" color="info.main">
                  {assignmentStats.totalQueued}
                </Typography>
              </Box>
              <QueueIcon color="info" />
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <Card>
          <CardContent>
            <Box
              display="flex"
              alignItems="center"
              justifyContent="space-between"
            >
              <Box>
                <Typography color="textSecondary" gutterBottom variant="body2">
                  Avg Wait (min)
                </Typography>
                <Typography variant="h4">
                  {assignmentStats.averageWaitTime}
                </Typography>
              </Box>
              <TimeIcon />
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  const renderWalkInBookings = () => (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Vehicle Registration</TableCell>
            <TableCell>Customer Name</TableCell>
            <TableCell>Vehicle Type</TableCell>
            <TableCell>Inspection Types</TableCell>
            <TableCell>Booking Date</TableCell>
            <TableCell>Booking Time</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="center">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(walkInBookings || []).map((booking) => (
            <TableRow key={booking.id || booking._id} hover>
              <TableCell>
                <Box display="flex" alignItems="center">
                  <CarIcon sx={{ mr: 1, color: "primary.main" }} />
                  <Typography variant="body2" fontWeight="bold">
                    {booking.vehicleDetails?.plateNumber ||
                      booking.vehicleDetails?.registrationNumber ||
                      booking.plateNumber ||
                      booking.vehicleRegistration ||
                      "Unknown"}
                  </Typography>
                </Box>
              </TableCell>
              <TableCell>
                {booking.ownerDetails?.name ||
                  booking.ownerDetails?.ownerName ||
                  booking.customerName ||
                  booking.customer ||
                  booking.applicantName ||
                  "Unknown Customer"}
              </TableCell>
              <TableCell>
                <Chip
                  label={formatVehicleType(
                    booking.vehicleDetails?.vehicleType ||
                      booking.testType ||
                      booking.vehicleType ||
                      booking.inspectionType ||
                      "Universal"
                  )}
                  size="small"
                  color={getVehicleTypeColor(
                    booking.vehicleDetails?.vehicleType ||
                      booking.testType ||
                      booking.vehicleType ||
                      booking.inspectionType
                  )}
                />
              </TableCell>
              <TableCell>
                <Box>
                  {(
                    booking.inspectionTypes ||
                    booking.testTypes ||
                    [booking.testType || booking.inspectionType].filter(Boolean)
                  ).map((type, index) => (
                    <Chip
                      key={index}
                      label={type}
                      size="small"
                      variant="outlined"
                      sx={{ mr: 0.5, mb: 0.5 }}
                    />
                  ))}
                </Box>
              </TableCell>
              <TableCell>
                <Typography variant="body2">
                  {booking.bookingDate ||
                    booking.appointmentDate ||
                    booking.date ||
                    "N/A"}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography variant="body2">
                  {booking.bookingTime ||
                    booking.appointmentTime ||
                    booking.time ||
                    "N/A"}
                </Typography>
              </TableCell>
              <TableCell>
                <Chip
                  label={booking.status || "Pending"}
                  size="small"
                  color={
                    (booking.status || "").toLowerCase() === "confirmed"
                      ? "success"
                      : (booking.status || "").toLowerCase() === "cancelled"
                      ? "error"
                      : "warning"
                  }
                />
              </TableCell>
              <TableCell align="center">
                <Tooltip title="Confirm booking and auto-assign to optimal lane">
                  <Button
                    variant="contained"
                    color="success"
                    size="small"
                    startIcon={<ApproveIcon />}
                    onClick={() => setAssignmentDialog({ open: true, booking })}
                  >
                    Confirm & Assign
                  </Button>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {(!walkInBookings || walkInBookings.length === 0) && (
        <Box p={3} textAlign="center">
          <Typography color="textSecondary">
            No pending bookings found
          </Typography>
        </Box>
      )}
    </TableContainer>
  );

  const renderLaneQueues = () => (
    <Grid container spacing={3}>
      {(laneQueues || []).map((lane) => (
        <Grid item xs={12} md={6} lg={4} key={lane.id}>
          <Card>
            <CardHeader
              title={
                <Box display="flex" alignItems="center" gap={1}>
                  <Chip
                    label={lane.testType || "Universal"}
                    size="small"
                    color={getVehicleTypeColor(lane.testType)}
                  />
                  <Typography variant="h6">{lane.laneName}</Typography>
                </Box>
              }
              subheader={`Status: ${lane.status || "Unknown"}`}
              action={
                <Chip
                  label={`${lane.assignedVehicles?.length || 0}/${
                    lane.maxQueueSize || 10
                  }`}
                  size="small"
                  color={
                    (lane.assignedVehicles?.length || 0) >= 8
                      ? "error"
                      : (lane.assignedVehicles?.length || 0) >= 5
                      ? "warning"
                      : "success"
                  }
                />
              }
            />
            <CardContent>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="textSecondary">
                  Current Queue ({lane.assignedVehicles?.length || 0} vehicles)
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={
                    ((lane.assignedVehicles?.length || 0) /
                      (lane.maxQueueSize || 10)) *
                    100
                  }
                  sx={{ mt: 1 }}
                />
              </Box>

              {lane.assignedVehicles && lane.assignedVehicles.length > 0 ? (
                <List dense>
                  {lane.assignedVehicles.slice(0, 5).map((vehicle, index) => (
                    <ListItem key={index} sx={{ py: 0.5 }}>
                      <ListItemIcon>
                        <Avatar sx={{ width: 24, height: 24, fontSize: 12 }}>
                          {index + 1}
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={vehicle.vehicleRegistration || vehicle.plate}
                        secondary={
                          vehicle.timeSlot
                            ? `${vehicle.timeSlot.startTime} - Est. ${
                                10 + index * 10
                              } min`
                            : `Est. ${10 + index * 10} min wait`
                        }
                      />
                    </ListItem>
                  ))}
                  {lane.assignedVehicles.length > 5 && (
                    <ListItem>
                      <ListItemText
                        primary={`+${
                          lane.assignedVehicles.length - 5
                        } more vehicles`}
                        sx={{ fontStyle: "italic" }}
                      />
                    </ListItem>
                  )}
                </List>
              ) : (
                <Typography variant="body2" color="textSecondary">
                  No vehicles in queue
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );

  const renderTimeSlotQueues = () => (
    <Grid container spacing={3}>
      {(timeSlots || []).map((slot) => {
        const assignedCount = (laneQueues || []).reduce((count, lane) => {
          return (
            count +
            (lane.assignedVehicles?.filter((v) => v.timeSlotId === slot.id)
              ?.length || 0)
          );
        }, 0);

        const utilization =
          (assignedCount / (slot.capacity * (laneQueues || []).length)) * 100;

        return (
          <Grid item xs={12} sm={6} md={3} key={slot.id}>
            <Card>
              <CardContent>
                <Box textAlign="center">
                  <Typography variant="h6" gutterBottom>
                    {slot.startTime} - {slot.endTime}
                  </Typography>
                  <Typography variant="h4" color="primary">
                    {assignedCount}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    / {slot.capacity * laneQueues.length} capacity
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(utilization, 100)}
                    sx={{ mt: 1 }}
                    color={
                      utilization > 80
                        ? "error"
                        : utilization > 60
                        ? "warning"
                        : "success"
                    }
                  />
                  <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                    {utilization.toFixed(1)}% utilized
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );

  return (
    <Container maxWidth="xl">
      <Box sx={{ py: 3 }}>
        {/* Header */}
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mb={3}
        >
          <Typography variant="h4" component="h1">
            Lane Assignment & Queue Management
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadLaneAssignmentData}
            disabled={loading}
          >
            Refresh
          </Button>
        </Box>

        {/* Loading Progress */}
        {loading && <LinearProgress sx={{ mb: 2 }} />}

        {/* Statistics Dashboard */}
        {renderStatsDashboard()}

        {/* Tabs */}
        <Paper sx={{ mb: 3 }}>
          <Tabs
            value={currentTab}
            onChange={(e, newValue) => setCurrentTab(newValue)}
            variant="fullWidth"
          >
            <Tab
              label={
                <Badge
                  badgeContent={assignmentStats.pendingBookings}
                  color="warning"
                >
                  Walk-in Bookings
                </Badge>
              }
              icon={<CarIcon />}
            />
            <Tab label="Lane Queues" icon={<QueueIcon />} />
            <Tab label="Time Slot Status" icon={<ScheduleIcon />} />
          </Tabs>
        </Paper>

        {/* Tab Content */}
        <Paper>
          {currentTab === 0 && (
            <Box p={2}>
              <Typography variant="h6" gutterBottom>
                Walk-in Bookings - Ready for Confirmation
              </Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                These are bookings that can be confirmed for registration and
                automatically assigned to lanes using the 3/2/2 formation (3
                Heavy, 2 Universal, 2 Light).
              </Typography>
              <Divider sx={{ my: 2 }} />
              {renderWalkInBookings()}
            </Box>
          )}

          {currentTab === 1 && (
            <Box p={2}>
              <Typography variant="h6" gutterBottom>
                Lane Queues - Real-time Status
              </Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                Current vehicle queues in each lane with estimated wait times
                and positions.
              </Typography>
              <Divider sx={{ my: 2 }} />
              {renderLaneQueues()}
            </Box>
          )}

          {currentTab === 2 && (
            <Box p={2}>
              <Typography variant="h6" gutterBottom>
                Time Slot Utilization - Daily Overview
              </Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                8-hour daily schedule (9AM-5PM) showing capacity utilization
                across all lanes.
              </Typography>
              <Divider sx={{ my: 2 }} />
              {renderTimeSlotQueues()}
            </Box>
          )}
        </Paper>

        {/* Booking Confirmation Dialog */}
        <Dialog
          open={assignmentDialog.open}
          onClose={() => setAssignmentDialog({ open: false, booking: null })}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>✅ Confirm Booking for Registration</DialogTitle>
          <DialogContent>
            {assignmentDialog.booking && (
              <Box>
                <Typography variant="body1" gutterBottom>
                  <strong>Vehicle:</strong>{" "}
                  {assignmentDialog.booking.vehicleDetails?.plateNumber ||
                    assignmentDialog.booking.vehicleDetails
                      ?.registrationNumber ||
                    assignmentDialog.booking.plateNumber ||
                    assignmentDialog.booking.vehicleRegistration ||
                    "Unknown"}
                </Typography>
                <Typography variant="body1" gutterBottom>
                  <strong>Customer:</strong>{" "}
                  {assignmentDialog.booking.ownerDetails?.name ||
                    assignmentDialog.booking.ownerDetails?.ownerName ||
                    assignmentDialog.booking.customerName ||
                    assignmentDialog.booking.customer ||
                    assignmentDialog.booking.applicantName ||
                    "Unknown Customer"}
                </Typography>
                <Typography variant="body1" gutterBottom>
                  <strong>Vehicle Type:</strong>{" "}
                  {formatVehicleType(
                    assignmentDialog.booking.vehicleDetails?.vehicleType ||
                      assignmentDialog.booking.testType ||
                      assignmentDialog.booking.vehicleType ||
                      assignmentDialog.booking.inspectionType ||
                      "Universal"
                  )}
                </Typography>
                <Typography variant="body1" gutterBottom>
                  <strong>Booking Date:</strong>{" "}
                  {assignmentDialog.booking.bookingDate ||
                    assignmentDialog.booking.appointmentDate ||
                    assignmentDialog.booking.date ||
                    "N/A"}
                </Typography>

                <Alert severity="info" sx={{ mt: 2 }}>
                  This will:
                  <br />• Create a registration from this booking
                  <br />• Automatically assign the vehicle to the optimal lane
                  <br />• Use 3/2/2 Formation (3 Heavy, 2 Universal, 2 Light)
                  <br />• Find available time slots with minimal wait time
                </Alert>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() =>
                setAssignmentDialog({ open: false, booking: null })
              }
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              color="success"
              startIcon={<ApproveIcon />}
              onClick={() => handleConfirmBooking(assignmentDialog.booking)}
            >
              Confirm & Assign
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar for notifications */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          <Alert
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            severity={snackbar.severity}
            sx={{ width: "100%" }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </Container>
  );
}

export default EnhancedLaneAssignment;
