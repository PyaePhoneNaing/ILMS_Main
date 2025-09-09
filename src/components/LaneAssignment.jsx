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
  Button,
  Chip,
  IconButton,
  TextField,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Badge,
  Avatar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  LinearProgress,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import {
  Assignment as AssignmentIcon,
  DirectionsCar as CarIcon,
  Build as LaneIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
  PlayArrow as AssignIcon,
  Schedule as ScheduleIcon,
  CheckCircle as CheckIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  Speed as SpeedIcon,
  Timeline as TimelineIcon,
  Analytics as AnalyticsIcon,
  AutoFixHigh as AutoAssignIcon,
  Queue as QueueIcon,
} from "@mui/icons-material";
import logger from "../utils/logger";
import bookingService from "../services/bookingService";
import registrationService from "../services/registrationService";
import laneApiService from "../services/laneApiService";

function LaneAssignment({ user }) {
  const [loading, setLoading] = useState(false);
  const [autoAssignEnabled, setAutoAssignEnabled] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Real data from API
  const [vehicleBookings, setVehicleBookings] = useState([]);
  const [registeredVehicles, setRegisteredVehicles] = useState([]);
  const [availableLanes, setAvailableLanes] = useState([]);

  // Assignment statistics
  const [assignmentStats, setAssignmentStats] = useState({
    totalBookings: 0,
    assignedToday: 0,
    pendingAssignment: 0,
    averageWaitTime: 0,
    completionRate: 0,
  });

  useEffect(() => {
    // Load initial data
    loadAssignmentData();
  }, []);

  const loadAssignmentData = async () => {
    setLoading(true);
    try {
      console.log("🔄 Loading assignment data from APIs...");

      // Fetch data from all APIs in parallel
      const [bookingsResponse, registrationsResponse, lanesResponse] =
        await Promise.all([
          bookingService.getAllBookings().catch((error) => {
            console.warn("⚠️ Failed to fetch bookings:", error);
            return { success: false, data: [] };
          }),
          registrationService.getAllRegistrations().catch((error) => {
            console.warn("⚠️ Failed to fetch registrations:", error);
            return { success: false, data: [] };
          }),
          laneApiService.getAllLanes().catch((error) => {
            console.warn("⚠️ Failed to fetch lanes:", error);
            return { success: false, data: [] };
          }),
        ]);

      // Process bookings data
      if (bookingsResponse.success && bookingsResponse.data) {
        console.log("🔍 Raw booking data from API:", bookingsResponse.data);
        console.log(
          "🔍 First booking object structure:",
          bookingsResponse.data[0]
        );

        const normalizedBookings = bookingsResponse.data.map((booking) => ({
          id:
            booking._id || booking.id || booking.bookingId || `BK${Date.now()}`,
          vehicleRegistration:
            booking.vehicleDetails?.plateNumber ||
            booking.vehicleDetails?.registrationNumber ||
            booking.plateNumber ||
            booking.vehicleRegistration ||
            booking.plate ||
            booking.registration ||
            "Unknown",
          customerName:
            booking.ownerDetails?.name ||
            booking.ownerDetails?.ownerName ||
            booking.customerName ||
            booking.customer ||
            booking.applicantName ||
            "Unknown Customer",
          bookingDate:
            booking.bookingDate ||
            booking.appointmentDate ||
            booking.date ||
            new Date().toISOString().split("T")[0],
          bookingTime:
            booking.bookingTime ||
            booking.appointmentTime ||
            booking.time ||
            "09:00",
          testType:
            booking.vehicleDetails?.vehicleType ||
            booking.testType ||
            booking.vehicleType ||
            booking.inspectionType ||
            "Universal",
          inspectionTypes: Array.isArray(booking.inspectionTypes)
            ? booking.inspectionTypes
            : Array.isArray(booking.testTypes)
            ? booking.testTypes
            : ["Visual"],
          priority: booking.priority || "normal",
          status: booking.status || "pending",
          customerPhone:
            booking.customerPhone ||
            booking.phone ||
            booking.contactNumber ||
            "",
          estimatedDuration: booking.estimatedDuration || 30,
          assignedLane: booking.assignedLane || null,
          assignedTime: booking.assignedTime || null,
          // Store the complete booking object for debugging
          _raw: booking,
        }));
        setVehicleBookings(normalizedBookings);
        console.log("✅ Loaded bookings:", normalizedBookings.length);
        console.log("🔍 Normalized bookings data:", normalizedBookings);
      } else {
        console.warn("⚠️ No bookings data available");
        setVehicleBookings([]);
      }

      // Process registrations data
      if (registrationsResponse.success && registrationsResponse.data) {
        console.log(
          "🔍 Raw registration data from API:",
          registrationsResponse.data
        );
        console.log(
          "🔍 First registration object structure:",
          registrationsResponse.data[0]
        );
        console.log(
          "🔍 All registration field names:",
          registrationsResponse.data[0]
            ? Object.keys(registrationsResponse.data[0])
            : "No data"
        );

        const normalizedRegistrations = registrationsResponse.data.map(
          (registration) => {
            console.log(
              "🔍 Processing registration:",
              registration._id,
              "Fields:",
              Object.keys(registration)
            );
            return {
              id:
                registration._id ||
                registration.id ||
                registration.registrationId ||
                `REG${Date.now()}`,
              vehicleRegistration:
                registration.vehicleDetails?.plateNumber ||
                registration.vehicleDetails?.registrationNumber ||
                registration.vehicleDetails?.vehicleRegistration ||
                registration.plateNumber ||
                registration.vehicleRegistration ||
                registration.plate ||
                registration.registration ||
                registration.registrationNumber ||
                registration.vehicleNumber ||
                registration.vehiclePlate ||
                registration.regNumber ||
                registration.plateNo ||
                registration.vehicleId ||
                (typeof registration._id === "string" &&
                registration._id.startsWith("WPK")
                  ? registration._id
                  : null) ||
                "Unknown",
              customerName:
                registration.ownerDetails?.name ||
                registration.ownerDetails?.ownerName ||
                registration.customerName ||
                registration.customer ||
                registration.applicantName ||
                "Unknown Customer",
              arrivalTime:
                registration.arrivalTime ||
                registration.registrationDate ||
                registration.createdAt ||
                new Date().toISOString(),
              testType:
                registration.vehicleDetails?.vehicleType ||
                registration.testType ||
                registration.vehicleType ||
                registration.inspectionType ||
                "Universal",
              inspectionTypes: Array.isArray(registration.inspectionTypes)
                ? registration.inspectionTypes
                : Array.isArray(registration.testTypes)
                ? registration.testTypes
                : ["Visual"],
              priority: registration.priority || "normal",
              status: registration.status || "waiting",
              estimatedDuration: registration.estimatedDuration || 30,
              assignedLane: registration.assignedLane || null,
              assignedTime: registration.assignedTime || null,
              // Store the complete registration object for debugging
              _raw: registration,
            };
          }
        );
        setRegisteredVehicles(normalizedRegistrations);
        console.log("✅ Loaded registrations:", normalizedRegistrations.length);
        console.log(
          "🔍 Normalized registrations data:",
          normalizedRegistrations
        );
      } else {
        console.warn("⚠️ No registrations data available");
        setRegisteredVehicles([]);
      }

      // Process lanes data
      if (lanesResponse.success && lanesResponse.data) {
        const normalizedLanes = lanesResponse.data.map((lane) => ({
          id: lane._id || lane.id || `lane${Date.now()}`,
          name: lane.laneName || lane.name || "Unknown Lane",
          status: (lane.status || "active").toLowerCase(),
          testType: lane.testType || lane.vehicleType || "Universal",
          currentQueue: Number(
            (typeof lane.currentQueue === "object" &&
              lane.currentQueue?.totalVehicles) ||
              lane.assignedVehicles?.length ||
              (typeof lane.currentQueue === "number" ? lane.currentQueue : 0) ||
              0
          ),
          maxQueue: Number(
            lane.capacity || lane.maxQueueSize || lane.maximumQueueSize || 5
          ),
          estimatedWaitTime: Number(
            lane.estimatedWaitTime ||
              ((typeof lane.currentQueue === "object" &&
                lane.currentQueue?.totalVehicles) ||
                lane.assignedVehicles?.length ||
                (typeof lane.currentQueue === "number"
                  ? lane.currentQueue
                  : 0) ||
                0) * 15
          ),
          ipAddress: lane.laneIP || lane.ipAddress || "192.168.1.100",
          // Store the complete vehicle data for queue management
          assignedVehicles:
            lane.assignedVehicles || lane.currentQueue?.vehicles || [],
          createdAt: lane.createdAt,
        }));
        setAvailableLanes(normalizedLanes);
        console.log("✅ Loaded lanes:", normalizedLanes.length);
        console.log(
          "🔍 Lane details:",
          normalizedLanes.map((l) => ({
            id: l.id,
            name: l.name,
            currentQueue:
              typeof l.currentQueue === "number" ? l.currentQueue : 0,
            maxQueue: typeof l.maxQueue === "number" ? l.maxQueue : 0,
            assignedVehicles: l.assignedVehicles?.length || 0,
          }))
        );
      } else {
        console.warn("⚠️ No lanes data available");
        setAvailableLanes([]);
      }

      // Calculate assignment statistics
      const totalBookings =
        (bookingsResponse.data?.length || 0) +
        (registrationsResponse.data?.length || 0);
      const assignedCount = [
        ...(bookingsResponse.data || []),
        ...(registrationsResponse.data || []),
      ].filter((item) => item.status === "assigned").length;
      const pendingCount = [
        ...(bookingsResponse.data || []),
        ...(registrationsResponse.data || []),
      ].filter(
        (item) => item.status === "pending" || item.status === "waiting"
      ).length;

      setAssignmentStats({
        totalBookings: totalBookings,
        assignedToday: assignedCount,
        pendingAssignment: pendingCount,
        averageWaitTime: Math.round(
          (lanesResponse.data || []).reduce(
            (acc, lane) => acc + (lane.assignedVehicles?.length || 0) * 15,
            0
          ) / Math.max((lanesResponse.data || []).length, 1)
        ),
        completionRate:
          totalBookings > 0
            ? Math.round((assignedCount / totalBookings) * 100)
            : 0,
      });

      logger.log(user?.username || "Unknown", "Lane Assignment", "LOAD_DATA", {
        source: "API",
        bookingsCount: bookingsResponse.data?.length || 0,
        registrationsCount: registrationsResponse.data?.length || 0,
        lanesCount: lanesResponse.data?.length || 0,
        bookingsSuccess: bookingsResponse.success,
        registrationsSuccess: registrationsResponse.success,
        lanesSuccess: lanesResponse.success,
      });

      // Show success message only if at least one API call succeeded
      if (
        bookingsResponse.success ||
        registrationsResponse.success ||
        lanesResponse.success
      ) {
        setSnackbar({
          open: true,
          message: "Assignment data loaded successfully",
          severity: "success",
        });
      } else {
        setSnackbar({
          open: true,
          message: "Failed to load assignment data from all sources",
          severity: "warning",
        });
      }
    } catch (error) {
      console.error("💥 Failed to load assignment data:", error);
      setSnackbar({
        open: true,
        message: `Failed to load assignment data: ${error.message}`,
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAutoAssign = async () => {
    setLoading(true);
    try {
      console.log("🔄 Starting auto-assignment process...");

      // Get pending items from both bookings and registrations
      const pendingItems = [...vehicleBookings, ...registeredVehicles].filter(
        (item) => item.status === "pending" || item.status === "waiting"
      );

      const activeLanes = availableLanes.filter(
        (lane) => lane.status === "active"
      );

      console.log(
        `📋 Found ${pendingItems.length} pending items and ${activeLanes.length} active lanes`
      );

      if (pendingItems.length === 0) {
        setSnackbar({
          open: true,
          message: "No pending vehicles to assign",
          severity: "info",
        });
        return;
      }

      if (activeLanes.length === 0) {
        setSnackbar({
          open: true,
          message: "No active lanes available for assignment",
          severity: "warning",
        });
        return;
      }

      let assignedCount = 0;
      const assignmentPromises = [];

      // Advanced assignment algorithm
      for (const item of pendingItems) {
        // Find the best suitable lane
        const suitableLanes = activeLanes.filter((lane) => {
          // Lane must have capacity
          if (lane.currentQueue >= lane.maxQueue) return false;

          // Match test type (Universal lanes can handle any type)
          if (lane.testType === "Universal") return true;
          if (lane.testType === item.testType) return true;

          return false;
        });

        if (suitableLanes.length === 0) continue;

        // Sort by priority: least busy lanes first
        suitableLanes.sort((a, b) => {
          const aUtilization = a.currentQueue / a.maxQueue;
          const bUtilization = b.currentQueue / b.maxQueue;
          return aUtilization - bUtilization;
        });

        const selectedLane = suitableLanes[0];

        // Determine if this is a booking or registration
        const isBooking = vehicleBookings.some(
          (booking) => booking.id === item.id
        );

        try {
          // Create vehicle data for lane assignment
          const vehicleData = {
            id: item.id,
            vehicleRegistration: item.vehicleRegistration,
            customerName: item.customerName,
            testType: item.testType,
            priority: item.priority,
            assignedTime: new Date().toISOString(),
            type: isBooking ? "booking" : "registration",
          };

          // Create promises for both booking/registration update and lane update
          let bookingPromise;
          let lanePromise;

          if (isBooking) {
            bookingPromise = bookingService.assignBookingToLane(
              item.id,
              selectedLane.id
            );
          } else {
            bookingPromise = registrationService.assignRegistrationToLane(
              item.id,
              selectedLane.id
            );
          }

          lanePromise = laneApiService.assignVehicleToLane(
            selectedLane.id,
            vehicleData
          );

          // Add both promises to the assignment batch
          assignmentPromises.push(
            Promise.all([bookingPromise, lanePromise]).then(
              ([bookingResult, laneResult]) => {
                if (bookingResult.success && laneResult.success) {
                  return { success: true, item: item, lane: selectedLane.name };
                } else {
                  throw new Error("Failed to complete assignment");
                }
              }
            )
          );

          // Update local state immediately for better UX
          selectedLane.currentQueue += 1;
          assignedCount++;

          console.log(
            `✅ Queued assignment: ${item.vehicleRegistration} to ${selectedLane.name}`
          );
        } catch (assignError) {
          console.error(
            `❌ Failed to queue assignment for ${item.vehicleRegistration}:`,
            assignError
          );
        }
      }

      // Wait for all assignments to complete
      if (assignmentPromises.length > 0) {
        const results = await Promise.allSettled(assignmentPromises);
        const successfulAssignments = results.filter(
          (result) => result.status === "fulfilled"
        ).length;
        const failedAssignments = results.filter(
          (result) => result.status === "rejected"
        ).length;

        if (failedAssignments > 0) {
          console.warn(`⚠️ ${failedAssignments} assignments failed`);
        }

        // Reload data to get fresh state
        await loadAssignmentData();

        logger.log(
          user?.username || "Unknown",
          "Lane Assignment",
          "AUTO_ASSIGN",
          {
            assignedCount: successfulAssignments,
            failedCount: failedAssignments,
            totalPending: pendingItems.length,
          }
        );

        if (successfulAssignments > 0) {
          setSnackbar({
            open: true,
            message: `Successfully auto-assigned ${successfulAssignments} vehicles to lanes${
              failedAssignments > 0 ? ` (${failedAssignments} failed)` : ""
            }`,
            severity:
              successfulAssignments === assignmentPromises.length
                ? "success"
                : "warning",
          });
        } else {
          setSnackbar({
            open: true,
            message: "All auto-assignments failed",
            severity: "error",
          });
        }
      } else {
        setSnackbar({
          open: true,
          message: "No suitable lanes found for pending vehicles",
          severity: "warning",
        });
      }
    } catch (error) {
      console.error("💥 Auto-assignment failed:", error);
      setSnackbar({
        open: true,
        message: `Auto-assignment failed: ${error.message}`,
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleManualAssign = (booking) => {
    setSelectedBooking(booking);
    setAssignmentDialogOpen(true);
  };

  const handleAssignToLane = async (laneId) => {
    if (!selectedBooking) return;

    setLoading(true);
    try {
      console.log(
        `🔄 Manually assigning ${selectedBooking.vehicleRegistration} to lane ${laneId}`
      );

      // Determine if this is a booking or registration
      const isBooking = vehicleBookings.some(
        (booking) => booking.id === selectedBooking.id
      );

      // Create vehicle data for lane assignment
      const vehicleData = {
        id: selectedBooking.id,
        vehicleRegistration: selectedBooking.vehicleRegistration,
        customerName: selectedBooking.customerName,
        testType: selectedBooking.testType,
        priority: selectedBooking.priority,
        assignedTime: new Date().toISOString(),
        type: isBooking ? "booking" : "registration",
      };

      // Perform both updates in parallel
      let bookingPromise;
      if (isBooking) {
        bookingPromise = bookingService.assignBookingToLane(
          selectedBooking.id,
          laneId
        );
      } else {
        bookingPromise = registrationService.assignRegistrationToLane(
          selectedBooking.id,
          laneId
        );
      }

      const lanePromise = laneApiService.assignVehicleToLane(
        laneId,
        vehicleData
      );

      // Wait for both operations to complete
      const [bookingResult, laneResult] = await Promise.all([
        bookingPromise,
        lanePromise,
      ]);

      if (bookingResult.success && laneResult.success) {
        // Reload data to get fresh state
        await loadAssignmentData();

        logger.log(
          user?.username || "Unknown",
          "Lane Assignment",
          "MANUAL_ASSIGN",
          {
            itemId: selectedBooking.id,
            laneId: laneId,
            vehicleRegistration: selectedBooking.vehicleRegistration,
            itemType: isBooking ? "booking" : "registration",
          }
        );

        setSnackbar({
          open: true,
          message: `Vehicle ${selectedBooking.vehicleRegistration} assigned to lane successfully`,
          severity: "success",
        });

        setAssignmentDialogOpen(false);
        setSelectedBooking(null);
      } else {
        throw new Error(
          "Assignment failed - one or more operations unsuccessful"
        );
      }
    } catch (error) {
      console.error("💥 Manual assignment failed:", error);
      setSnackbar({
        open: true,
        message: `Failed to assign ${selectedBooking.vehicleRegistration}: ${error.message}`,
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "urgent":
        return "error";
      case "high":
        return "warning";
      case "normal":
        return "success";
      default:
        return "default";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "assigned":
        return "success";
      case "pending":
      case "waiting":
        return "warning";
      case "completed":
        return "info";
      default:
        return "default";
    }
  };

  const filteredBookings = vehicleBookings.filter((booking) => {
    const matchesSearch =
      booking.vehicleRegistration
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      booking.customerName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      filterStatus === "all" || booking.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const filteredRegistrations = registeredVehicles.filter((vehicle) => {
    const matchesSearch =
      vehicle.vehicleRegistration
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      vehicle.customerName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      filterStatus === "all" || vehicle.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <Container
      maxWidth={false}
      sx={{
        py: { xs: 2, sm: 3 },
        px: { xs: 1, sm: 2 },
        width: "100vw",
        maxWidth: "100vw",
        margin: 0,
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "stretch", sm: "center" },
          mb: { xs: 2, sm: 4 },
          gap: { xs: 2, sm: 0 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <AssignmentIcon
            sx={{
              mr: 1,
              color: "#1976d2",
              fontSize: { xs: "24px", sm: "32px" },
            }}
          />
          <Typography
            variant="h4"
            component="h1"
            sx={{
              color: "#1976d2",
              fontWeight: "bold",
              fontSize: { xs: "1.5rem", sm: "2.125rem" },
            }}
          >
            Lane Assignment Dashboard
          </Typography>
        </Box>

        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Button
            variant="contained"
            startIcon={<AutoAssignIcon />}
            onClick={handleAutoAssign}
            disabled={loading || !autoAssignEnabled}
            color="success"
            size="small"
          >
            Auto Assign
          </Button>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadAssignmentData}
            disabled={loading}
            size="small"
          >
            Refresh Data
          </Button>
        </Box>
      </Box>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ backgroundColor: "#e3f2fd", height: "100%" }}>
            <CardContent sx={{ textAlign: "center", py: 2 }}>
              <AnalyticsIcon sx={{ fontSize: 40, color: "#1976d2", mb: 1 }} />
              <Typography variant="h4" color="primary" fontWeight="bold">
                {assignmentStats.totalBookings}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Bookings
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ backgroundColor: "#e8f5e8", height: "100%" }}>
            <CardContent sx={{ textAlign: "center", py: 2 }}>
              <CheckIcon sx={{ fontSize: 40, color: "#4caf50", mb: 1 }} />
              <Typography variant="h4" color="success.main" fontWeight="bold">
                {assignmentStats.assignedToday}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Assigned Today
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ backgroundColor: "#fff3e0", height: "100%" }}>
            <CardContent sx={{ textAlign: "center", py: 2 }}>
              <ScheduleIcon sx={{ fontSize: 40, color: "#ff9800", mb: 1 }} />
              <Typography variant="h4" color="warning.main" fontWeight="bold">
                {assignmentStats.pendingAssignment}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Pending Assignment
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ backgroundColor: "#f3e5f5", height: "100%" }}>
            <CardContent sx={{ textAlign: "center", py: 2 }}>
              <TimelineIcon sx={{ fontSize: 40, color: "#9c27b0", mb: 1 }} />
              <Typography variant="h4" color="secondary.main" fontWeight="bold">
                {assignmentStats.averageWaitTime}m
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Avg Wait Time
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{ backgroundColor: "#fce4ec", height: "100%" }}>
            <CardContent sx={{ textAlign: "center", py: 2 }}>
              <SpeedIcon sx={{ fontSize: 40, color: "#e91e63", mb: 1 }} />
              <Typography variant="h4" color="error.main" fontWeight="bold">
                {assignmentStats.completionRate}%
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Completion Rate
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Search and Filter Controls */}
      <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              placeholder="Search by registration or customer name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Filter by Status</InputLabel>
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                label="Filter by Status"
              >
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="waiting">Waiting</MenuItem>
                <MenuItem value="assigned">Assigned</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={12} md={5}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Auto Assignment:
              </Typography>
              <Chip
                label={autoAssignEnabled ? "ENABLED" : "DISABLED"}
                color={autoAssignEnabled ? "success" : "error"}
                size="small"
                onClick={() => setAutoAssignEnabled(!autoAssignEnabled)}
                sx={{ cursor: "pointer" }}
              />
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Main Content Grid */}
      <Grid container spacing={3}>
        {/* Vehicle Bookings */}
        <Grid item xs={12} lg={6}>
          <Paper elevation={3} sx={{ height: "100%" }}>
            <Box
              sx={{
                p: 2,
                backgroundColor: "#f8f9fa",
                borderRadius: "4px 4px 0 0",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center" }}>
                  <ScheduleIcon sx={{ mr: 1, color: "#1976d2" }} />
                  <Typography variant="h6" color="primary" fontWeight="bold">
                    Vehicle Bookings
                  </Typography>
                </Box>
                <Badge badgeContent={filteredBookings.length} color="primary">
                  <CarIcon />
                </Badge>
              </Box>
            </Box>
            <TableContainer sx={{ maxHeight: 500 }}>
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Vehicle</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Time</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredBookings.map((booking) => (
                    <TableRow key={booking.id} hover>
                      <TableCell>
                        <Box>
                          <Typography variant="body2" fontWeight="bold">
                            {booking.vehicleRegistration}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {booking.testType}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {booking.customerName}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {booking.bookingTime}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {booking.estimatedDuration}min
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={booking.priority}
                          color={getPriorityColor(booking.priority)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={booking.status}
                          color={getStatusColor(booking.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        {booking.status === "pending" && (
                          <Tooltip title="Assign to Lane">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleManualAssign(booking)}
                            >
                              <AssignIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        {/* Registered Vehicles (Walk-ins) */}
        <Grid item xs={12} lg={6}>
          <Paper elevation={3} sx={{ height: "100%" }}>
            <Box
              sx={{
                p: 2,
                backgroundColor: "#fff3e0",
                borderRadius: "4px 4px 0 0",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center" }}>
                  <CarIcon sx={{ mr: 1, color: "#f57c00" }} />
                  <Typography
                    variant="h6"
                    color="warning.main"
                    fontWeight="bold"
                  >
                    Walk-in Registrations
                  </Typography>
                </Box>
                <Badge
                  badgeContent={filteredRegistrations.length}
                  color="warning"
                >
                  <QueueIcon />
                </Badge>
              </Box>
            </Box>
            <TableContainer sx={{ maxHeight: 500 }}>
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Vehicle</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Arrival</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredRegistrations.map((vehicle) => (
                    <TableRow key={vehicle.id} hover>
                      <TableCell>
                        <Box>
                          <Typography variant="body2" fontWeight="bold">
                            {vehicle.vehicleRegistration}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {vehicle.testType}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {vehicle.customerName}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {new Date(vehicle.arrivalTime).toLocaleTimeString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {vehicle.estimatedDuration}min
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={vehicle.priority}
                          color={getPriorityColor(vehicle.priority)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={vehicle.status}
                          color={getStatusColor(vehicle.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        {vehicle.status === "waiting" && (
                          <Tooltip title="Assign to Lane">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleManualAssign(vehicle)}
                            >
                              <AssignIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        {/* Available Lanes */}
        <Grid item xs={12}>
          <Paper elevation={3}>
            <Box
              sx={{
                p: 2,
                backgroundColor: "#e8f5e8",
                borderRadius: "4px 4px 0 0",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center" }}>
                <LaneIcon sx={{ mr: 1, color: "#4caf50" }} />
                <Typography variant="h6" color="success.main" fontWeight="bold">
                  Available Lanes
                </Typography>
              </Box>
            </Box>
            <Grid container spacing={2} sx={{ p: 2 }}>
              {availableLanes.map((lane) => (
                <Grid item xs={12} sm={6} md={4} key={lane.id}>
                  <Card
                    variant="outlined"
                    sx={{
                      height: "100%",
                      backgroundColor:
                        lane.status === "active" ? "#f9f9f9" : "#ffebee",
                    }}
                  >
                    <CardContent>
                      <Box
                        sx={{ display: "flex", alignItems: "center", mb: 2 }}
                      >
                        <Avatar
                          sx={{
                            bgcolor:
                              lane.status === "active"
                                ? "success.main"
                                : "error.main",
                            mr: 2,
                          }}
                        >
                          <LaneIcon />
                        </Avatar>
                        <Box>
                          <Typography variant="h6" fontWeight="bold">
                            {lane.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {lane.ipAddress}
                          </Typography>
                        </Box>
                      </Box>

                      <Box sx={{ mb: 2 }}>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          gutterBottom
                        >
                          Test Type: <strong>{lane.testType}</strong>
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          gutterBottom
                        >
                          Queue:{" "}
                          <strong>
                            {lane.currentQueue}/{lane.maxQueue}
                          </strong>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Est. Wait:{" "}
                          <strong>{lane.estimatedWaitTime}min</strong>
                        </Typography>
                      </Box>

                      <LinearProgress
                        variant="determinate"
                        value={(lane.currentQueue / lane.maxQueue) * 100}
                        sx={{ mb: 2 }}
                        color={
                          lane.currentQueue >= lane.maxQueue
                            ? "error"
                            : "primary"
                        }
                      />

                      <Chip
                        label={lane.status.toUpperCase()}
                        color={lane.status === "active" ? "success" : "error"}
                        size="small"
                        sx={{ fontWeight: "bold" }}
                      />
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      {/* Assignment Dialog */}
      <Dialog
        open={assignmentDialogOpen}
        onClose={() => setAssignmentDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Assign Vehicle to Lane - {selectedBooking?.vehicleRegistration}
        </DialogTitle>
        <DialogContent>
          {selectedBooking && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Customer: {selectedBooking.customerName}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Test Type: {selectedBooking.testType}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Priority: {selectedBooking.priority}
              </Typography>
            </Box>
          )}

          <Typography variant="h6" gutterBottom>
            Select Available Lane:
          </Typography>

          <Grid container spacing={2}>
            {availableLanes
              .filter(
                (lane) =>
                  lane.status === "active" && lane.currentQueue < lane.maxQueue
              )
              .map((lane) => (
                <Grid item xs={12} sm={6} key={lane.id}>
                  <Card
                    variant="outlined"
                    sx={{
                      cursor: "pointer",
                      "&:hover": { backgroundColor: "#f5f5f5" },
                    }}
                    onClick={() => handleAssignToLane(lane.id)}
                  >
                    <CardContent>
                      <Typography variant="h6">{lane.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Type: {lane.testType}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Queue: {lane.currentQueue}/{lane.maxQueue}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Wait: {lane.estimatedWaitTime}min
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignmentDialogOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>

      {/* Loading Indicator */}
      {loading && (
        <Box
          sx={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            zIndex: 9999,
          }}
        >
          <LinearProgress />
        </Box>
      )}

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Box
          sx={{
            width: "100%",
            backgroundColor:
              snackbar.severity === "success"
                ? "#4caf50"
                : snackbar.severity === "error"
                ? "#f44336"
                : snackbar.severity === "warning"
                ? "#ff9800"
                : "#2196f3",
            color: "white",
            padding: "12px 16px",
            borderRadius: "4px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 3px 5px rgba(0,0,0,0.2)",
            minWidth: "300px",
          }}
        >
          {snackbar.severity === "success" && (
            <CheckIcon sx={{ color: "white" }} />
          )}
          {snackbar.severity === "error" && (
            <ErrorIcon sx={{ color: "white" }} />
          )}
          {snackbar.severity === "warning" && (
            <WarningIcon sx={{ color: "white" }} />
          )}
          {snackbar.severity === "info" && <InfoIcon sx={{ color: "white" }} />}
          <Typography sx={{ color: "white", fontWeight: 500 }}>
            {snackbar.message}
          </Typography>
        </Box>
      </Snackbar>
    </Container>
  );
}

export default LaneAssignment;
