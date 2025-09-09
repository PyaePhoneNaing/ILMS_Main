// Simple test server to verify connectivity
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3000;

// Enable CORS for all routes
app.use(
  cors({
    origin: "*", // Allow all origins for testing
    credentials: false,
  })
);

// Parse JSON bodies
app.use(express.json());

// Health check endpoint
app.get("/api/health", (req, res) => {
  console.log("Health check requested");
  res.json({
    status: "ok",
    message: "Server is running",
    timestamp: new Date().toISOString(),
  });
});

// Login endpoint
app.post("/api/auth/login", (req, res) => {
  console.log("Login attempt:", req.body);

  const { username, password } = req.body;

  // Simple authentication for testing
  if (username === "admin" && password === "admin123") {
    res.json({
      success: true,
      user: {
        username: "admin",
        role: "Inspection Manager",
        email: "admin@company.com",
        fullName: "System Administrator",
      },
      token: "test-token-12345",
    });
  } else {
    res.status(401).json({
      success: false,
      message: "Invalid credentials",
    });
  }
});

// In-memory storage for lanes
let lanes = [
  {
    id: "1",
    laneName: "Inspection Lane 1",
    laneIP: "192.168.1.100",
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
    description: "Main inspection lane for comprehensive testing",
    priorityEnabled: true,
    vehicleLimit: 5,
    assignedVehicles: [],
  },
  {
    id: "2",
    laneName: "Quick Check Lane",
    laneIP: "192.168.1.101",
    status: "active",
    testType: "Basic",
    inspectionTypes: ["Visual", "Emission/Pollution"],
    maxQueueSize: 5,
    currentQueue: [],
    description: "Fast lane for basic inspections",
    priorityEnabled: false,
    vehicleLimit: 3,
    assignedVehicles: [],
  },
];

// Get all lanes
app.get("/lanes", (req, res) => {
  console.log("GET /lanes - Returning all lanes");
  res.json(lanes);
});

app.get("/api/lanes", (req, res) => {
  console.log("GET /api/lanes - Returning all lanes");
  res.json(lanes);
});

// Get lane by ID
app.get("/lanes/:id", (req, res) => {
  const lane = lanes.find((l) => l.id === req.params.id);
  if (lane) {
    res.json(lane);
  } else {
    res.status(404).json({ message: "Lane not found" });
  }
});

// Create new lane
app.post("/lanes", (req, res) => {
  console.log("POST /lanes - Creating new lane:", req.body);

  const newLane = {
    id: Date.now().toString(),
    ...req.body,
    currentQueue: [],
    assignedVehicles: [],
  };

  lanes.push(newLane);
  console.log("New lane created:", newLane);
  res.status(201).json(newLane);
});

app.post("/api/lanes", (req, res) => {
  console.log("POST /api/lanes - Creating new lane:", req.body);

  const newLane = {
    id: Date.now().toString(),
    ...req.body,
    currentQueue: [],
    assignedVehicles: [],
  };

  lanes.push(newLane);
  console.log("New lane created:", newLane);
  res.status(201).json(newLane);
});

// Update lane
app.put("/lanes/:id", (req, res) => {
  const index = lanes.findIndex((l) => l.id === req.params.id);
  if (index !== -1) {
    lanes[index] = { ...lanes[index], ...req.body };
    res.json(lanes[index]);
  } else {
    res.status(404).json({ message: "Lane not found" });
  }
});

// Delete lane
app.delete("/lanes/:id", (req, res) => {
  const index = lanes.findIndex((l) => l.id === req.params.id);
  if (index !== -1) {
    const deletedLane = lanes.splice(index, 1)[0];
    res.json({ message: "Lane deleted", lane: deletedLane });
  } else {
    res.status(404).json({ message: "Lane not found" });
  }
});

// Assign vehicle to lane
app.post("/api/lanes/:id/assign-vehicle", (req, res) => {
  const { vehicleId, vehicleData } = req.body;
  const lane = lanes.find((l) => l.id === req.params.id);

  if (!lane) {
    return res.status(404).json({ message: "Lane not found" });
  }

  if (lane.assignedVehicles.length >= lane.vehicleLimit) {
    return res.status(400).json({ message: "Lane is at capacity" });
  }

  // Check if vehicle is already assigned to another lane
  const vehicleAlreadyAssigned = lanes.some((l) =>
    l.assignedVehicles.some((v) => v.id === vehicleId)
  );

  if (vehicleAlreadyAssigned) {
    return res
      .status(400)
      .json({ message: "Vehicle is already assigned to another lane" });
  }

  lane.assignedVehicles.push(vehicleData);
  res.json({ message: "Vehicle assigned successfully", lane });
});

// Remove vehicle from lane
app.delete("/api/lanes/:id/assign-vehicle/:vehicleId", (req, res) => {
  const lane = lanes.find((l) => l.id === req.params.id);
  if (!lane) {
    return res.status(404).json({ message: "Lane not found" });
  }

  const index = lane.assignedVehicles.findIndex(
    (v) => v.id === req.params.vehicleId
  );
  if (index !== -1) {
    lane.assignedVehicles.splice(index, 1);
    res.json({ message: "Vehicle removed from lane", lane });
  } else {
    res.status(404).json({ message: "Vehicle not found in lane" });
  }
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "Test server is running",
    endpoints: {
      health: "/api/health",
      login: "/api/auth/login",
      lanes: "/lanes",
      "create-lane": "POST /lanes",
      "assign-vehicle": "POST /lanes/:id/assign-vehicle",
    },
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Test server running on http://0.0.0.0:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log(`Login endpoint: http://localhost:${PORT}/api/auth/login`);
  console.log("");
  console.log("To test from your Electron app:");
  console.log(`1. Set server URL to: http://192.168.100.69:${PORT}`);
  console.log("2. Use credentials: admin / admin123");
});

// Handle graceful shutdown
process.on("SIGINT", () => {
  console.log("\nShutting down test server...");
  process.exit(0);
});
