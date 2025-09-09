# Troubleshooting Server Connection Issues

## Issue: Cannot connect to server at 192.168.100.69

### Step 1: Verify Server is Running

1. **Check if your server is actually running:**
   ```bash
   # On the server machine (192.168.100.69)
   netstat -an | grep :3000
   # or
   lsof -i :3000
   ```

2. **Test server locally on the server machine:**
   ```bash
   curl http://localhost:3000/api/health
   ```

### Step 2: Network Connectivity Test

1. **Test basic network connectivity from your Electron app machine:**
   ```bash
   ping 192.168.100.69
   ```

2. **Test if port 3000 is reachable:**
   ```bash
   telnet 192.168.100.69 3000
   # or
   nc -zv 192.168.100.69 3000
   ```

### Step 3: Firewall and Security

1. **Check Windows Firewall on the server:**
   - Open Windows Defender Firewall
   - Allow Node.js/your server application through the firewall
   - Or temporarily disable firewall for testing

2. **Check if the server is binding to the correct interface:**
   - Server should bind to `0.0.0.0` not just `localhost`
   - Example: `app.listen(3000, '0.0.0.0')`

### Step 4: Use the Test Server

1. **Install dependencies for test server:**
   ```bash
   npm install express cors
   ```

2. **Run the test server on 192.168.100.69:**
   ```bash
   node test-server.js
   ```

3. **Test the server in your browser:**
   - Go to: http://192.168.100.69:3000/api/health
   - You should see a JSON response

### Step 5: Debug in Electron

1. **Open Developer Tools in your Electron app:**
   - Press `F12` or `Ctrl+Shift+I`
   - Go to Console tab

2. **Check the console logs when testing connection:**
   - Look for error messages
   - Check network requests in Network tab

3. **Test with different URLs:**
   - Try: `http://192.168.100.69:3000`
   - Try: `http://192.168.100.69:3000/`
   - Try: `http://192.168.100.69:3000/api/health`

### Step 6: Common Solutions

#### Solution 1: Server Binding Issue
If your server is only binding to localhost, modify it to bind to all interfaces:
```javascript
// Instead of:
app.listen(3000)

// Use:
app.listen(3000, '0.0.0.0')
```

#### Solution 2: CORS Issue
Add CORS headers to your server:
```javascript
const cors = require('cors');
app.use(cors({
  origin: '*',
  credentials: false
}));
```

#### Solution 3: Firewall Issue
Temporarily disable Windows Firewall on the server machine for testing.

#### Solution 4: Network Interface Issue
Make sure the server machine's network interface is configured correctly:
```bash
# Check network interfaces
ipconfig /all
```

### Step 7: Test with Simple HTTP Request

Create a simple test file to verify connectivity:

```html
<!DOCTYPE html>
<html>
<head>
    <title>Server Test</title>
</head>
<body>
    <h1>Server Connection Test</h1>
    <button onclick="testConnection()">Test Connection</button>
    <div id="result"></div>

    <script>
        async function testConnection() {
            const resultDiv = document.getElementById('result');
            resultDiv.innerHTML = 'Testing...';
            
            try {
                const response = await fetch('http://192.168.100.69:3000/api/health', {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    mode: 'cors',
                    credentials: 'omit'
                });
                
                if (response.ok) {
                    const data = await response.json();
                    resultDiv.innerHTML = `✅ Success: ${JSON.stringify(data)}`;
                } else {
                    resultDiv.innerHTML = `❌ Error: ${response.status} ${response.statusText}`;
                }
            } catch (error) {
                resultDiv.innerHTML = `❌ Network Error: ${error.message}`;
            }
        }
    </script>
</body>
</html>
```

### Step 8: Electron-Specific Issues

1. **Check Electron's webSecurity setting:**
   - Make sure `webSecurity: false` is set in main.js
   - This allows cross-origin requests

2. **Check if Electron is blocking requests:**
   - Look for security-related errors in console
   - Check if Content Security Policy is blocking requests

3. **Test with different fetch options:**
   ```javascript
   // Try with different modes
   fetch(url, { mode: 'no-cors' }) // For basic connectivity
   fetch(url, { mode: 'cors' })    // For API requests
   ```

### Step 9: Final Verification

1. **Server should be accessible at:**
   - http://192.168.100.69:3000/api/health
   - http://192.168.100.69:3000/api/auth/login

2. **Expected responses:**
   - Health check: `{"status":"ok","message":"Server is running"}`
   - Login: `{"success":true,"user":{...},"token":"..."}`

3. **In your Electron app:**
   - Set server URL to: `http://192.168.100.69:3000`
   - Use credentials: `admin` / `admin123`
   - Check console for detailed error messages

### If Still Not Working

1. **Check server logs** for any errors
2. **Check Electron console** for network errors
3. **Try a different port** (e.g., 8080, 5000)
4. **Verify network subnet** and routing
5. **Test with a different client** (browser, curl, Postman)

### Quick Test Commands

```bash
# Test basic connectivity
curl http://192.168.100.69:3000

# Test health endpoint
curl http://192.168.100.69:3000/api/health

# Test login endpoint
curl -X POST http://192.168.100.69:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```
