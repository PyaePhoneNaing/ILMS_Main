import React, { useState, useEffect } from "react";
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
  FormControlLabel,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  LinearProgress,
  List,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Chip,
  Switch,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  FolderOpen as FolderIcon,
  FileDownload as FileDownloadIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import logger from "../utils/logger";
import laneService from "../services/laneService";

function VehicleRegistration({ user }) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    plate: "",
    ownerName: "",
    make: "",
    model: "",
    year: "",
    chassisNumber: "",
    engineCapacity: "",
    powerRating: "",
    color: "",
    status: "Active",
    address: "",
    city: "",
    state: "",
    postalCode: "",
    engineNumber: "",
    countryCode: "",
    inspectionType: "Universal", // New field for inspection type
  });
  const [editingId, setEditingId] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [selectedVehicles, setSelectedVehicles] = useState([]);
  const [converting, setConverting] = useState(false);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [cgFolderPath, setCgFolderPath] = useState("");
  const [conversionResults, setConversionResults] = useState([]);
  const [lanes, setLanes] = useState([]);
  const [assigningLane, setAssigningLane] = useState(null);
  const [lanesLoading, setLanesLoading] = useState(false);
  const [autoAssignEnabled, setAutoAssignEnabled] = useState(true); // Enable auto-assignment by default

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    vehicleData: null,
    laneData: null,
    vehicleId: null,
    laneId: null,
  });

  useEffect(() => {
    // Load vehicle data from localStorage or JSON file
    console.log("Attempting to load vehicle data...");

    const loadData = async () => {
      try {
        // First try to load from localStorage
        const savedVehicles = localStorage.getItem("app_vehicles");
        if (savedVehicles) {
          console.log("Loading vehicles from localStorage...");
          setVehicles(JSON.parse(savedVehicles));
          setLoading(false);
          return;
        }

        // If no localStorage data, try to load from JSON file
        const paths = [
          "/all_vehicles.json",
          "./all_vehicles.json",
          "../all_vehicles.json",
          "../../all_vehicles.json",
        ];

        let data = null;
        let response = null;

        for (const path of paths) {
          try {
            console.log(`Trying to load from: ${path}`);
            response = await fetch(path);
            if (response.ok) {
              data = await response.json();
              console.log(`Successfully loaded from: ${path}`);
              break;
            }
          } catch (error) {
            console.log(`Failed to load from ${path}:`, error.message);
            continue;
          }
        }

        if (!data) {
          throw new Error("Could not load vehicle data from any path");
        }

        console.log("Loaded vehicle data:", data);

        // Transform the data to match our form fields
        const transformedData = data.map((vehicle, index) => ({
          id: vehicle.file_name || `vehicle_${index}`,
          plate: vehicle.formatted_data?.Registration_Number || "",
          ownerName: vehicle.formatted_data?.Owner_Name || "",
          make: vehicle.formatted_data?.Make || "",
          model: vehicle.formatted_data?.Model || "",
          year: vehicle.formatted_data?.Registration_Year || "",
          chassisNumber: vehicle.formatted_data?.Chassis_Number || "",
          engineCapacity: vehicle.formatted_data?.Engine_Capacity || "",
          powerRating: vehicle.formatted_data?.Power_Rating || "",
          color: vehicle.formatted_data?.Color_Code || "",
          status:
            vehicle.formatted_data?.Status === "1" ? "Active" : "Inactive",
          address: vehicle.formatted_data?.Address_Line1 || "",
          city: vehicle.formatted_data?.City || "",
          state: vehicle.formatted_data?.State || "",
          postalCode: vehicle.formatted_data?.Postal_Code || "",
          engineNumber: vehicle.formatted_data?.Engine_Number || "",
          countryCode: vehicle.formatted_data?.Country_Code || "",
          lastUpdated: vehicle.formatted_data?.Registration_Date || "",
          fileName: vehicle.file_name || "",
        }));

        console.log("Transformed data:", transformedData);
        setVehicles(transformedData);
        // Save to localStorage for future use
        localStorage.setItem("app_vehicles", JSON.stringify(transformedData));
        setLoading(false);
      } catch (error) {
        console.error("Error loading vehicle data:", error);

        // Fallback: Use sample data if fetch fails
        console.log("Using fallback sample data...");
        const sampleData = [
          {
            id: "demo_001",
            plate: "WMA8285",
            ownerName: "NORAZUAN CHE NASEN",
            make: "HYUNDAI",
            model: "SONATA",
            year: "201000",
            chassisNumber: "KMHSF11KPGU133523",
            engineCapacity: "0",
            powerRating: "0",
            color: "240211123",
            status: "Active",
            address: "KG CHASI",
            city: "PASIR MAS",
            state: "PL",
            postalCode: "17050",
            engineNumber: "R5544",
            countryCode: "ES",
            lastUpdated: "20100530",
            fileName: "204200000123",
          },
          {
            id: "demo_002",
            plate: "WDK622",
            ownerName: "THE WALK TRADING SDN. BHD.",
            make: "",
            model: "",
            year: "",
            chassisNumber: "LH80-0063086",
            engineCapacity: "",
            powerRating: "",
            color: "",
            status: "Active",
            address: "",
            city: "",
            state: "",
            postalCode: "",
            engineNumber: "",
            countryCode: "",
            lastUpdated: "2011-09-30 08:45:04.663865",
            fileName: "240300983371",
          },
        ];

        setVehicles(sampleData);
        // Save sample data to localStorage
        localStorage.setItem("app_vehicles", JSON.stringify(sampleData));
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Function to load lanes from backend API
  const loadLanes = async () => {
    setLanesLoading(true);
    console.log("🚀 Starting to load lanes...");

    try {
      // First try to load from backend
      console.log(
        "📡 Attempting to fetch from http://localhost:3000/api/lanes"
      );
      const response = await fetch("http://localhost:3000/api/lanes", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        mode: "cors",
      });

      console.log("📡 Response status:", response.status);
      console.log("📡 Response ok:", response.ok);

      if (response.ok) {
        const lanesData = await response.json();
        console.log("✅ Loaded lanes from backend:", lanesData);
        console.log("✅ Total lanes received:", lanesData.length);

        // Add detailed logging for each lane's structure
        lanesData.forEach((lane, index) => {
          console.log(`🏁 Lane ${index + 1} (${lane.laneName || lane.name}):`, {
            id: lane.id || lane._id,
            name: lane.laneName || lane.name,
            status: lane.status,
            testType: lane.testType || lane.vehicleType,
            assignedVehicles: lane.assignedVehicles,
            vehicleCount: lane.assignedVehicles?.length || 0,
            rawLaneData: lane,
          });
        });

        // Only show active lanes for assignment (case-insensitive)
        const activeLanes = lanesData.filter(
          (lane) => lane.status && lane.status.toLowerCase() === "active"
        );
        console.log("✅ Active lanes found:", activeLanes.length);
        console.log("✅ Active lanes data:", activeLanes);

        // Normalize lane data structure to ensure consistent field names
        const normalizedLanes = activeLanes.map((lane) => ({
          id: lane.id || lane._id,
          laneName: lane.laneName || lane.name,
          laneIP: lane.laneIP || lane.ipAddress || lane.ip,
          status: lane.status,
          testType: lane.testType || lane.vehicleType,
          maxQueueSize: lane.maxQueueSize || lane.maximumQueueSize,
          assignedVehicles:
            lane.assignedVehicles || lane.vehicles || lane.queue || [],
          vehicleLimit: lane.vehicleLimit || lane.maxVehicles || 5,
          // Keep original data for debugging
          _original: lane,
        }));

        console.log("🔄 Normalized lanes:", normalizedLanes);
        console.log(
          "🔄 Assigned vehicles per lane:",
          normalizedLanes.map((l) => ({
            name: l.laneName,
            count: l.assignedVehicles.length,
            vehicles: l.assignedVehicles,
          }))
        );

        setLanes(normalizedLanes);
        setSnackbar({
          open: true,
          message: `Loaded ${activeLanes.length} active lanes from server`,
          severity: "success",
        });
        setLanesLoading(false);
        return;
      } else {
        console.log(
          "❌ Backend response not ok:",
          response.status,
          response.statusText
        );
      }
    } catch (error) {
      console.log("❌ Failed to load lanes from backend:", error);
      console.log("❌ Error details:", error.message);
    }

    // Fallback to localStorage if backend fails
    const savedLanes = localStorage.getItem("app_lanes");
    if (savedLanes) {
      const lanesData = JSON.parse(savedLanes);
      console.log("Loaded lanes from localStorage:", lanesData);
      // Only show active lanes for assignment (case-insensitive)
      const activeLanes = lanesData.filter(
        (lane) => lane.status && lane.status.toLowerCase() === "active"
      );
      setLanes(activeLanes);
      setSnackbar({
        open: true,
        message: `Loaded ${activeLanes.length} lanes from local storage`,
        severity: "info",
      });
    } else {
      setSnackbar({
        open: true,
        message:
          "No lanes found. Please create lanes in Lane Management first.",
        severity: "warning",
      });
    }
    setLanesLoading(false);
  };

  // Load lanes for assignment from backend API
  useEffect(() => {
    loadLanes();
  }, []);

  // Auto-save lane data whenever lanes change
  useEffect(() => {
    if (lanes.length > 0) {
      const allLanes = JSON.parse(localStorage.getItem("app_lanes") || "[]");
      const updatedAllLanes = allLanes.map((lane) => {
        const activeLane = lanes.find((l) => l.id === lane.id);
        return activeLane
          ? { ...lane, assignedVehicles: activeLane.assignedVehicles || [] }
          : lane;
      });

      localStorage.setItem("app_lanes", JSON.stringify(updatedAllLanes));
      console.log("Lane data auto-saved:", updatedAllLanes);
    }
  }, [lanes]);

  const handleInputChange = (field, value) => {
    console.log(`🔧 Form field changed: ${field} = ${value}`);
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Automatic lane assignment logic with 3/2/2 rule
  const findAvailableLane = (inspectionType) => {
    console.log(
      `🎯 Finding available lane for inspection type: ${inspectionType}`
    );
    console.log(`🎯 Available lanes:`, lanes);

    // Debug: Show all lanes and their test types
    console.log(`🎯 All lanes overview:`);
    lanes.forEach((lane, index) => {
      console.log(
        `  ${index + 1}. ${lane.laneName}: testType="${
          lane.testType
        }", status="${lane.status}", vehicles=${
          lane.assignedVehicles?.length || 0
        }/${lane.maxQueueSize}`
      );
    });

    // Filter lanes by inspection type and status
    const compatibleLanes = lanes.filter((lane) => {
      const isActive = lane.status && lane.status.toLowerCase() === "active";
      const isCompatible =
        lane.testType === inspectionType || lane.testType === "Universal";
      const hasCapacity =
        (lane.assignedVehicles?.length || 0) < (lane.maxQueueSize || 10);

      console.log(
        `🎯 Lane ${
          lane.laneName
        }: active=${isActive}, compatible=${isCompatible}, hasCapacity=${hasCapacity}, testType=${
          lane.testType
        }, currentVehicles=${
          lane.assignedVehicles?.length || 0
        }, maxQueueSize=${lane.maxQueueSize}`
      );
      return isActive && isCompatible && hasCapacity;
    });

    console.log(`🎯 Compatible lanes:`, compatibleLanes);

    if (compatibleLanes.length === 0) {
      console.log(`🎯 No compatible lanes found for ${inspectionType}`);
      return null;
    }

    // Apply updated rule: All inspection types max 3 vehicles per lane (or lane capacity, whichever is lower)
    const ruleLimit = 3; // All types now have max 3 vehicles per lane

    // Find lane with least vehicles that's under the rule limit
    console.log(
      `🎯 Rule limit for all inspection types: ${ruleLimit} vehicles per lane`
    );
    console.log(
      `🎯 This will be limited by each lane's maxQueueSize if smaller`
    );

    // Find lane with least vehicles that's under the rule limit
    const availableLanes = compatibleLanes.filter((lane) => {
      const currentCount = lane.assignedVehicles?.length || 0;
      const laneCapacity = lane.maxQueueSize || 10;
      const effectiveLimit = Math.min(ruleLimit, laneCapacity); // Use smaller of rule limit or lane capacity
      const underLimit = currentCount < effectiveLimit;

      console.log(
        `🎯 Lane ${lane.laneName}: current=${currentCount}, ruleLimit=${ruleLimit}, laneCapacity=${laneCapacity}, effectiveLimit=${effectiveLimit}, underLimit=${underLimit}`
      );
      return underLimit;
    });

    console.log(`🎯 Available lanes under rule limit:`, availableLanes);

    if (availableLanes.length === 0) {
      console.log(
        `🎯 All compatible lanes are at capacity for ${inspectionType}`
      );

      // Show detailed capacity information
      console.log(`🎯 Lane capacity summary for ${inspectionType}:`);
      compatibleLanes.forEach((lane) => {
        const currentCount = lane.assignedVehicles?.length || 0;
        const laneCapacity = lane.maxQueueSize || 10;
        const effectiveLimit = Math.min(ruleLimit, laneCapacity);
        console.log(
          `  - ${
            lane.laneName
          }: ${currentCount}/${effectiveLimit} vehicles (rule: ${ruleLimit}, capacity: ${laneCapacity}) - ${
            currentCount >= effectiveLimit ? "FULL" : "AVAILABLE"
          })`
        );
      });

      return null;
    }

    // Sort by current vehicle count (ascending) to get the lane with least vehicles
    availableLanes.sort((a, b) => {
      const aCount = a.assignedVehicles?.length || 0;
      const bCount = b.assignedVehicles?.length || 0;
      return aCount - bCount;
    });

    const selectedLane = availableLanes[0];
    console.log(
      `🎯 Selected lane: ${selectedLane.laneName} with ${
        selectedLane.assignedVehicles?.length || 0
      } vehicles`
    );

    return selectedLane;
  };

  // Auto-assign vehicle to lane based on inspection type
  const autoAssignVehicleToLane = async (vehicle) => {
    if (!autoAssignEnabled) {
      console.log("🎯 Auto-assignment is disabled");
      return false;
    }

    const availableLane = findAvailableLane(vehicle.inspectionType);

    if (!availableLane) {
      setSnackbar({
        open: true,
        message: `No available lanes for ${vehicle.inspectionType} inspection type. All compatible lanes are at capacity (max 3 vehicles per lane or lane capacity limit). Please assign manually or create more lanes.`,
        severity: "warning",
      });
      return false;
    }

    try {
      console.log(
        `🎯 Auto-assigning vehicle ${vehicle.plate} to lane ${availableLane.laneName}`
      );

      // Enhanced vehicle data with queue information
      const enhancedVehicleData = {
        ...vehicle,
        assignedTime: new Date().toISOString(),
        queuePosition: (availableLane.assignedVehicles?.length || 0) + 1,
        status: "waiting",
      };

      const assignmentData = {
        vehicleId: vehicle.id,
        vehicleData: enhancedVehicleData,
      };

      // Try server assignment first
      try {
        const response = await laneService.assignVehicle(
          availableLane.id,
          assignmentData
        );
        console.log("🎯 Server auto-assignment response:", response);

        // Add detailed logging to understand server response
        console.log("🎯 Server response structure:", {
          message: response.message,
          lane: response.lane,
          assignedVehicles: response.lane?.assignedVehicles,
          vehicleCount: response.lane?.assignedVehicles?.length || 0,
        });

        await loadLanes(); // Reload lanes to get updated data
      } catch (serverError) {
        console.error("🎯 Server assignment failed:", serverError);
        throw serverError; // Re-throw to be handled by outer catch
      }

      // Log the assignment
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "AUTO_ASSIGN_TO_LANE",
        {
          vehicleId: vehicle.id,
          vehiclePlate: vehicle.plate,
          inspectionType: vehicle.inspectionType,
          laneId: availableLane.id,
          laneName: availableLane.laneName,
          assignedBy: user?.username,
          queuePosition: enhancedVehicleData.queuePosition,
          rule: "max 3 vehicles per lane automatic assignment",
        }
      );

      setSnackbar({
        open: true,
        message: `Vehicle ${vehicle.plate} automatically assigned to ${availableLane.laneName} (${vehicle.inspectionType} inspection). Queue position: ${enhancedVehicleData.queuePosition}`,
        severity: "success",
      });

      return true;
    } catch (error) {
      console.error("🎯 Auto-assignment failed:", error);
      setSnackbar({
        open: true,
        message: `Auto-assignment failed for ${vehicle.plate}: ${error.message}. Please assign manually.`,
        severity: "error",
      });
      return false;
    }
  };

  // Save vehicles to localStorage
  const saveVehicles = (updatedVehicles) => {
    localStorage.setItem("app_vehicles", JSON.stringify(updatedVehicles));
    console.log("Vehicles saved to localStorage");
  };

  // Check if data has been modified
  const isDataModified = () => {
    return localStorage.getItem("app_vehicles") !== null;
  };

  // Check if backup exists
  const hasBackup = () => {
    return localStorage.getItem("app_vehicles_backup") !== null;
  };

  // Restore from backup
  const restoreBackup = () => {
    const backupData = localStorage.getItem("app_vehicles_backup");
    if (backupData) {
      try {
        const backup = JSON.parse(backupData);
        setVehicles(backup.vehicles);
        localStorage.setItem("app_vehicles", JSON.stringify(backup.vehicles));

        setSnackbar({
          open: true,
          message: `Restored backup from ${new Date(
            backup.timestamp
          ).toLocaleString()}`,
          severity: "success",
        });

        // Log restore action
        logger.log(
          user?.username || "Unknown",
          "Vehicle Registration",
          "RESTORE_BACKUP",
          {
            backupTimestamp: backup.timestamp,
            backupUser: backup.user,
            restoredBy: user?.username,
            vehicleCount: backup.vehicles.length,
          }
        );
      } catch (error) {
        console.error("Error restoring backup:", error);
        setSnackbar({
          open: true,
          message: "Error restoring backup.",
          severity: "error",
        });
      }
    }
  };

  // Reset vehicles to original data
  const resetVehicles = async () => {
    // Show confirmation dialog
    if (
      window.confirm(
        "Are you sure you want to reset all vehicle data to the original state? This will remove all changes and reload from the original JSON file.\n\nCurrent data will be backed up before reset."
      )
    ) {
      // Create backup of current data
      const backupData = {
        timestamp: new Date().toISOString(),
        vehicles: vehicles,
        user: user?.username || "Unknown",
      };

      // Store backup in localStorage
      localStorage.setItem("app_vehicles_backup", JSON.stringify(backupData));

      console.log("Backup created before reset:", backupData);
      setLoading(true);

      // Log the reset action
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "RESET_TO_ORIGINAL",
        {
          resetBy: user?.username,
          previousVehicleCount: vehicles.length,
        }
      );

      try {
        // Remove from localStorage
        localStorage.removeItem("app_vehicles");

        // Try to reload from JSON file
        const paths = [
          "/all_vehicles.json",
          "./all_vehicles.json",
          "../all_vehicles.json",
          "../../all_vehicles.json",
        ];

        let data = null;

        for (const path of paths) {
          try {
            console.log(`Trying to load from: ${path}`);
            const response = await fetch(path);
            if (response.ok) {
              data = await response.json();
              console.log(`Successfully loaded from: ${path}`);
              break;
            }
          } catch (error) {
            console.log(`Failed to load from ${path}:`, error.message);
            continue;
          }
        }

        if (data) {
          // Transform the data to match our form fields
          const transformedData = data.map((vehicle, index) => ({
            id: vehicle.file_name || `vehicle_${index}`,
            plate: vehicle.formatted_data?.Registration_Number || "",
            ownerName: vehicle.formatted_data?.Owner_Name || "",
            make: vehicle.formatted_data?.Make || "",
            model: vehicle.formatted_data?.Model || "",
            year: vehicle.formatted_data?.Registration_Year || "",
            chassisNumber: vehicle.formatted_data?.Chassis_Number || "",
            engineCapacity: vehicle.formatted_data?.Engine_Capacity || "",
            powerRating: vehicle.formatted_data?.Power_Rating || "",
            color: vehicle.formatted_data?.Color_Code || "",
            status:
              vehicle.formatted_data?.Status === "1" ? "Active" : "Inactive",
            address: vehicle.formatted_data?.Address_Line1 || "",
            city: vehicle.formatted_data?.City || "",
            state: vehicle.formatted_data?.State || "",
            postalCode: vehicle.formatted_data?.Postal_Code || "",
            engineNumber: vehicle.formatted_data?.Engine_Number || "",
            countryCode: vehicle.formatted_data?.Country_Code || "",
            lastUpdated: vehicle.formatted_data?.Registration_Date || "",
            fileName: vehicle.file_name || "",
            inspectionType: "Universal", // Default inspection type for existing vehicles
          }));

          setVehicles(transformedData);
          // Save to localStorage for future use
          localStorage.setItem("app_vehicles", JSON.stringify(transformedData));

          setSnackbar({
            open: true,
            message: `Successfully reset to original data! Loaded ${transformedData.length} vehicles.`,
            severity: "success",
          });
        } else {
          // Fallback to sample data
          const sampleData = [
            {
              id: "demo_001",
              plate: "WMA8285",
              ownerName: "NORAZUAN CHE NASEN",
              make: "HYUNDAI",
              model: "SONATA",
              year: "201000",
              chassisNumber: "KMHSF11KPGU133523",
              engineCapacity: "0",
              powerRating: "0",
              color: "240211123",
              status: "Active",
              address: "KG CHASI",
              city: "PASIR MAS",
              state: "PL",
              postalCode: "17050",
              engineNumber: "R5544",
              countryCode: "ES",
              lastUpdated: "20100530",
              fileName: "204200000123",
              inspectionType: "Light",
            },
            {
              id: "demo_002",
              plate: "WDK622",
              ownerName: "THE WALK TRADING SDN. BHD.",
              make: "",
              model: "",
              year: "",
              chassisNumber: "LH80-0063086",
              engineCapacity: "",
              powerRating: "",
              color: "",
              status: "Active",
              address: "",
              city: "",
              state: "",
              postalCode: "",
              engineNumber: "",
              countryCode: "",
              lastUpdated: "2011-09-30 08:45:04.663865",
              fileName: "240300983371",
              inspectionType: "Heavy",
            },
          ];

          setVehicles(sampleData);
          localStorage.setItem("app_vehicles", JSON.stringify(sampleData));

          setSnackbar({
            open: true,
            message: "Reset to sample data (original file not found).",
            severity: "warning",
          });
        }
      } catch (error) {
        console.error("Error during reset:", error);
        setSnackbar({
          open: true,
          message: "Error resetting data. Please try again.",
          severity: "error",
        });
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingId) {
      // Update existing vehicle
      const updatedVehicles = vehicles.map((v) =>
        v.id === editingId ? { ...formData, id: editingId } : v
      );
      setVehicles(updatedVehicles);
      saveVehicles(updatedVehicles);

      setSnackbar({
        open: true,
        message: "Vehicle updated successfully!",
        severity: "success",
      });

      // Log the update action
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "UPDATE_VEHICLE",
        {
          vehicleId: editingId,
          plate: formData.plate,
          ownerName: formData.ownerName,
          make: formData.make,
          model: formData.model,
        }
      );

      setEditingId(null);
    } else {
      // Add new vehicle
      const newVehicle = {
        ...formData,
        id: Date.now(), // Simple ID generation
      };
      const updatedVehicles = [...vehicles, newVehicle];
      setVehicles(updatedVehicles);
      saveVehicles(updatedVehicles);

      setSnackbar({
        open: true,
        message: "Vehicle registered successfully!",
        severity: "success",
      });

      // Log the registration action
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "REGISTER_VEHICLE",
        {
          vehicleId: newVehicle.id,
          plate: formData.plate,
          ownerName: formData.ownerName,
          make: formData.make,
          model: formData.model,
          inspectionType: formData.inspectionType,
        }
      );

      // Attempt automatic lane assignment for new vehicle
      if (autoAssignEnabled) {
        console.log(
          `🎯 Attempting auto-assignment for new vehicle: ${newVehicle.plate} (${newVehicle.inspectionType})`
        );
        setTimeout(() => {
          autoAssignVehicleToLane(newVehicle);
        }, 1000); // Small delay to ensure lanes are loaded
      }
    }

    setFormData({
      plate: "",
      ownerName: "",
      make: "",
      model: "",
      year: "",
      chassisNumber: "",
      engineCapacity: "",
      powerRating: "",
      color: "",
      status: "Active",
      address: "",
      city: "",
      state: "",
      postalCode: "",
      engineNumber: "",
      countryCode: "",
      inspectionType: "Universal", // Reset inspection type to default
    });
  };

  const handleEdit = (vehicle) => {
    setFormData(vehicle);
    setEditingId(vehicle.id);
  };

  const handleDelete = (id) => {
    const vehicleToDelete = vehicles.find((v) => v.id === id);
    const updatedVehicles = vehicles.filter((v) => v.id !== id);
    setVehicles(updatedVehicles);
    saveVehicles(updatedVehicles);

    setSnackbar({
      open: true,
      message: "Vehicle deleted successfully!",
      severity: "success",
    });

    // Log the delete action
    if (vehicleToDelete) {
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "DELETE_VEHICLE",
        {
          vehicleId: id,
          plate: vehicleToDelete.plate,
          ownerName: vehicleToDelete.ownerName,
          make: vehicleToDelete.make,
          model: vehicleToDelete.model,
        }
      );
    }
  };

  const handleAssignToLane = (vehicleId, laneId) => {
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    const lane = lanes.find((l) => l.id === laneId);

    if (!vehicle || !lane) return;

    // Check if lane has capacity
    const laneVehicles = lane.assignedVehicles || [];
    if (laneVehicles.length >= parseInt(lane.vehicleLimit)) {
      setSnackbar({
        open: true,
        message: `Lane ${lane.laneName} is at full capacity!`,
        severity: "error",
      });
      return;
    }

    // Check if vehicle is already assigned to another lane
    const allLanes = JSON.parse(localStorage.getItem("app_lanes") || "[]");
    const vehicleAlreadyAssigned = allLanes.some(
      (l) =>
        l.assignedVehicles && l.assignedVehicles.some((v) => v.id === vehicleId)
    );

    if (vehicleAlreadyAssigned) {
      setSnackbar({
        open: true,
        message: `Vehicle ${vehicle.plate} is already assigned to another lane!`,
        severity: "error",
      });
      return;
    }

    // Show confirmation dialog
    setConfirmDialog({
      open: true,
      vehicleData: vehicle,
      laneData: lane,
      vehicleId: vehicleId,
      laneId: laneId,
    });
  };

  const handleConfirmAssignment = async () => {
    const {
      vehicleId,
      laneId,
      vehicleData: vehicle,
      laneData: lane,
    } = confirmDialog;

    try {
      // First, try to assign via server API
      console.log("🚗 Assigning vehicle to lane via server API...");
      // Enhanced vehicle data with queue information
      const enhancedVehicleData = {
        ...vehicle,
        assignedTime: new Date().toISOString(),
        queuePosition: (lane.assignedVehicles?.length || 0) + 1,
        status: "waiting",
      };

      const assignmentData = {
        vehicleId: vehicleId,
        vehicleData: enhancedVehicleData,
      };

      const response = await laneService.assignVehicle(laneId, assignmentData);
      console.log("🚗 Server assignment response:", response);

      // If server assignment successful, reload lanes to get updated data
      await loadLanes();

      // Log the assignment
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "ASSIGN_TO_LANE",
        {
          vehicleId: vehicleId,
          vehiclePlate: vehicle.plate,
          laneId: laneId,
          laneName: lane.laneName,
          assignedBy: user?.username,
          method: "server_api",
          assignedTime: enhancedVehicleData.assignedTime,
          queuePosition: enhancedVehicleData.queuePosition,
        }
      );

      setSnackbar({
        open: true,
        message: `Vehicle ${vehicle.plate} assigned to ${lane.laneName} successfully! Queue position: ${enhancedVehicleData.queuePosition}`,
        severity: "success",
      });
    } catch (error) {
      console.error(
        "❌ Server assignment failed, falling back to local:",
        error
      );

      // Fallback to local assignment if server fails
      const allLanes = JSON.parse(localStorage.getItem("app_lanes") || "[]");
      const enhancedVehicleDataLocal = {
        ...vehicle,
        assignedTime: new Date().toISOString(),
        queuePosition: (lane.assignedVehicles?.length || 0) + 1,
        status: "waiting",
      };

      const updatedLanes = allLanes.map((l) => {
        if (l.id === laneId) {
          return {
            ...l,
            assignedVehicles: [
              ...(l.assignedVehicles || []),
              enhancedVehicleDataLocal,
            ],
          };
        }
        return l;
      });

      // Auto-save lane data immediately
      localStorage.setItem("app_lanes", JSON.stringify(updatedLanes));
      console.log("Lane data auto-saved after local assignment:", updatedLanes);

      // Update local lanes state
      setLanes(updatedLanes.filter((lane) => lane.status === "active"));

      // Log the assignment
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "ASSIGN_TO_LANE",
        {
          vehicleId: vehicleId,
          vehiclePlate: vehicle.plate,
          laneId: laneId,
          laneName: lane.laneName,
          assignedBy: user?.username,
          method: "local_fallback",
          error: error.message,
          assignedTime: enhancedVehicleDataLocal.assignedTime,
          queuePosition: enhancedVehicleDataLocal.queuePosition,
        }
      );

      setSnackbar({
        open: true,
        message: `Vehicle ${vehicle.plate} assigned to ${lane.laneName} successfully! Queue position: ${enhancedVehicleDataLocal.queuePosition} (Local fallback)`,
        severity: "warning",
      });
    }

    // Close confirmation dialog
    setConfirmDialog({
      open: false,
      vehicleData: null,
      laneData: null,
      vehicleId: null,
      laneId: null,
    });
  };

  const handleUnassignFromLane = async (vehicleId, laneId) => {
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    const lane = lanes.find((l) => l.id === laneId);

    if (!vehicle || !lane) return;

    try {
      // First, try to unassign via server API
      console.log("🚗 Unassigning vehicle from lane via server API...");
      const response = await laneService.removeVehicle(laneId, vehicleId);
      console.log("🚗 Server unassignment response:", response);

      // If server unassignment successful, reload lanes to get updated data
      await loadLanes();

      // Log the unassignment
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "UNASSIGN_FROM_LANE",
        {
          vehicleId: vehicleId,
          vehiclePlate: vehicle.plate,
          laneId: laneId,
          laneName: lane.laneName,
          unassignedBy: user?.username,
          method: "server_api",
        }
      );

      setSnackbar({
        open: true,
        message: `Vehicle ${vehicle.plate} removed from ${lane.laneName}!`,
        severity: "success",
      });
    } catch (error) {
      console.error(
        "❌ Server unassignment failed, falling back to local:",
        error
      );

      // Fallback to local unassignment if server fails
      const allLanes = JSON.parse(localStorage.getItem("app_lanes") || "[]");
      const updatedLanes = allLanes.map((l) => {
        if (l.id === laneId) {
          return {
            ...l,
            assignedVehicles: (l.assignedVehicles || []).filter(
              (v) => v.id !== vehicleId
            ),
          };
        }
        return l;
      });

      // Auto-save lane data immediately
      localStorage.setItem("app_lanes", JSON.stringify(updatedLanes));
      console.log(
        "Lane data auto-saved after local unassignment:",
        updatedLanes
      );

      // Update local lanes state
      setLanes(updatedLanes.filter((lane) => lane.status === "active"));

      // Log the unassignment
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "UNASSIGN_FROM_LANE",
        {
          vehicleId: vehicleId,
          vehiclePlate: vehicle.plate,
          laneId: laneId,
          laneName: lane.laneName,
          unassignedBy: user?.username,
          method: "local_fallback",
          error: error.message,
        }
      );

      setSnackbar({
        open: true,
        message: `Vehicle ${vehicle.plate} removed from ${lane.laneName}! (Local fallback)`,
        severity: "warning",
      });
    }
  };

  const getVehicleLaneAssignment = (vehicleId) => {
    const allLanes = JSON.parse(localStorage.getItem("app_lanes") || "[]");
    for (const lane of allLanes) {
      if (
        lane.assignedVehicles &&
        lane.assignedVehicles.some((v) => v.id === vehicleId)
      ) {
        return lane;
      }
    }
    return null;
  };

  // CRC computation function based on the formula from the image
  const computeCRC = (message) => {
    let crc = 0;
    let multiplier = 1;

    for (let i = 0; i < message.length; i++) {
      const asciiValue = message.charCodeAt(i);
      crc += asciiValue * multiplier;

      multiplier++;
      if (multiplier > 5) {
        multiplier = 1;
      }
    }

    return crc;
  };

  // Convert vehicle data to CG format
  const convertToCGFormat = (vehicle) => {
    const cgData = {
      cartegrise: {},
      crc: {},
    };

    // Map vehicle data to CG format
    if (vehicle.plate) cgData.cartegrise["0200"] = vehicle.plate;
    if (vehicle.year) cgData.cartegrise["0201"] = vehicle.year;
    if (vehicle.chassisNumber)
      cgData.cartegrise["0202"] = vehicle.chassisNumber;
    if (vehicle.lastUpdated) cgData.cartegrise["0203"] = vehicle.lastUpdated;
    if (vehicle.countryCode) cgData.cartegrise["0204"] = vehicle.countryCode;
    if (vehicle.engineCapacity)
      cgData.cartegrise["0205"] = vehicle.engineCapacity;
    if (vehicle.powerRating) cgData.cartegrise["0206"] = vehicle.powerRating;
    if (vehicle.ownerName) cgData.cartegrise["0207"] = vehicle.ownerName;
    if (vehicle.address) cgData.cartegrise["0208"] = vehicle.address;
    if (vehicle.city) cgData.cartegrise["0209"] = vehicle.city;
    if (vehicle.postalCode) cgData.cartegrise["0210"] = vehicle.postalCode;
    if (vehicle.city) cgData.cartegrise["0211"] = vehicle.city;
    if (vehicle.state) cgData.cartegrise["0212"] = vehicle.state;
    if (vehicle.make) cgData.cartegrise["0213"] = vehicle.make;
    if (vehicle.model) cgData.cartegrise["0214"] = vehicle.model;
    if (vehicle.engineNumber) cgData.cartegrise["0215"] = vehicle.engineNumber;
    if (vehicle.color) cgData.cartegrise["0216"] = vehicle.color;

    // Status is always 1 for active vehicles
    cgData.cartegrise["7000"] = vehicle.status === "Active" ? "1" : "0";

    // Compute CRC for each field
    Object.keys(cgData.cartegrise).forEach((key) => {
      const value = cgData.cartegrise[key];
      if (value) {
        cgData.crc[key] = computeCRC(value.toString());
      }
    });

    return cgData;
  };

  // Generate CG file content
  const generateCGContent = (vehicle) => {
    const cgData = convertToCGFormat(vehicle);

    let content = "[CARTEGRISE]\n";

    // Add cartegrise data
    Object.keys(cgData.cartegrise).forEach((key) => {
      content += `${key}=${cgData.cartegrise[key]}\n`;
    });

    content += "[CRC]\n";

    // Add CRC data
    Object.keys(cgData.crc).forEach((key) => {
      content += `${key}=${cgData.crc[key]}\n`;
    });

    return content;
  };

  // Select CG folder path
  const selectCGFolder = async () => {
    try {
      // Use Electron's dialog to select folder
      const result = await window.electronAPI.selectDirectory();
      if (result) {
        setCgFolderPath(result);
        setSnackbar({
          open: true,
          message: `CG folder selected: ${result}`,
          severity: "success",
        });

        // Log folder selection
        logger.log(
          user?.username || "Unknown",
          "Vehicle Registration",
          "SELECT_CG_FOLDER",
          {
            folderPath: result,
          }
        );
      }
    } catch (error) {
      console.error("Error selecting folder:", error);
      setSnackbar({
        open: true,
        message: "Error selecting folder",
        severity: "error",
      });

      // Log error
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "SELECT_CG_FOLDER_ERROR",
        {
          error: error.message,
        }
      );
    }
  };

  // Convert selected vehicles to CG files
  const convertVehicles = async () => {
    if (selectedVehicles.length === 0) {
      setSnackbar({
        open: true,
        message: "Please select vehicles to convert",
        severity: "warning",
      });

      // Log warning
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "CONVERT_VEHICLES_WARNING",
        {
          message: "No vehicles selected for conversion",
        }
      );
      return;
    }

    if (!cgFolderPath) {
      setSnackbar({
        open: true,
        message: "Please select a CG folder path",
        severity: "warning",
      });

      // Log warning
      logger.log(
        user?.username || "Unknown",
        "Vehicle Registration",
        "CONVERT_VEHICLES_WARNING",
        {
          message: "No CG folder selected",
        }
      );
      return;
    }

    setConverting(true);
    setConversionProgress(0);
    setConversionResults([]);

    // Log conversion start
    logger.log(
      user?.username || "Unknown",
      "Vehicle Registration",
      "START_CG_CONVERSION",
      {
        vehicleCount: selectedVehicles.length,
        folderPath: cgFolderPath,
        vehicles: selectedVehicles.map((v) => ({ id: v.id, plate: v.plate })),
      }
    );

    const results = [];
    const totalVehicles = selectedVehicles.length;

    for (let i = 0; i < selectedVehicles.length; i++) {
      const vehicle = selectedVehicles[i];

      try {
        const cgContent = generateCGContent(vehicle);
        const fileName = `${vehicle.fileName || vehicle.plate}.cg`;
        const filePath = `${cgFolderPath}/${fileName}`;

        // Write file using Electron's file system
        await window.electronAPI.writeFile(filePath, cgContent);

        results.push({
          vehicle: vehicle,
          fileName: fileName,
          status: "success",
          message: `Successfully converted ${vehicle.plate}`,
        });

        // Log successful conversion
        logger.log(
          user?.username || "Unknown",
          "Vehicle Registration",
          "CONVERT_VEHICLE_SUCCESS",
          {
            vehicleId: vehicle.id,
            plate: vehicle.plate,
            fileName: fileName,
            filePath: filePath,
          }
        );
      } catch (error) {
        results.push({
          vehicle: vehicle,
          fileName: `${vehicle.fileName || vehicle.plate}.cg`,
          status: "error",
          message: `Error converting ${vehicle.plate}: ${error.message}`,
        });

        // Log conversion error
        logger.log(
          user?.username || "Unknown",
          "Vehicle Registration",
          "CONVERT_VEHICLE_ERROR",
          {
            vehicleId: vehicle.id,
            plate: vehicle.plate,
            error: error.message,
          }
        );
      }

      setConversionProgress(((i + 1) / totalVehicles) * 100);
      await new Promise((resolve) => setTimeout(resolve, 100)); // Small delay for UI
    }

    setConversionResults(results);
    setConverting(false);

    const successCount = results.filter((r) => r.status === "success").length;
    const errorCount = results.filter((r) => r.status === "error").length;

    // Reset selected vehicles list after conversion
    setSelectedVehicles([]);

    setSnackbar({
      open: true,
      message: `Conversion complete: ${successCount} successful, ${errorCount} errors. Selected vehicles list has been reset.`,
      severity: errorCount > 0 ? "warning" : "success",
    });

    // Log conversion completion
    logger.log(
      user?.username || "Unknown",
      "Vehicle Registration",
      "COMPLETE_CG_CONVERSION",
      {
        totalVehicles: totalVehicles,
        successCount: successCount,
        errorCount: errorCount,
        folderPath: cgFolderPath,
        selectedVehiclesReset: true,
      }
    );
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "success":
        return <CheckIcon color="success" />;
      case "error":
        return <ErrorIcon color="error" />;
      case "warning":
        return <WarningIcon color="warning" />;
      default:
        return <CheckIcon color="action" />;
    }
  };

  const columns = [
    { field: "plate", headerName: "License Plate", width: 120 },
    { field: "ownerName", headerName: "Owner", width: 180 },
    { field: "make", headerName: "Make", width: 100 },
    { field: "model", headerName: "Model", width: 100 },
    { field: "year", headerName: "Year", width: 80 },
    {
      field: "inspectionType",
      headerName: "Inspection Type",
      width: 130,
      renderCell: (params) => {
        const inspectionType = params.value || "Universal";
        const getInspectionTypeColor = (type) => {
          switch (type) {
            case "Heavy":
              return "error";
            case "Light":
              return "success";
            case "Universal":
              return "primary";
            default:
              return "default";
          }
        };
        return (
          <Chip
            label={inspectionType}
            size="small"
            color={getInspectionTypeColor(inspectionType)}
            variant="outlined"
          />
        );
      },
    },
    { field: "chassisNumber", headerName: "Chassis", width: 130 },
    { field: "status", headerName: "Status", width: 100 },
    {
      field: "laneAssignment",
      headerName: "Lane Assignment",
      width: 200,
      renderCell: (params) => {
        const vehicleId = params.row.id;
        const currentAssignment = getVehicleLaneAssignment(vehicleId);

        if (currentAssignment) {
          return (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Chip
                label={currentAssignment.laneName}
                color="primary"
                size="small"
              />
              <Button
                size="small"
                color="error"
                variant="outlined"
                onClick={() =>
                  handleUnassignFromLane(vehicleId, currentAssignment.id)
                }
              >
                Remove
              </Button>
            </Box>
          );
        } else {
          return (
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <Select
                value=""
                displayEmpty
                onChange={(e) => {
                  if (e.target.value) {
                    handleAssignToLane(vehicleId, e.target.value);
                  }
                }}
                renderValue={(selected) => (
                  <Typography variant="body2" color="text.secondary">
                    Assign to Lane
                  </Typography>
                )}
              >
                {console.log("🔍 Rendering dropdown with lanes:", lanes) ||
                  null}
                {lanes.length === 0 && (
                  <MenuItem disabled>
                    No lanes available - Click "Refresh Lanes" or create lanes
                    in Lane Management
                  </MenuItem>
                )}
                {lanes.map((lane) => (
                  <MenuItem key={lane.id} value={lane.id}>
                    {lane.laneName} ({lane.assignedVehicles?.length || 0}/
                    {lane.vehicleLimit})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          );
        }
      },
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 200,
      renderCell: (params) => (
        <Box>
          <Button
            size="small"
            startIcon={<EditIcon />}
            onClick={() => handleEdit(params.row)}
            sx={{ mr: 1 }}
          >
            Edit
          </Button>
          <Button
            size="small"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => handleDelete(params.row.id)}
            sx={{ mr: 1 }}
          >
            Delete
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            onClick={() => {
              const isSelected = selectedVehicles.some(
                (v) => v.id === params.row.id
              );
              if (isSelected) {
                setSelectedVehicles((prev) =>
                  prev.filter((v) => v.id !== params.row.id)
                );
              } else {
                setSelectedVehicles((prev) => [...prev, params.row]);
              }
            }}
          >
            {selectedVehicles.some((v) => v.id === params.row.id)
              ? "Deselect"
              : "Select for CG"}
          </Button>
        </Box>
      ),
    },
  ];

  return (
    <Container maxWidth="xl" sx={{ py: 2 }}>
      <Typography variant="h4" component="h1" gutterBottom align="center">
        Vehicle Registration & CG Conversion
      </Typography>

      <Grid container spacing={3}>
        {/* Registration Form */}
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              {editingId ? "Edit Vehicle" : "Register New Vehicle"}
            </Typography>

            {/* Debug info - remove in production */}
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 1 }}
            >
              Debug: Inspection Type = {formData.inspectionType || "Not set"}
            </Typography>

            <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="License Plate"
                    value={formData.plate}
                    onChange={(e) => handleInputChange("plate", e.target.value)}
                    required
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Owner Name"
                    value={formData.ownerName}
                    onChange={(e) =>
                      handleInputChange("ownerName", e.target.value)
                    }
                    required
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Make"
                    value={formData.make}
                    onChange={(e) => handleInputChange("make", e.target.value)}
                    required
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Model"
                    value={formData.model}
                    onChange={(e) => handleInputChange("model", e.target.value)}
                    required
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Year"
                    value={formData.year}
                    onChange={(e) => handleInputChange("year", e.target.value)}
                    required
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Color"
                    value={formData.color}
                    onChange={(e) => handleInputChange("color", e.target.value)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Chassis Number"
                    value={formData.chassisNumber}
                    onChange={(e) =>
                      handleInputChange("chassisNumber", e.target.value)
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Engine Capacity"
                    value={formData.engineCapacity}
                    onChange={(e) =>
                      handleInputChange("engineCapacity", e.target.value)
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Power Rating"
                    value={formData.powerRating}
                    onChange={(e) =>
                      handleInputChange("powerRating", e.target.value)
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Engine Number"
                    value={formData.engineNumber}
                    onChange={(e) =>
                      handleInputChange("engineNumber", e.target.value)
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={formData.status}
                      label="Status"
                      onChange={(e) =>
                        handleInputChange("status", e.target.value)
                      }
                    >
                      <MenuItem value="Active">Active</MenuItem>
                      <MenuItem value="Inactive">Inactive</MenuItem>
                      <MenuItem value="Maintenance">Maintenance</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <InputLabel>Inspection Type</InputLabel>
                    <Select
                      value={formData.inspectionType}
                      label="Inspection Type"
                      onChange={(e) =>
                        handleInputChange("inspectionType", e.target.value)
                      }
                      required
                    >
                      <MenuItem value="Light">Light Vehicle</MenuItem>
                      <MenuItem value="Heavy">Heavy Vehicle</MenuItem>
                      <MenuItem value="Universal">Universal</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    startIcon={<AddIcon />}
                    sx={{ mt: 2 }}
                  >
                    {editingId ? "Update Vehicle" : "Register Vehicle"}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </Paper>
        </Grid>

        {/* CG Conversion Controls */}
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              CG Conversion & Lane Assignment
            </Typography>

            {/* Auto-Assignment Controls */}
            <Box
              sx={{
                mt: 2,
                mb: 3,
                p: 2,
                bgcolor: autoAssignEnabled ? "primary.50" : "grey.50",
                borderRadius: 1,
                border: autoAssignEnabled ? "2px solid" : "1px solid",
                borderColor: autoAssignEnabled ? "primary.main" : "grey.300",
              }}
            >
              <Typography
                variant="subtitle2"
                gutterBottom
                color={autoAssignEnabled ? "primary.main" : "text.primary"}
              >
                🎯 Automatic Lane Assignment (Max 3 Rule)
              </Typography>
              <FormControl component="fieldset">
                <FormControlLabel
                  control={
                    <Switch
                      checked={autoAssignEnabled}
                      onChange={(e) => setAutoAssignEnabled(e.target.checked)}
                      color="primary"
                    />
                  }
                  label={
                    autoAssignEnabled
                      ? "Auto-Assignment Enabled"
                      : "Auto-Assignment Disabled"
                  }
                />
              </FormControl>
              <Typography
                variant="caption"
                display="block"
                color="text.secondary"
                sx={{ mt: 1 }}
              >
                {autoAssignEnabled
                  ? "New vehicles will be automatically assigned to lanes based on inspection type (max 3 vehicles per lane, respecting lane capacity). Each vehicle takes ~10 minutes, allowing 6 vehicles/hour throughput per lane."
                  : "Vehicles must be manually assigned to lanes"}
              </Typography>
            </Box>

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
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  Selected: {cgFolderPath}
                </Typography>
              )}

              <Button
                variant="contained"
                fullWidth
                startIcon={<FileDownloadIcon />}
                onClick={convertVehicles}
                disabled={
                  converting || selectedVehicles.length === 0 || !cgFolderPath
                }
                sx={{ mb: 2 }}
              >
                {converting
                  ? "Converting..."
                  : `Convert ${selectedVehicles.length} Vehicles`}
              </Button>

              {user?.role !== "User" && (
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<RefreshIcon />}
                  onClick={resetVehicles}
                  sx={{ mb: 2 }}
                  color="warning"
                >
                  Reset to Original Data
                </Button>
              )}

              {hasBackup() && user?.role !== "User" && (
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<RefreshIcon />}
                  onClick={restoreBackup}
                  sx={{ mb: 2 }}
                  color="info"
                >
                  Restore Backup
                </Button>
              )}

              {/* Data Status - Hidden for User role */}
              {user?.role !== "User" && (
                <Card sx={{ mt: 2 }}>
                  <CardContent sx={{ py: 1 }}>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      gutterBottom
                    >
                      Data Status
                    </Typography>
                    <Typography variant="caption" display="block">
                      Vehicles: {vehicles.length}
                    </Typography>
                    <Typography
                      variant="caption"
                      display="block"
                      color="text.secondary"
                    >
                      {isDataModified() ? "Modified" : "Original"}
                    </Typography>
                    {hasBackup() && (
                      <Typography
                        variant="caption"
                        display="block"
                        color="info.main"
                      >
                        Backup Available
                      </Typography>
                    )}
                  </CardContent>
                </Card>
              )}

              {converting && (
                <Box sx={{ mb: 2 }}>
                  <LinearProgress
                    variant="determinate"
                    value={conversionProgress}
                  />
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {Math.round(conversionProgress)}% Complete
                  </Typography>
                </Box>
              )}

              {selectedVehicles.length > 0 && (
                <Card sx={{ mt: 2 }}>
                  <CardHeader
                    title={`Selected Vehicles (${selectedVehicles.length})`}
                  />
                  <CardContent>
                    <List dense>
                      {selectedVehicles.map((vehicle, index) => (
                        <ListItem key={index}>
                          <ListItemText
                            primary={vehicle.plate}
                            secondary={`${vehicle.make} ${vehicle.model}`}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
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

            {/* Lane Assignment Summary */}
            <Card sx={{ mt: 3 }}>
              <CardHeader
                title="Lane Assignment Summary"
                action={
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={loadLanes}
                    disabled={lanesLoading}
                  >
                    {lanesLoading ? "Loading..." : "Refresh Lanes"}
                  </Button>
                }
              />
              <CardContent>
                {console.log(
                  "🏁 Lane Assignment Summary - Current lanes:",
                  lanes
                ) || null}
                <Typography
                  variant="caption"
                  display="block"
                  color="text.secondary"
                  sx={{ mb: 1 }}
                >
                  Debug: Total lanes in state: {lanes.length}
                </Typography>
                {lanes.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No active lanes found. Go to Lane Management to create
                    lanes.
                  </Typography>
                ) : (
                  <List dense>
                    {lanes.map((lane) => (
                      <ListItem key={lane.id}>
                        <ListItemText
                          primary={lane.laneName}
                          secondary={`${lane.assignedVehicles?.length || 0}/${
                            lane.vehicleLimit
                          } vehicles assigned`}
                        />
                        {lane.assignedVehicles &&
                          lane.assignedVehicles.length > 0 && (
                            <Box
                              sx={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: 0.5,
                              }}
                            >
                              {lane.assignedVehicles.map((vehicle, index) => (
                                <Chip
                                  key={index}
                                  label={vehicle.plate}
                                  size="small"
                                  color="primary"
                                  variant="outlined"
                                />
                              ))}
                            </Box>
                          )}
                      </ListItem>
                    ))}
                  </List>
                )}
              </CardContent>
            </Card>
          </Paper>
        </Grid>

        {/* Vehicle Database */}
        <Grid item xs={12}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Vehicle Database
            </Typography>

            {loading ? (
              <Typography>Loading vehicle data...</Typography>
            ) : (
              <Box sx={{ height: 600, width: "100%" }}>
                <DataGrid
                  rows={vehicles}
                  columns={columns}
                  pageSize={10}
                  rowsPerPageOptions={[10, 25, 50]}
                  checkboxSelection
                  disableSelectionOnClick
                  sx={{
                    "& .MuiDataGrid-cell": {
                      borderBottom: "1px solid #e0e0e0",
                    },
                    "& .MuiDataGrid-columnHeaders": {
                      backgroundColor: "#f5f5f5",
                      borderBottom: "2px solid #e0e0e0",
                    },
                  }}
                />
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Confirmation Dialog for Vehicle Assignment */}
      <Dialog
        open={confirmDialog.open}
        onClose={() => setConfirmDialog({ ...confirmDialog, open: false })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle
          sx={{
            backgroundColor: "#1976d2",
            color: "#ffffff",
            textAlign: "center",
          }}
        >
          Confirm Vehicle Assignment
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          {confirmDialog.vehicleData && confirmDialog.laneData && (
            <Box>
              <Typography variant="h6" gutterBottom>
                Assign Vehicle to Lane?
              </Typography>
              <Box
                sx={{
                  mb: 2,
                  p: 2,
                  backgroundColor: "#f5f5f5",
                  borderRadius: 1,
                }}
              >
                <Typography variant="subtitle1" fontWeight="bold">
                  Vehicle: {confirmDialog.vehicleData.plate}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Make: {confirmDialog.vehicleData.make}{" "}
                  {confirmDialog.vehicleData.model}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Year: {confirmDialog.vehicleData.year}
                </Typography>
              </Box>
              <Box
                sx={{
                  mb: 2,
                  p: 2,
                  backgroundColor: "#e3f2fd",
                  borderRadius: 1,
                }}
              >
                <Typography variant="subtitle1" fontWeight="bold">
                  Lane: {confirmDialog.laneData.laneName}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Current Queue:{" "}
                  {confirmDialog.laneData.assignedVehicles?.length || 0}{" "}
                  vehicles
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Capacity:{" "}
                  {confirmDialog.laneData.assignedVehicles?.length || 0}/
                  {confirmDialog.laneData.vehicleLimit || 5}
                </Typography>
              </Box>
              <Alert severity="info" sx={{ mt: 2 }}>
                This vehicle will be added to the lane queue in position{" "}
                {(confirmDialog.laneData.assignedVehicles?.length || 0) + 1}.
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setConfirmDialog({ ...confirmDialog, open: false })}
            color="inherit"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmAssignment}
            variant="contained"
            color="primary"
            autoFocus
          >
            Confirm Assignment
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
}

export default VehicleRegistration;
