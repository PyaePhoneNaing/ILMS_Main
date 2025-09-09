import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Box,
  Paper,
  Tabs,
  Tab,
  AppBar,
  Toolbar,
  IconButton,
  Chip,
  Menu,
  MenuItem,
  Avatar,
  Button,
} from "@mui/material";
import {
  DirectionsCar as VehicleIcon,
  Build as LaneIcon,
  Assignment as AssignmentIcon,
  Security as ValidationIcon,
  Assessment as ReportIcon,
  History as LogIcon,
  AccountCircle as AccountIcon,
  Logout as LogoutIcon,
} from "@mui/icons-material";

// Import the components
import Login from "./components/Login";
import VehicleRegistration from "./components/VehicleRegistration";
import LaneManagement from "./components/LaneManagement";
import LaneAssignment from "./components/LaneAssignment";
import EnhancedLaneAssignment from "./components/EnhancedLaneAssignment";
import CRCValidation from "./components/CRCValidation";
import ReportGeneration from "./components/ReportGeneration";
import LogViewer from "./components/LogViewer";
import UserManagement from "./components/UserManagement";
import logger from "./utils/logger";

function App() {
  const [currentTab, setCurrentTab] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);

  // Handle authentication
  const handleLogin = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);

    // Store token if provided
    if (userData.token) {
      localStorage.setItem("auth_token", userData.token);
    }

    // Log login action
    logger.log(userData.username, "Authentication", "LOGIN", {
      username: userData.username,
      role: userData.role,
      hasToken: !!userData.token,
    });
  };

  const handleLogout = () => {
    const username = user?.username || "Unknown";
    setUser(null);
    setIsAuthenticated(false);
    setAnchorEl(null);
    localStorage.removeItem("rememberedUser");
    localStorage.removeItem("auth_token");

    // Log logout action
    logger.log(username, "Authentication", "LOGOUT", {
      username: username,
    });
  };

  // Handle user menu
  const handleUserMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setAnchorEl(null);
  };

  // Handle tab changes
  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue);
  };

  // Role-based tab configuration with dynamic role mapping
  const getTabsForRole = (userRole) => {
    // Map server roles to app permissions
    const rolePermissions = {
      Admin: [
        "lane-management",
        "lane-assignment",
        "user-management",
        "activity-logs",
      ], // Admin restricted to management functions
      "Inspection Manager": [
        "vehicle-registration",
        "crc-validation",
        "report-generation",
        "lane-management",
        "lane-assignment",
        "user-management",
        "activity-logs",
      ],
      "Quality Control": [
        "vehicle-registration",
        "crc-validation",
        "report-generation",
        "lane-assignment",
      ],
      "Visual Examiner": ["vehicle-registration", "crc-validation"],
      "Normal User": ["vehicle-registration"],
    };

    const userPermissions = rolePermissions[userRole] || [
      "vehicle-registration",
    ]; // Default fallback

    const allTabs = [
      {
        label: "Vehicle Registration",
        icon: <VehicleIcon />,
        component: <VehicleRegistration user={user} />,
        permission: "vehicle-registration",
      },
      {
        label: "CRC Validation",
        icon: <ValidationIcon />,
        component: <CRCValidation user={user} />,
        permission: "crc-validation",
      },
      {
        label: "Report Generation",
        icon: <ReportIcon />,
        component: <ReportGeneration user={user} />,
        permission: "report-generation",
      },
      {
        label: "Lane Management",
        icon: <LaneIcon />,
        component: <LaneManagement user={user} />,
        permission: "lane-management",
      },
      {
        label: "Lane Assignment",
        icon: <AssignmentIcon />,
        component: <EnhancedLaneAssignment user={user} />,
        permission: "lane-assignment",
      },
      {
        label: "User Management",
        icon: <AccountIcon />,
        component: <UserManagement user={user} />,
        permission: "user-management",
      },
      {
        label: "Activity Logs",
        icon: <LogIcon />,
        component: <LogViewer />,
        permission: "activity-logs",
      },
    ];

    // Filter tabs based on user permissions
    return allTabs.filter(
      (tab) =>
        userPermissions.includes("all") ||
        userPermissions.includes(tab.permission)
    );
  };

  // Get tabs for current user
  const tabs = getTabsForRole(user?.role || "Normal User");

  // Check for remembered user on app start
  useEffect(() => {
    const rememberedUser = localStorage.getItem("rememberedUser");
    if (rememberedUser) {
      const userData = JSON.parse(rememberedUser);
      setUser(userData);
      setIsAuthenticated(true);
    }
  }, []);

  // Reset currentTab when tabs change
  useEffect(() => {
    if (currentTab >= tabs.length && tabs.length > 0) {
      setCurrentTab(0);
    }
  }, [tabs, currentTab]);

  // Show login screen if not authenticated
  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  // Check if we have any tabs for the user's role
  if (tabs.length === 0) {
    return (
      <Box
        sx={{
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
        }}
      >
        <Typography variant="h4" color="error" gutterBottom>
          Access Denied
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Your role ({user?.role}) doesn't have access to any modules.
        </Typography>
        <Button variant="contained" onClick={handleLogout}>
          Logout
        </Button>
      </Box>
    );
  }

  // Ensure currentTab is within bounds
  if (currentTab >= tabs.length) {
    setCurrentTab(0);
  }

  return (
    <Box sx={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      {/* App Bar */}
      <AppBar position="static" elevation={2}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Vehicle Data Receiver System
          </Typography>

          <Chip
            label="System Online"
            color="success"
            size="small"
            sx={{ mr: 2 }}
          />

          {/* User Menu */}
          <Box sx={{ display: "flex", alignItems: "center", mr: 2 }}>
            <Typography variant="body2" sx={{ mr: 1 }}>
              {user?.username} ({user?.role})
            </Typography>
            <IconButton
              color="inherit"
              onClick={handleUserMenuOpen}
              sx={{ ml: 1 }}
            >
              <Avatar sx={{ width: 32, height: 32 }}>
                <AccountIcon />
              </Avatar>
            </IconButton>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleUserMenuClose}
              anchorOrigin={{
                vertical: "bottom",
                horizontal: "right",
              }}
              transformOrigin={{
                vertical: "top",
                horizontal: "right",
              }}
            >
              <MenuItem onClick={handleLogout}>
                <LogoutIcon sx={{ mr: 1 }} />
                Logout
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>

        {/* Tab Navigation */}
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          variant="fullWidth"
          sx={{
            backgroundColor: "rgba(255, 255, 255, 0.1)",
            "& .MuiTab-root": {
              color: "rgba(255, 255, 255, 0.7)",
              "&.Mui-selected": {
                color: "white",
              },
            },
          }}
        >
          {tabs.map((tab, index) => (
            <Tab
              key={index}
              label={tab.label}
              icon={tab.icon}
              iconPosition="start"
            />
          ))}
        </Tabs>
      </AppBar>

      {/* Main Content */}
      <Box sx={{ flexGrow: 1, overflow: "hidden" }}>
        <Box sx={{ height: "100%", overflow: "auto" }}>
          {tabs[currentTab] && tabs[currentTab].component ? (
            tabs[currentTab].component
          ) : (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
              }}
            >
              <Typography variant="h6" color="text.secondary">
                No content available for this tab
              </Typography>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export default App;
