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
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  Chip,
  IconButton,
  Switch,
  FormControlLabel,
  Radio,
  RadioGroup,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Badge,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Build as BuildIcon,
  DirectionsCar as CarIcon,
  Warning as WarningIcon,
  Assignment as AssignmentIcon,
  Queue as QueueIcon,
  PriorityHigh as PriorityIcon,
  Settings as SettingsIcon,
  NetworkCheck as NetworkIcon,
  Speed as SpeedIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
} from "@mui/icons-material";
import logger from "../utils/logger";
import laneService from "../services/laneService";
import inspectionService from "../services/inspectionService";
import config from "../utils/config";

function LaneManagement({ user }) {
  const [lanes, setLanes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    laneName: "",
    laneIP: "",
    status: "active",
    testType: "Universal",
    inspectionTypes: [
      "Visual",
      "Emission/Pollution",
      "Suspension with cover",
      "Roller brake",
      "Side slip",
      "Headlight tester",
    ],
    maxQueueSize: 10,
    currentQueue: [],
    description: "",
    priorityEnabled: true,
  });
  const [editingId, setEditingId] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [queueDialogOpen, setQueueDialogOpen] = useState(false);
  const [selectedLane, setSelectedLane] = useState(null);
  const [showRepeatForm, setShowRepeatForm] = useState(false);
  const [failedInspections, setFailedInspections] = useState([]);
  const [repeatedInspections, setRepeatedInspections] = useState([]);
  const [selectedRows, setSelectedRows] = useState([]);
  const [repeatFormData, setRepeatFormData] = useState({
    originalLaneId: "",
    laneName: "",
    testType: "Universal",
    inspectionTypes: [
      "Visual",
      "Emission/Pollution",
      "Suspension with cover",
      "Roller brake",
      "Side slip",
      "Headlight tester",
    ],
    currentQueue: [],
    description: "",
    priorityEnabled: true,
    vehicleRegistration: "", // Specific vehicle for repeat inspection
    failedTests: [], // Which tests failed and need to be repeated
    originalInspectionDate: "", // When the original inspection was done
    repeatReason: "", // Reason for repeat inspection
  });

  // Available options
  const testTypeOptions = ["Light", "Heavy", "Universal"];
  const inspectionTypeOptions = [
    "Visual",
    "Emission/Pollution",
    "Suspension with cover",
    "Roller brake",
    "Side slip",
    "Speedometer/taximeter",
    "Headlight tester",
  ];
  const repeatInspectionTypeOptions = [
    "Visual",
    "Emission/Pollution",
    "Suspension with cover",
    "Roller brake",
    "Side slip",
    "Speedometer/taximeter",
    "Headlight tester",
  ];

  useEffect(() => {
    // Try to load from API first, then fallback to local data
    loadLanes();
    loadFailedInspections();
  }, []);

  // Load repeated inspections after lanes are loaded
  useEffect(() => {
    if (lanes.length > 0) {
      loadRepeatedInspections();
    }
  }, [lanes]);

  const loadFailedInspections = async () => {
    try {
      // For now, we'll create mock failed inspections since the inspection API doesn't exist yet
      // In a real implementation, this would call the inspection service
      const mockFailedInspections = [
        {
          _id: "mock1",
          vehicleRegistration: "ABC123",
          inspectionDate: "2025-01-15",
          failedTests: ["Emissions Test", "Brake Test"],
          laneId: "lane1",
        },
        {
          _id: "mock2",
          vehicleRegistration: "XYZ789",
          inspectionDate: "2025-01-16",
          failedTests: ["Safety Test"],
          laneId: "lane2",
        },
      ];
      setFailedInspections(mockFailedInspections);
    } catch (error) {
      console.error("Failed to load failed inspections:", error);
      setFailedInspections([]);
    }
  };

  const loadRepeatedInspections = async () => {
    try {
      // For now, we'll filter lanes that contain repeat inspection data
      const repeatLanes = lanes.filter(
        (lane) =>
          lane.description &&
          lane.description.includes("REPEAT_INSPECTION_DATA")
      );
      setRepeatedInspections(repeatLanes);
    } catch (error) {
      console.error("Failed to load repeated inspections:", error);
      setRepeatedInspections([]);
    }
  };

  const loadLanes = async () => {
    try {
      setLoading(true);
      console.log("Loading lanes from API...");

      const response = await laneService.getLanes();
      console.log("API Response:", response);

      // Handle different response formats
      let lanesData = null;

      if (response && response.success && response.data) {
        lanesData = response.data;
      } else if (response && Array.isArray(response)) {
        lanesData = response;
      } else if (response && response.lanes) {
        lanesData = response.lanes;
      } else if (response && response.data && Array.isArray(response.data)) {
        lanesData = response.data;
      } else if (response && response.items) {
        lanesData = response.items;
      } else if (Array.isArray(response) && response.length === 0) {
        // Empty array returned (likely due to authentication requirement)
        console.log("No lanes data returned (authentication may be required)");
        lanesData = [];
      }

      if (lanesData && Array.isArray(lanesData)) {
        console.log("Found lanes data:", lanesData.length, "lanes");

        if (lanesData.length === 0) {
          // No lanes found - this could be due to authentication requirement
          setLanes([]);
          setSnackbar({
            open: true,
            message: "No lanes found. Please log in to access lane data.",
            severity: "info",
          });
          return;
        }

        // Validate and normalize the lane data
        const validatedLanes = lanesData.map((lane) => {
          console.log(
            "🔧 Processing lane:",
            lane.laneName,
            "- Assigned vehicles:",
            lane.assignedVehicles?.length || 0
          );
          return {
            id: lane._id || lane.id || Date.now() + Math.random(),
            laneName: lane.laneName || lane.name || "Unnamed Lane",
            laneIP: lane.ipAddress || lane.laneIP || lane.ip || "0.0.0.0",
            status: (lane.status || "active").toLowerCase(),
            testType: (() => {
              const testType = lane.testType || lane.vehicleType || "Universal";
              // Map old "Both" values to "Universal"
              if (testType === "Both") return "Universal";
              // Ensure valid test types
              if (["Light", "Heavy", "Universal"].includes(testType))
                return testType;
              return "Universal";
            })(),
            inspectionTypes: (() => {
              let types = Array.isArray(lane.inspectionTypes)
                ? lane.inspectionTypes
                : lane.inspectionType
                ? [lane.inspectionType]
                : [];

              // Normalize inspection type names
              const normalizeType = (type) => {
                const typeMap = {
                  "Emissions Test": "Emission/Pollution",
                  "Safety Test": "Visual",
                  "Brake Test": "Roller brake",
                  "Performance Test": "Side slip",
                  "Visual Test": "Visual",
                  "Emission Test": "Emission/Pollution",
                  "Brake Inspection": "Roller brake",
                  "Emissions Inspection": "Emission/Pollution",
                  "Safety Inspection": "Visual",
                  "Performance Inspection": "Side slip",
                  "Visual Inspection": "Visual",
                };
                return typeMap[type] || type;
              };

              // If no types provided, use defaults based on test type
              if (types.length === 0) {
                const testType =
                  lane.testType || lane.vehicleType || "Universal";
                switch (testType) {
                  case "Light":
                    return [
                      "Visual",
                      "Emission/Pollution",
                      "Suspension with cover",
                      "Roller brake",
                      "Side slip",
                      "Speedometer/taximeter",
                      "Headlight tester",
                    ];
                  case "Heavy":
                    return [
                      "Visual",
                      "Emission/Pollution",
                      "Roller brake",
                      "Side slip",
                      "Headlight tester",
                    ];
                  case "Universal":
                    return [
                      "Visual",
                      "Emission/Pollution",
                      "Suspension with cover",
                      "Roller brake",
                      "Side slip",
                      "Headlight tester",
                    ];
                  default:
                    return [
                      "Visual",
                      "Emission/Pollution",
                      "Suspension with cover",
                      "Roller brake",
                      "Side slip",
                      "Headlight tester",
                    ];
                }
              }

              // Normalize existing types
              return types.map(normalizeType);
            })(),
            maxQueueSize:
              lane.maximumQueueSize || lane.maxQueueSize || lane.maxQueue || 10,
            currentQueue: Array.isArray(lane.currentQueue)
              ? lane.currentQueue
              : Array.isArray(lane.queue)
              ? lane.queue
              : [],
            description: lane.description || lane.desc || "",

            priorityEnabled:
              typeof lane.priorityEnabled === "boolean"
                ? lane.priorityEnabled
                : true,

            // Preserve assigned vehicles from server
            assignedVehicles: Array.isArray(lane.assignedVehicles)
              ? lane.assignedVehicles
              : [],

            // Map other vehicle-related fields if they exist
            vehicleLimit: lane.vehicleLimit || lane.maxVehicles || 5,
          };
        });

        console.log(
          "🔧 Final validated lanes with vehicles:",
          validatedLanes.map((l) => ({
            id: l.id,
            name: l.laneName,
            assignedVehicles: l.assignedVehicles?.length || 0,
          }))
        );
        setLanes(validatedLanes);

        logger.log(
          user?.username || "Unknown",
          "Lane Management",
          "LOAD_LANES_API",
          {
            count: validatedLanes.length,
            source: "API",
          }
        );

        return;
      } else {
        console.log("No lanes available - starting with empty state");
        setLanes([]);
        return;
      }
    } catch (error) {
      console.error("Failed to load lanes from API:", error);

      // Try to load from local JSON file as fallback
      try {
        console.log("Attempting to load lanes from local JSON file...");

        // Try multiple possible paths for the lanes.json file
        const possiblePaths = ["./lanes.json", "/lanes.json", "../lanes.json"];

        let localLanes = null;

        for (const path of possiblePaths) {
          try {
            const response = await fetch(path);
            if (response.ok) {
              localLanes = await response.json();
              console.log(`Successfully loaded lanes from: ${path}`);
              break;
            }
          } catch (pathError) {
            console.log(`Failed to load from ${path}:`, pathError.message);
            continue;
          }
        }

        if (localLanes && Array.isArray(localLanes) && localLanes.length > 0) {
          // Process local lanes data
          const validatedLocalLanes = localLanes.map((lane) => ({
            id: lane.id || Date.now() + Math.random(),
            laneName: lane.laneName || lane.name || "Unnamed Lane",
            laneIP: lane.ipAddress || lane.laneIP || lane.ip || "0.0.0.0",
            status: (lane.status || "active").toLowerCase(),
            testType: lane.testType || "Universal",
            inspectionTypes: Array.isArray(lane.inspectionTypes)
              ? lane.inspectionTypes
              : [],
            maxQueueSize: lane.maxQueueSize || 10,
            currentQueue: Array.isArray(lane.currentQueue)
              ? lane.currentQueue
              : [],
            description: lane.description || "",
            priorityEnabled: true,
          }));

          setLanes(validatedLocalLanes);
          setSnackbar({
            open: true,
            message: `Loaded ${validatedLocalLanes.length} lanes from local file.`,
            severity: "info",
          });

          logger.log(
            user?.username || "Unknown",
            "Lane Management",
            "LOAD_LANES_LOCAL",
            {
              count: validatedLocalLanes.length,
              source: "Local JSON",
            }
          );
          return;
        } else {
          console.log("No valid lanes data found in local files");
        }
      } catch (localError) {
        console.error("Failed to load local lanes:", localError);
      }

      // Provide more specific error message based on the error type
      let errorMessage = "Failed to load lanes. ";

      if (error.message.includes("HTML error page")) {
        errorMessage +=
          "Server returned an error page. Please check your server URL configuration and ensure the API is running.";
      } else if (error.message.includes("fetch")) {
        errorMessage +=
          "Network error. Please check your internet connection and server URL.";
      } else if (error.message.includes("JSON")) {
        errorMessage +=
          "Invalid response format. Please check if the server is returning valid JSON.";
      } else {
        errorMessage += error.message;
      }

      setSnackbar({
        open: true,
        message: errorMessage,
        severity: "error",
      });
      setLanes([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Log form field changes
    if (["laneName", "laneIP", "status", "maxQueueSize"].includes(field)) {
      logger.log(
        user?.username || "Unknown",
        "Lane Management",
        "UPDATE_FORM_FIELD",
        {
          field: field,
          value: value,
          updatedBy: user?.username,
        }
      );
    }
  };

  const handleTestTypeChange = (testType) => {
    // Map inspection types based on test type
    let inspectionTypes = [];
    switch (testType) {
      case "Light":
        inspectionTypes = [
          "Visual",
          "Emission/Pollution",
          "Suspension with cover",
          "Roller brake",
          "Side slip",
          "Speedometer/taximeter",
          "Headlight tester",
        ];
        break;
      case "Heavy":
        inspectionTypes = [
          "Visual",
          "Emission/Pollution",
          "Roller brake",
          "Side slip",
          "Headlight tester",
        ];
        break;
      case "Universal":
        inspectionTypes = [
          "Visual",
          "Emission/Pollution",
          "Suspension with cover",
          "Roller brake",
          "Side slip",
          "Headlight tester",
        ];
        break;
      default:
        inspectionTypes = [
          "Visual",
          "Emission/Pollution",
          "Suspension with cover",
          "Roller brake",
          "Side slip",
          "Headlight tester",
        ];
    }

    setFormData((prev) => ({
      ...prev,
      testType: testType,
      inspectionTypes: inspectionTypes,
    }));
  };

  const handleRepeatFormInputChange = (field, value) => {
    setRepeatFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleRepeatTestTypeChange = (testType) => {
    // Map inspection types based on test type
    let inspectionTypes = [];
    switch (testType) {
      case "Light":
        inspectionTypes = [
          "Visual",
          "Emission/Pollution",
          "Suspension with cover",
          "Roller brake",
          "Side slip",
          "Speedometer/taximeter",
          "Headlight tester",
        ];
        break;
      case "Heavy":
        inspectionTypes = [
          "Visual",
          "Emission/Pollution",
          "Roller brake",
          "Side slip",
          "Headlight tester",
        ];
        break;
      case "Universal":
        inspectionTypes = [
          "Visual",
          "Emission/Pollution",
          "Suspension with cover",
          "Roller brake",
          "Side slip",
          "Headlight tester",
        ];
        break;
      default:
        inspectionTypes = [
          "Visual",
          "Emission/Pollution",
          "Suspension with cover",
          "Roller brake",
          "Side slip",
          "Headlight tester",
        ];
    }

    setRepeatFormData((prev) => ({
      ...prev,
      testType: testType,
      inspectionTypes: inspectionTypes,
    }));
  };

  const handleRepeatInspectionTypeChange = (inspectionType) => {
    setRepeatFormData((prev) => ({
      ...prev,
      inspectionTypes: prev.inspectionTypes.includes(inspectionType)
        ? prev.inspectionTypes.filter((type) => type !== inspectionType)
        : [...prev.inspectionTypes, inspectionType],
    }));
  };

  const handleOriginalLaneChange = (laneId) => {
    const selectedLane = lanes.find((lane) => lane.id === laneId);
    if (selectedLane) {
      // Map inspection types based on the original lane's test type
      let inspectionTypes = [];
      const testType = selectedLane.testType || "Universal";
      switch (testType) {
        case "Light":
          inspectionTypes = [
            "Visual",
            "Emission/Pollution",
            "Suspension with cover",
            "Roller brake",
            "Side slip",
            "Speedometer/taximeter",
            "Headlight tester",
          ];
          break;
        case "Heavy":
          inspectionTypes = [
            "Visual",
            "Emission/Pollution",
            "Roller brake",
            "Side slip",
            "Headlight tester",
          ];
          break;
        case "Universal":
          inspectionTypes = [
            "Visual",
            "Emission/Pollution",
            "Suspension with cover",
            "Roller brake",
            "Side slip",
            "Headlight tester",
          ];
          break;
        default:
          inspectionTypes = [
            "Visual",
            "Emission/Pollution",
            "Suspension with cover",
            "Roller brake",
            "Side slip",
            "Headlight tester",
          ];
      }

      setRepeatFormData((prev) => ({
        ...prev,
        originalLaneId: laneId,
        laneName: `${selectedLane.laneName} - Repeat`,
        testType: testType,
        inspectionTypes: inspectionTypes, // Pre-select based on test type, but user can modify
      }));
    }
  };

  const handleRepeatSubmit = async (e) => {
    e.preventDefault();

    // Validate required fields
    if (!repeatFormData.vehicleRegistration) {
      setSnackbar({
        open: true,
        message: "Vehicle registration is required.",
        severity: "error",
      });
      return;
    }

    if (!repeatFormData.originalInspectionDate) {
      setSnackbar({
        open: true,
        message: "Original inspection date is required.",
        severity: "error",
      });
      return;
    }

    try {
      // Create a lane with the same format as regular lanes
      const laneData = {
        laneName: `Repeat-${repeatFormData.vehicleRegistration}`,
        ipAddress: "192.168.1.100", // Default IP for repeat sessions
        maximumQueueSize: 1, // Repeat sessions handle one vehicle
        status: "active", // Default status for repeat sessions
        vehicleType: repeatFormData.testType || "Universal",
        inspectionTypes: repeatFormData.inspectionTypes || ["Visual"],
      };

      console.log("Creating repeat inspection lane with data:", laneData);
      console.log("Raw repeat form data:", repeatFormData);
      console.log("JSON stringified lane data:", JSON.stringify(laneData));

      let response;
      let isSuccess;

      if (editingId) {
        // Update existing repeat lane
        response = await laneService.updateLane(editingId, laneData);
        console.log("Update repeat lane API response:", response);

        isSuccess =
          response &&
          (response.message === "Lane updated successfully" ||
            response.lane ||
            response.status === 200);

        if (isSuccess) {
          await loadLanes();

          logger.log(
            user?.username || "Unknown",
            "Lane Management",
            "UPDATE_REPEAT_LANE",
            {
              laneId: editingId,
              vehicleRegistration: repeatFormData.vehicleRegistration,
              repeatReason: repeatFormData.repeatReason,
              updatedBy: user?.username,
            }
          );

          setSnackbar({
            open: true,
            message: "Repeat inspection session updated successfully!",
            severity: "success",
          });
        }
      } else {
        // Create new repeat lane
        try {
          response = await laneService.createLane(laneData);
          console.log("Create repeat lane API response:", response);

          isSuccess =
            response &&
            (response.message === "Lane created successfully" ||
              response.lane ||
              response.status === 200 ||
              response.id ||
              (typeof response === "object" && response.id !== undefined) ||
              (typeof response === "object" &&
                response.laneName &&
                response.ipAddress));

          if (isSuccess) {
            await loadLanes();

            const laneId =
              response.lane?._id ||
              response.lane?.id ||
              response.id ||
              response._id ||
              "unknown";
            logger.log(
              user?.username || "Unknown",
              "Lane Management",
              "CREATE_REPEAT_LANE",
              {
                laneId: laneId,
                vehicleRegistration: repeatFormData.vehicleRegistration,
                repeatReason: repeatFormData.repeatReason,
                createdBy: user?.username,
              }
            );

            setSnackbar({
              open: true,
              message: "Repeat inspection session created successfully!",
              severity: "success",
            });
          }
        } catch (error) {
          console.error(
            "Failed to create repeat lane, trying regular lane creation:",
            error
          );

          // Fallback: Create a regular lane with repeat information in the name
          const fallbackLaneData = {
            laneName: `Repeat Session for ${repeatFormData.vehicleRegistration}`,
            ipAddress: "192.168.1.100", // Default IP for repeat sessions
            maximumQueueSize: 10,
            status: "active", // Default status for repeat sessions
            vehicleType: repeatFormData.testType || "Universal",
            inspectionTypes: repeatFormData.inspectionTypes || ["Visual"],
          };

          response = await laneService.createLane(fallbackLaneData);
          console.log("Fallback lane creation response:", response);

          isSuccess =
            response &&
            (response.message === "Lane created successfully" ||
              response.lane ||
              response.status === 200 ||
              response.id ||
              (typeof response === "object" && response.id !== undefined) ||
              (typeof response === "object" &&
                response.laneName &&
                response.ipAddress));

          if (isSuccess) {
            await loadLanes();
            setSnackbar({
              open: true,
              message: "Repeat inspection session created successfully!",
              severity: "success",
            });
          }
        }
      }

      if (isSuccess) {
        // Reset form
        setRepeatFormData({
          originalLaneId: "",
          laneName: "",
          testType: "Universal",
          inspectionTypes: [
            "Visual",
            "Emission/Pollution",
            "Suspension with cover",
            "Roller brake",
            "Side slip",
            "Headlight tester",
          ],
          currentQueue: [],
          description: "",
          priorityEnabled: true,
          vehicleRegistration: "",
          failedTests: [],
          originalInspectionDate: "",
          repeatReason: "",
        });
        setShowRepeatForm(false);
        setEditingId(null);
      } else {
        throw new Error("Server returned unsuccessful response");
      }
    } catch (error) {
      console.error("Error saving repeat inspection:", error);
      setSnackbar({
        open: true,
        message:
          error.message ||
          "Failed to save repeat inspection session. Please try again.",
        severity: "error",
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingId) {
        // Update existing lane
        const serverLaneData = {
          laneName: formData.laneName,
          ipAddress: formData.laneIP,
          maximumQueueSize: formData.maxQueueSize,
          status:
            formData.status.charAt(0).toUpperCase() + formData.status.slice(1),
          vehicleType: formData.testType || "Universal",
          inspectionTypes: formData.inspectionTypes,
        };

        console.log("Sending lane data to server:", serverLaneData);
        const response = await laneService.updateLane(
          editingId,
          serverLaneData
        );
        console.log("Update lane API response:", response);

        // Handle server response format
        const isSuccess =
          response &&
          (response.message === "Lane updated successfully" ||
            response.lane ||
            response.status === 200);

        if (isSuccess) {
          // Reload lanes to get updated data
          await loadLanes();

          logger.log(
            user?.username || "Unknown",
            "Lane Management",
            "UPDATE_LANE",
            {
              laneId: editingId,
              laneName: formData.laneName,
              laneIP: formData.laneIP,
              status: formData.status,
              testType: formData.testType,
              inspectionTypes: formData.inspectionTypes,
              maxQueueSize: formData.maxQueueSize,
              updatedBy: user?.username,
            }
          );

          setSnackbar({
            open: true,
            message: "Lane updated successfully!",
            severity: "success",
          });
          setEditingId(null);
        } else {
          throw new Error("Server returned unsuccessful response");
        }
      } else {
        // Create new lane
        const serverLaneData = {
          laneName: formData.laneName,
          ipAddress: formData.laneIP,
          maximumQueueSize: formData.maxQueueSize,
          status:
            formData.status.charAt(0).toUpperCase() + formData.status.slice(1),
          vehicleType: formData.testType || "Universal",
          inspectionTypes: formData.inspectionTypes,
        };

        console.log("Creating lane with server data:", serverLaneData);
        const response = await laneService.createLane(serverLaneData);
        console.log("Create lane API response:", response);

        // Debug the response structure
        console.log("Response type:", typeof response);
        console.log(
          "Response keys:",
          response ? Object.keys(response) : "null"
        );
        console.log("Response.id:", response?.id);
        console.log("Response.message:", response?.message);
        console.log("Response.lane:", response?.lane);
        console.log("Response.status:", response?.status);

        // Handle server response format - be more lenient with success criteria
        const isSuccess =
          response &&
          (response.message === "Lane created successfully" ||
            response.lane ||
            response.status === 200 ||
            response.id ||
            (typeof response === "object" && response.id !== undefined) ||
            (typeof response === "object" &&
              response.laneName &&
              response.ipAddress));

        if (isSuccess) {
          // Reload lanes to get updated data
          await loadLanes();

          const laneId =
            response.lane?._id ||
            response.lane?.id ||
            response.id ||
            response._id ||
            "unknown";
          logger.log(
            user?.username || "Unknown",
            "Lane Management",
            "CREATE_LANE",
            {
              laneId: laneId,
              laneName: formData.laneName,
              laneIP: formData.laneIP,
              status: formData.status,
              testType: formData.testType,
              inspectionTypes: formData.inspectionTypes,
              maxQueueSize: formData.maxQueueSize,
              createdBy: user?.username,
            }
          );

          setSnackbar({
            open: true,
            message: "Lane created successfully!",
            severity: "success",
          });
        } else {
          throw new Error("Server returned unsuccessful response");
        }
      }

      // Reset form
      setFormData({
        laneName: "",
        laneIP: "",
        status: "active",
        testType: "Universal",
        inspectionTypes: [
          "Visual",
          "Emission/Pollution",
          "Suspension with cover",
          "Roller brake",
          "Side slip",
          "Headlight tester",
        ],
        maxQueueSize: 10,
        currentQueue: [],
        description: "",
        priorityEnabled: true,
      });
    } catch (error) {
      console.error("Error saving lane:", error);
      setSnackbar({
        open: true,
        message: error.message || "Failed to save lane. Please try again.",
        severity: "error",
      });
    }
  };

  const handleEdit = (lane) => {
    // Check if this is a repeated inspection lane (contains "Repeat" in the name)
    if (lane.laneName && lane.laneName.includes("Repeat")) {
      // Edit in Repeat Inspection form
      setShowRepeatForm(true);
      setRepeatFormData({
        originalLaneId: "", // Not needed for editing
        laneName: lane.laneName,
        laneIP: lane.laneIP,
        status: lane.status,
        testType: lane.testType,
        inspectionTypes: lane.inspectionTypes,
        maxQueueSize: lane.maxQueueSize,
        currentQueue: lane.currentQueue,
        description: lane.description,
        priorityEnabled: lane.priorityEnabled,
      });
      // Store the lane ID for updating
      setEditingId(lane.id);
    } else {
      // Edit in regular Add Lane form
      setFormData(lane);
      setEditingId(lane.id);
    }

    logger.log(user?.username || "Unknown", "Lane Management", "EDIT_LANE", {
      laneId: lane.id,
      laneName: lane.laneName,
      editedBy: user?.username,
    });
  };

  const handleDelete = async (id) => {
    try {
      const laneToDelete = lanes.find((l) => l.id === id);

      const response = await laneService.deleteLane(id);
      console.log("Delete lane API response:", response);

      // Handle different response formats from server
      const isSuccess =
        response &&
        (response.success === true ||
          response.status === "success" ||
          response.status === 200 ||
          response.message === "Lane deleted successfully");

      if (isSuccess) {
        // Reload lanes to get updated data
        await loadLanes();

        logger.log(
          user?.username || "Unknown",
          "Lane Management",
          "DELETE_LANE",
          {
            laneId: id,
            laneName: laneToDelete?.laneName || "Unknown",
            deletedBy: user?.username,
          }
        );

        setSnackbar({
          open: true,
          message: "Lane deleted successfully!",
          severity: "success",
        });
      } else {
        throw new Error("Server returned unsuccessful response");
      }
    } catch (error) {
      console.error("Error deleting lane:", error);
      setSnackbar({
        open: true,
        message: error.message || "Failed to delete lane. Please try again.",
        severity: "error",
      });
    }
  };

  const handleViewQueue = (lane) => {
    setSelectedLane(lane);
    setQueueDialogOpen(true);
  };

  const reloadLanes = () => {
    setSnackbar({
      open: true,
      message: "Reloading lanes from server...",
      severity: "info",
    });
    loadLanes();
  };

  const handleRemoveFromQueue = async (laneId, vehicleId) => {
    try {
      const response = await laneService.removeVehicle(laneId, vehicleId);
      console.log("🗑️ Remove vehicle response:", response);

      // Check for success in different response formats
      const isSuccess =
        response &&
        (response.success === true ||
          response.message === "Vehicle removed from lane" ||
          response.lane ||
          response.status === 200);

      if (isSuccess) {
        // Reload lanes to get updated data
        await loadLanes();

        logger.log(
          user?.username || "Unknown",
          "Lane Management",
          "REMOVE_FROM_QUEUE",
          {
            laneId: laneId,
            vehicleId: vehicleId,
            updatedBy: user?.username,
          }
        );

        setSnackbar({
          open: true,
          message: "Vehicle removed from queue!",
          severity: "success",
        });
      } else {
        throw new Error(
          response.message || "Failed to remove vehicle from queue"
        );
      }
    } catch (error) {
      console.error("Error removing vehicle from queue:", error);
      setSnackbar({
        open: true,
        message:
          error.message ||
          "Failed to remove vehicle from queue. Please try again.",
        severity: "error",
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
        return "success";
      case "inactive":
        return "error";
      case "maintenance":
        return "warning";
      case "offline":
        return "error";
      case "online":
        return "success";
      default:
        return "default";
    }
  };

  const columns = [
    {
      field: "laneName",
      headerName: "Lane Name",
      width: 200,
      minWidth: 200,
      headerAlign: "center",
      align: "left",
      renderCell: (params) => (
        <Box sx={{ display: "flex", alignItems: "center", height: "100%" }}>
          <BuildIcon sx={{ mr: 1, color: "primary.main", fontSize: "18px" }} />
          <Typography
            variant="body2"
            sx={{ fontWeight: "bold", fontSize: "0.9rem" }}
          >
            {params.value}
          </Typography>
        </Box>
      ),
    },
    {
      field: "laneIP",
      headerName: "IP Address",
      width: 150,
      minWidth: 150,
      headerAlign: "center",
      align: "center",
      renderCell: (params) => (
        <Box sx={{ display: "flex", alignItems: "center", height: "100%" }}>
          <NetworkIcon sx={{ mr: 1, fontSize: "16px", color: "info.main" }} />
          <Typography
            variant="body2"
            fontFamily="monospace"
            sx={{ fontSize: "0.85rem" }}
          >
            {params.value}
          </Typography>
        </Box>
      ),
    },
    {
      field: "testType",
      headerName: "Test Type",
      width: 120,
      minWidth: 120,
      sortable: false,
      headerAlign: "center",
      align: "center",
      renderCell: (params) => {
        const testType = params.value || "Universal";
        const getTestTypeColor = (type) => {
          switch (type) {
            case "Heavy":
              return "error";
            case "Light":
              return "success";
            case "Universal":
              return "warning";
            default:
              return "default";
          }
        };
        return (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              width: "100%",
              height: "100%",
              alignItems: "center",
            }}
          >
            <Chip
              label={testType}
              size="small"
              color={getTestTypeColor(testType)}
              variant="outlined"
              sx={{
                fontWeight: "bold",
                minWidth: "80px",
                "& .MuiChip-label": {
                  fontSize: "0.8rem",
                },
              }}
            />
          </Box>
        );
      },
    },
    {
      field: "inspectionTypes",
      headerName: "Inspection Types",
      width: 400,
      minWidth: 400,
      sortable: false,
      headerAlign: "center",
      align: "left",
      renderCell: (params) => {
        const types = Array.isArray(params.value) ? params.value : [];
        return (
          <Box
            sx={{
              display: "flex",
              gap: 0.5,
              flexWrap: "wrap",
              width: "100%",
              height: "100%",
              alignItems: "center",
              justifyContent: "flex-start",
              padding: "4px 0",
            }}
          >
            {types.length > 0 ? (
              types.map((type, index) => (
                <Chip
                  key={index}
                  label={type}
                  color="primary"
                  variant="outlined"
                  sx={{
                    fontSize: "0.7rem",
                    height: "24px",
                    maxWidth: "140px",
                    margin: "1px",
                    "& .MuiChip-label": {
                      padding: "0 8px",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    },
                  }}
                />
              ))
            ) : (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontSize: "0.8rem" }}
              >
                No types set
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      field: "assignedVehicles",
      headerName: "Queue",
      width: 100,
      minWidth: 100,
      sortable: false,
      headerAlign: "center",
      align: "center",
      renderCell: (params) => {
        console.log(
          "🔍 Queue column - params.value:",
          params.value,
          "row:",
          params.row.id
        );
        const queueCount = Array.isArray(params.value)
          ? params.value.length
          : Array.isArray(params.row.assignedVehicles)
          ? params.row.assignedVehicles.length
          : 0;
        return (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "100%",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "#f5f5f5",
                padding: "4px 8px",
                borderRadius: "4px",
                border: "1px solid #e0e0e0",
              }}
            >
              <Typography
                variant="body2"
                sx={{ fontSize: "0.8rem", fontWeight: "bold", color: "#666" }}
              >
                + {queueCount}
              </Typography>
            </Box>
          </Box>
        );
      },
    },
    {
      field: "status",
      headerName: "Status",
      width: 120,
      minWidth: 120,
      headerAlign: "center",
      align: "center",
      renderCell: (params) => (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            height: "100%",
          }}
        >
          <Chip
            label={params.value}
            color={getStatusColor(params.value)}
            size="small"
            sx={{
              fontSize: "0.8rem",
              fontWeight: "bold",
              minWidth: "80px",
              "& .MuiChip-label": {
                whiteSpace: "nowrap",
              },
            }}
          />
        </Box>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 120,
      minWidth: 120,
      sortable: false,
      headerAlign: "center",
      align: "center",
      renderCell: (params) => (
        <Box
          sx={{
            display: "flex",
            gap: 1,
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            height: "100%",
          }}
        >
          <Tooltip title="View Queue">
            <IconButton
              size="small"
              onClick={() => handleViewQueue(params.row)}
              color="info"
            >
              <QueueIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Edit Lane">
            <IconButton
              size="small"
              onClick={() => handleEdit(params.row)}
              color="primary"
            >
              <EditIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete Lane">
            <IconButton
              size="small"
              onClick={() => handleDelete(params.row.id)}
              color="error"
            >
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  // Debug snackbar severity
  if (snackbar.open) {
    console.log(
      "Snackbar Debug - Severity:",
      snackbar.severity,
      "Message:",
      snackbar.message
    );
  }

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
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "center",
          alignItems: "center",
          mb: { xs: 2, sm: 4 },
          gap: { xs: 2, sm: 0 },
        }}
      >
        <Box
          sx={{ display: "flex", alignItems: "center", mr: { xs: 0, sm: 3 } }}
        >
          <BuildIcon
            sx={{
              mr: 1,
              color: "#d32f2f",
              fontSize: { xs: "24px", sm: "32px" },
            }}
          />
          <Typography
            variant="h4"
            component="h1"
            sx={{
              color: "#d32f2f",
              fontWeight: "bold",
              fontSize: { xs: "1.5rem", sm: "2.125rem" },
            }}
          >
            Lane Configuration
          </Typography>
        </Box>
        <Box
          sx={{
            display: "flex",
            gap: 1,
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          <Button
            variant="outlined"
            color="warning"
            onClick={reloadLanes}
            startIcon={<DeleteIcon />}
            size="small"
          >
            Reload Lanes
          </Button>
          <Button
            variant="outlined"
            color="info"
            onClick={() => {
              // Test server connection
              const testConnection = async () => {
                try {
                  const config = await import("../utils/config");
                  const serverUrl = config.default.getServerUrl();
                  console.log("Testing connection to:", serverUrl);

                  const response = await fetch(`${serverUrl}/api/health`, {
                    headers: {
                      "ngrok-skip-browser-warning": "true",
                    },
                  });
                  if (response.ok) {
                    setSnackbar({
                      open: true,
                      message: `✅ Server connection successful! (${serverUrl})`,
                      severity: "success",
                    });
                  } else {
                    setSnackbar({
                      open: true,
                      message: `❌ Server responded with status: ${response.status}`,
                      severity: "warning",
                    });
                  }
                } catch (error) {
                  setSnackbar({
                    open: true,
                    message: `❌ Server connection failed: ${error.message}`,
                    severity: "error",
                  });
                }
              };
              testConnection();
            }}
            startIcon={<NetworkIcon />}
            size="small"
          >
            Test Server
          </Button>
        </Box>
      </Box>

      <Box sx={{ display: "flex", justifyContent: "center", width: "100%" }}>
        <Grid
          container
          spacing={{ xs: 2, sm: 6 }}
          sx={{ width: "100%", maxWidth: "1600px", justifyContent: "center" }}
        >
          {/* Forms Section - 2 Column Grid */}
          <Grid
            item
            xs={12}
            sm={6}
            md={6}
            lg={6}
            xl={6}
            sx={{ display: "flex", justifyContent: "stretch" }}
          >
            <Paper
              elevation={2}
              sx={{
                p: { xs: 3, sm: 4 },
                backgroundColor: "#f8f9fa",
                width: "100%",
                minWidth: "600px",
                height: "100%",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <SettingsIcon sx={{ mr: 1, color: "#1976d2" }} />
                <Typography variant="h6" sx={{ color: "#1976d2" }}>
                  {editingId ? "Edit Lane" : "Add New Lane"}
                </Typography>
              </Box>

              <Box
                component="form"
                onSubmit={handleSubmit}
                sx={{ flex: 1, display: "flex", flexDirection: "column" }}
              >
                <TextField
                  fullWidth
                  label="Lane Name"
                  value={formData.laneName}
                  onChange={(e) =>
                    handleInputChange("laneName", e.target.value)
                  }
                  required
                  margin="normal"
                  sx={{ mb: 3 }}
                />

                <TextField
                  fullWidth
                  label="IP Address"
                  value={formData.laneIP}
                  onChange={(e) => handleInputChange("laneIP", e.target.value)}
                  required
                  margin="normal"
                  placeholder="192.168.1.100"
                  sx={{ mb: 3 }}
                />

                <FormControl fullWidth margin="normal" sx={{ mb: 3 }}>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={formData.status}
                    onChange={(e) =>
                      handleInputChange("status", e.target.value)
                    }
                    label="Status"
                  >
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                    <MenuItem value="maintenance">Maintenance</MenuItem>
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  label="Maximum Queue Size"
                  type="number"
                  value={formData.maxQueueSize}
                  onChange={(e) =>
                    handleInputChange("maxQueueSize", e.target.value)
                  }
                  required
                  margin="normal"
                  sx={{ mb: 3 }}
                />

                <Typography variant="subtitle2" sx={{ mb: 3, mt: 3 }}>
                  Inspection Type
                </Typography>
                <FormControl component="fieldset" sx={{ mb: 1 }}>
                  <RadioGroup
                    value={formData.testType || "Universal"}
                    onChange={(e) => handleTestTypeChange(e.target.value)}
                  >
                    {testTypeOptions.map((type) => (
                      <FormControlLabel
                        key={type}
                        value={type}
                        control={<Radio color="primary" />}
                        label={type}
                        sx={{ mb: 3 }}
                      />
                    ))}
                  </RadioGroup>
                </FormControl>

                <TextField
                  fullWidth
                  label="Description"
                  value={formData.description}
                  onChange={(e) =>
                    handleInputChange("description", e.target.value)
                  }
                  multiline
                  rows={4}
                  margin="normal"
                  sx={{ mb: 3 }}
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.priorityEnabled}
                      onChange={(e) =>
                        handleInputChange("priorityEnabled", e.target.checked)
                      }
                      color="primary"
                    />
                  }
                  label="Enable Priority Queue"
                  sx={{ mb: 3 }}
                />

                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  startIcon={editingId ? <EditIcon /> : <AddIcon />}
                  sx={{ mb: 3 }}
                >
                  {editingId ? "Update Lane" : "Add Lane"}
                </Button>

                {editingId && (
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => {
                      setEditingId(null);
                      setFormData({
                        laneName: "",
                        laneIP: "",
                        status: "active",
                        testType: "Universal",
                        inspectionTypes: [
                          "Visual",
                          "Emission/Pollution",
                          "Suspension with cover",
                          "Roller brake",
                          "Side slip",
                          "Headlight tester",
                        ],
                        maxQueueSize: 10,
                        currentQueue: [],
                        description: "",
                        isOperational: true,
                        priorityEnabled: true,
                      });
                    }}
                  >
                    Cancel Edit
                  </Button>
                )}
              </Box>
            </Paper>
          </Grid>

          {/* Repeat Inspection Form */}
          <Grid
            item
            xs={12}
            sm={6}
            md={6}
            lg={6}
            xl={6}
            sx={{ display: "flex", justifyContent: "stretch" }}
          >
            <Paper
              elevation={2}
              sx={{
                p: { xs: 3, sm: 4 },
                backgroundColor: "#fff3e0",
                width: "100%",
                minWidth: "600px",
                height: "100%",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <AssignmentIcon sx={{ mr: 1, color: "#f57c00" }} />
                <Typography variant="h6" sx={{ color: "#f57c00" }}>
                  {editingId
                    ? "Edit Repeat Session"
                    : "Repeat Inspection Session"}
                </Typography>
              </Box>

              <Box
                component="form"
                onSubmit={handleRepeatSubmit}
                sx={{ flex: 1, display: "flex", flexDirection: "column" }}
              >
                <FormControl fullWidth margin="normal" sx={{ mb: 3 }}>
                  <InputLabel>Original Lane</InputLabel>
                  <Select
                    value={repeatFormData.originalLaneId}
                    onChange={(e) => handleOriginalLaneChange(e.target.value)}
                    label="Original Lane"
                    required
                  >
                    {lanes.map((lane) => (
                      <MenuItem key={lane.id} value={lane.id}>
                        {lane.laneName}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  label="Session Name"
                  value={repeatFormData.laneName}
                  onChange={(e) =>
                    handleRepeatFormInputChange("laneName", e.target.value)
                  }
                  required
                  margin="normal"
                  placeholder="e.g., Repeat Session for ABC123"
                  sx={{ mb: 3 }}
                />

                <TextField
                  fullWidth
                  label="Vehicle Registration"
                  value={repeatFormData.vehicleRegistration}
                  onChange={(e) =>
                    handleRepeatFormInputChange(
                      "vehicleRegistration",
                      e.target.value
                    )
                  }
                  required
                  margin="normal"
                  placeholder="e.g., ABC123"
                  sx={{ mb: 3 }}
                />

                <TextField
                  fullWidth
                  label="Original Inspection Date"
                  type="date"
                  value={repeatFormData.originalInspectionDate}
                  onChange={(e) =>
                    handleRepeatFormInputChange(
                      "originalInspectionDate",
                      e.target.value
                    )
                  }
                  required
                  margin="normal"
                  InputLabelProps={{ shrink: true }}
                  sx={{ mb: 3 }}
                />

                <Typography variant="subtitle2" sx={{ mb: 3, mt: 3 }}>
                  Inspection Type
                </Typography>
                <FormControl component="fieldset" sx={{ mb: 1 }}>
                  <RadioGroup
                    value={repeatFormData.testType || "Universal"}
                    onChange={(e) => handleRepeatTestTypeChange(e.target.value)}
                  >
                    {testTypeOptions.map((type) => (
                      <FormControlLabel
                        key={type}
                        value={type}
                        control={<Radio color="primary" />}
                        label={type}
                        sx={{ mb: 3 }}
                      />
                    ))}
                  </RadioGroup>
                </FormControl>

                <Typography variant="subtitle2" sx={{ mb: 3 }}>
                  Inspection Types to Repeat
                </Typography>
                <Box sx={{ mb: 3, maxHeight: 250, overflow: "auto" }}>
                  {repeatInspectionTypeOptions.map((type) => (
                    <FormControlLabel
                      key={type}
                      control={
                        <Switch
                          checked={repeatFormData.inspectionTypes.includes(
                            type
                          )}
                          onChange={() =>
                            handleRepeatInspectionTypeChange(type)
                          }
                          color="primary"
                        />
                      }
                      label={type}
                      sx={{ display: "block", mb: 1 }}
                    />
                  ))}
                </Box>

                <TextField
                  fullWidth
                  label="Reason for Repeat Inspection"
                  value={repeatFormData.repeatReason}
                  onChange={(e) =>
                    handleRepeatFormInputChange("repeatReason", e.target.value)
                  }
                  multiline
                  rows={4}
                  margin="normal"
                  placeholder="e.g., Failed emissions test, brake system issues"
                  sx={{ mb: 3 }}
                />

                <TextField
                  fullWidth
                  label="Additional Notes"
                  value={repeatFormData.description}
                  onChange={(e) =>
                    handleRepeatFormInputChange("description", e.target.value)
                  }
                  multiline
                  rows={4}
                  margin="normal"
                  placeholder="Any additional notes about this repeat session"
                  sx={{ mb: 3 }}
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={repeatFormData.priorityEnabled}
                      onChange={(e) =>
                        handleRepeatFormInputChange(
                          "priorityEnabled",
                          e.target.checked
                        )
                      }
                      color="primary"
                    />
                  }
                  label="Enable Priority Queue"
                  sx={{ mb: 3 }}
                />

                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  startIcon={editingId ? <EditIcon /> : <AddIcon />}
                  sx={{
                    mb: 1,
                    backgroundColor: "#f57c00",
                    "&:hover": { backgroundColor: "#e65100" },
                  }}
                >
                  {editingId
                    ? "Update Repeat Session"
                    : "Create Repeat Session"}
                </Button>

                {editingId && (
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => {
                      setEditingId(null);
                      setShowRepeatForm(false);
                      setRepeatFormData({
                        originalLaneId: "",
                        laneName: "",
                        testType: "Universal",
                        inspectionTypes: [
                          "Visual",
                          "Emission/Pollution",
                          "Suspension with cover",
                          "Roller brake",
                          "Side slip",
                          "Headlight tester",
                        ],
                        currentQueue: [],
                        description: "",
                        priorityEnabled: true,
                        vehicleRegistration: "",
                        failedTests: [],
                        originalInspectionDate: "",
                        repeatReason: "",
                      });
                    }}
                  >
                    Cancel Edit
                  </Button>
                )}
              </Box>
            </Paper>
          </Grid>

          {/* Lanes DataGrid */}
          <Grid item xs={12} sx={{ display: "flex", justifyContent: "center" }}>
            <Paper
              elevation={3}
              sx={{
                p: { xs: 2, sm: 3 },
                backgroundColor: "#ffffff",
                width: "100%",
                border: "1px solid #e0e0e0",
                borderRadius: "8px",
                overflow: "auto",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <BuildIcon sx={{ mr: 1, color: "#d32f2f" }} />
                <Typography
                  variant="h6"
                  sx={{ color: "#c62828", fontWeight: "bold" }}
                >
                  Lane Configuration
                </Typography>
              </Box>

              <Box
                sx={{
                  height: { xs: 400, sm: 500, md: 600 },
                  width: "100%",
                  minWidth: "1200px",
                  overflow: "auto",
                }}
              >
                <DataGrid
                  rows={lanes}
                  columns={columns}
                  disableSelectionOnClick={false}
                  loading={loading}
                  checkboxSelection
                  disableRowSelectionOnClick
                  onRowSelectionModelChange={(newSelection) => {
                    setSelectedRows(newSelection);
                  }}
                  hideFooterPagination={true}
                  hideFooter={true}
                  autoHeight={false}
                  disableColumnMenu={false}
                  disableColumnFilter={false}
                  disableColumnSelector={false}
                  getRowHeight={() => 70}
                  columnHeaderHeight={56}
                  sx={{
                    "& .MuiDataGrid-root": {
                      border: "none",
                    },
                    "& .MuiDataGrid-cell": {
                      borderBottom: "1px solid #e0e0e0",
                      borderRight: "1px solid #e0e0e0",
                      fontSize: "0.9rem",
                      padding: "8px 16px",
                      minHeight: "70px",
                      whiteSpace: "nowrap",
                      display: "flex",
                      alignItems: "center",
                      "&:focus": {
                        outline: "none",
                      },
                      "&:last-child": {
                        borderRight: "none",
                      },
                    },
                    "& .MuiDataGrid-row": {
                      minHeight: "70px",
                      "&:hover": {
                        backgroundColor: "#f8f9fa",
                      },
                    },
                    "& .MuiDataGrid-columnHeaders": {
                      backgroundColor: "transparent",
                      borderBottom: "1px solid #e0e0e0",
                      fontSize: "0.9rem",
                      fontWeight: "bold",
                      minHeight: "56px",
                      padding: "0",
                      "& .MuiDataGrid-columnHeader": {
                        borderRight: "1px solid #e0e0e0",
                        backgroundColor: "transparent",
                        padding: "8px 16px",
                        whiteSpace: "nowrap",
                        display: "flex",
                        alignItems: "center",
                        "&:last-child": {
                          borderRight: "none",
                        },
                      },
                    },
                    "& .MuiDataGrid-virtualScroller": {
                      backgroundColor: "#ffffff",
                    },
                    "& .MuiDataGrid-footerContainer": {
                      borderTop: "1px solid #e0e0e0",
                      backgroundColor: "transparent",
                      "& .MuiTablePagination-root": {
                        borderTop: "none",
                      },
                    },
                    "& .MuiDataGrid-columnSeparator": {
                      display: "none",
                    },
                    "& .MuiDataGrid-cell:focus": {
                      outline: "none",
                    },
                    "& .MuiDataGrid-main": {
                      overflow: "auto",
                    },
                  }}
                />
                {selectedRows.length > 0 && (
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      p: 2,
                      borderTop: "1px solid #e0e0e0",
                      backgroundColor: "transparent",
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      {selectedRows.length} row
                      {selectedRows.length !== 1 ? "s" : ""} selected
                    </Typography>
                  </Box>
                )}
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* Queue Management Dialog */}
      <Dialog
        open={queueDialogOpen}
        onClose={() => setQueueDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Queue Management - {selectedLane?.laneName}</DialogTitle>
        <DialogContent>
          {selectedLane && (
            <Box>
              <Box sx={{ mb: 2, p: 2, bgcolor: "grey.50", borderRadius: 1 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Queue Status: {selectedLane.assignedVehicles?.length || 0}/
                  {selectedLane.maxQueueSize}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  IP: {selectedLane.laneIP} | Priority:{" "}
                  {selectedLane.priorityEnabled ? "Enabled" : "Disabled"}
                </Typography>
              </Box>

              {!selectedLane.assignedVehicles ||
              selectedLane.assignedVehicles.length === 0 ? (
                <Typography
                  variant="body1"
                  color="text.secondary"
                  align="center"
                  sx={{ py: 4 }}
                >
                  No vehicles in queue
                </Typography>
              ) : (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Queue Position</TableCell>
                        <TableCell>Registration</TableCell>
                        <TableCell>Assigned Time</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {selectedLane.assignedVehicles
                        .sort(
                          (a, b) =>
                            (a.queuePosition || 0) - (b.queuePosition || 0)
                        )
                        .map((vehicle) => (
                          <TableRow key={vehicle.id}>
                            <TableCell>
                              <Box
                                sx={{ display: "flex", alignItems: "center" }}
                              >
                                <Typography variant="body2" fontWeight="bold">
                                  {vehicle.queuePosition || "N/A"}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              {vehicle.plate || vehicle.registration}
                            </TableCell>
                            <TableCell>
                              {new Date(vehicle.assignedTime).toLocaleString()}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={vehicle.status}
                                color={
                                  vehicle.status === "waiting"
                                    ? "warning"
                                    : "success"
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <IconButton
                                onClick={() =>
                                  handleRemoveFromQueue(
                                    selectedLane.id,
                                    vehicle.id
                                  )
                                }
                                color="error"
                              >
                                <DeleteIcon />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setQueueDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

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
            padding: "0px 16px",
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

export default LaneManagement;
