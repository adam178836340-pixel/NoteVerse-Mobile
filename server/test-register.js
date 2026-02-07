const http = require('http');

// Configuration
const PORT = 3001; // Assuming default port
const HOST = 'localhost';

function registerUser(email, password) {
  const data = JSON.stringify({
    email,
    password
  });

  const options = {
    hostname: HOST,
    port: PORT,
    path: '/auth/register',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length
    }
  };

  const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    console.log(`HEADERS: ${JSON.stringify(res.headers)}`);

    let body = '';
    res.setEncoding('utf8');
    res.on('data', (chunk) => {
      body += chunk;
    });
    res.on('end', () => {
      console.log('BODY:', body);
    });
  });

  req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
  });

  // Write data to request body
  req.write(data);
  req.end();
}

// Test case 1: Valid registration
const timestamp = Date.now();
console.log(`Testing registration with email: test${timestamp}@example.com`);
registerUser(`test${timestamp}@example.com`, 'password123');
