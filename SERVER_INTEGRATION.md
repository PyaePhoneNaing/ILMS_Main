# Server Integration Feature

## Overview

The Vehicle Data Receiver application now supports communication with a remote server via API endpoints. This feature allows users to authenticate against a server and perform operations through HTTP requests.

## Features Added

### 1. Server Configuration
- **Settings Button**: Added a settings icon in the login screen to configure server URL
- **Server Status**: Real-time display of server connectivity status (Online/Offline)
- **Connection Testing**: Built-in connection test functionality
- **Persistent Configuration**: Server settings are saved in localStorage

### 2. Authentication Flow
- **Server-First Authentication**: Attempts server authentication first
- **Local Fallback**: Falls back to local authentication if server is unavailable
- **Token Management**: Supports JWT tokens for authenticated requests
- **Automatic Retry**: Seamless fallback between server and local authentication

### 3. API Communication
- **RESTful API Support**: Full CRUD operations (GET, POST, PUT, DELETE)
- **File Upload**: Support for file uploads with progress tracking
- **Authentication Headers**: Automatic token inclusion in requests
- **Error Handling**: Comprehensive error handling and logging

## Configuration

### Server URL Format
The application accepts server URLs in the following formats:
- `http://localhost:3000`
- `http://192.168.1.100:3000`
- `https://api.example.com`

### Default Configuration
- **Default Server**: `http://localhost:3000`
- **API Timeout**: 10 seconds
- **API Base Path**: `/api`

## API Endpoints

### Authentication
- **Login**: `POST /api/auth/login`
- **Health Check**: `GET /api/health`

### Expected Server Response Format

#### Login Response
```json
{
  "success": true,
  "user": {
    "username": "admin",
    "role": "Administrator",
    "email": "admin@company.com",
    "fullName": "System Administrator"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Error Response
```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

## Usage Instructions

### 1. Configure Server
1. Click the settings icon (⚙️) in the login screen
2. Enter the server URL (e.g., `http://192.168.1.100:3000`)
3. Click "Test Connection" to verify connectivity
4. Click "Save Configuration" to apply settings

### 2. Authentication
1. Enter username and password
2. The system will automatically:
   - Try server authentication first
   - Fall back to local authentication if server is unavailable
   - Display appropriate status messages

### 3. Server Status
- **Online**: Green indicator when server is reachable
- **Offline**: Red indicator when server is unreachable
- **Checking**: Loading indicator during connection test

## Implementation Details

### Files Added/Modified

#### New Files
- `src/utils/config.js` - Server configuration management
- `src/services/authService.js` - Authentication service
- `src/services/apiService.js` - API communication service
- `src/components/ServerSettingsDialog.jsx` - Server settings dialog

#### Modified Files
- `src/components/Login.jsx` - Added server settings and status
- `src/App.jsx` - Enhanced authentication handling

### Key Components

#### Config Class
- Manages server URL and API timeout
- Handles localStorage persistence
- Provides API endpoint construction

#### AuthService Class
- Handles server and local authentication
- Implements fallback logic
- Manages authentication tokens

#### ApiService Class
- Provides authenticated HTTP requests
- Supports file uploads
- Handles error responses

## Error Handling

### Network Errors
- Connection timeouts
- Server unreachable
- Invalid server URLs

### Authentication Errors
- Invalid credentials
- Server authentication failures
- Token expiration

### Fallback Behavior
- Automatic fallback to local authentication
- Graceful degradation when server is unavailable
- User-friendly error messages

## Security Considerations

### Token Management
- Tokens stored in localStorage
- Automatic token inclusion in requests
- Token cleanup on logout

### Error Logging
- Comprehensive logging of authentication attempts
- Server connectivity status tracking
- Error message sanitization

## Testing

### Server Connectivity
1. Start with invalid server URL
2. Test connection - should show error
3. Enter valid server URL
4. Test connection - should show success
5. Save configuration

### Authentication Flow
1. Test with server online - should use server auth
2. Test with server offline - should fall back to local auth
3. Test with invalid credentials - should show error
4. Test with valid credentials - should authenticate

## Future Enhancements

### Planned Features
- **Auto-reconnection**: Automatic retry when server comes back online
- **Multiple Servers**: Support for multiple server configurations
- **SSL Certificate Management**: Custom certificate handling
- **API Versioning**: Support for different API versions
- **Offline Mode**: Enhanced offline functionality

### API Extensions
- **User Management**: Server-side user CRUD operations
- **Data Synchronization**: Sync local data with server
- **Real-time Updates**: WebSocket support for live updates
- **Audit Logging**: Server-side activity logging

## Troubleshooting

### Common Issues

#### Server Not Reachable
1. Check server URL format
2. Verify server is running
3. Check network connectivity
4. Verify firewall settings

#### Authentication Fails
1. Check server credentials
2. Verify API endpoint format
3. Check server logs for errors
4. Test with local authentication

#### Configuration Not Saved
1. Check browser localStorage support
2. Clear browser cache
3. Check for JavaScript errors
4. Verify file permissions

### Debug Information
- Check browser console for error messages
- Review application logs in `logs/` directory
- Verify localStorage contents
- Test server endpoints manually
