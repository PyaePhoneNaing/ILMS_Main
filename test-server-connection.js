const fetch = require('node-fetch');

// Test both HTTP and HTTPS URLs
const SERVER_URLS = [
  'http://192.168.100.69:3000',
  'https://eeb99e02aaea.ngrok-free.app'
];

async function testServerConnection() {
  console.log('🔍 Testing server connectivity for multiple URLs...\n');

  for (const SERVER_URL of SERVER_URLS) {
    console.log(`\n🌐 Testing URL: ${SERVER_URL}`);
    console.log('='.repeat(50));

    // Test 1: Basic connectivity
    try {
      console.log('1. Testing basic connectivity...');
      const response = await fetch(SERVER_URL);
      console.log(`   ✅ Server is reachable. Status: ${response.status}`);
    } catch (error) {
      console.log(`   ❌ Server is not reachable: ${error.message}`);
      continue; // Try next URL
    }

  // Test 2: Health check
  try {
    console.log('\n2. Testing health check...');
    const response = await fetch(`${SERVER_URL}/health`);
    console.log(`   ✅ Health check. Status: ${response.status}`);
    const data = await response.text();
    console.log(`   Response: ${data}`);
  } catch (error) {
    console.log(`   ❌ Health check failed: ${error.message}`);
  }

  // Test 3: API health check
  try {
    console.log('\n3. Testing API health check...');
    const response = await fetch(`${SERVER_URL}/api/health`);
    console.log(`   ✅ API health check. Status: ${response.status}`);
    const data = await response.text();
    console.log(`   Response: ${data}`);
  } catch (error) {
    console.log(`   ❌ API health check failed: ${error.message}`);
  }

  // Test 4: Lanes endpoint (without auth)
  try {
    console.log('\n4. Testing lanes endpoint (without auth)...');
    const response = await fetch(`${SERVER_URL}/api/lanes`);
    console.log(`   Status: ${response.status}`);
    const data = await response.text();
    console.log(`   Response: ${data.substring(0, 200)}...`);
  } catch (error) {
    console.log(`   ❌ Lanes endpoint failed: ${error.message}`);
  }

  // Test 5: Login endpoint
  try {
    console.log('\n5. Testing login endpoint...');
    const response = await fetch(`${SERVER_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123'
      })
    });
    console.log(`   Status: ${response.status}`);
    const data = await response.text();
    console.log(`   Response: ${data.substring(0, 200)}...`);
  } catch (error) {
    console.log(`   ❌ Login endpoint failed: ${error.message}`);
  }

    console.log('\n🏁 Server connection test completed for this URL!');
  }

  console.log('\n🏁 All server connection tests completed!');
}

testServerConnection().catch(console.error);
