const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { createApp } = require('./server');

function request(server, method, urlPath, body = null) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;

    const options = {
      hostname: '127.0.0.1',
      port: addr.port,
      path: urlPath,
      method,
      headers: {
        ...(payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload),
            }
          : {}),
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let parsed = data;
        try {
          parsed = JSON.parse(data);
        } catch (_) {
          // Keep raw string for HTML responses
        }
        resolve({ status: res.statusCode, body: parsed });
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uol-portal-test-'));
  const tempDataFile = path.join(tempDir, 'data.json');
  const app = createApp({ dataFilePath: tempDataFile });
  const server = app.listen(0, '127.0.0.1');

  let passed = 0;

  try {
    await new Promise((resolve) => server.once('listening', resolve));

    // 1. Static frontend check
    const homeRes = await request(server, 'GET', '/');
    assert.strictEqual(homeRes.status, 200, 'GET / should return 200');
    assert.ok(
      typeof homeRes.body === 'string' && homeRes.body.includes('University of Lahore (UOL)'),
      'GET / should serve UOL portal HTML',
    );
    passed += 1;
    console.log('PASS: GET / serves UOL frontend');

    // 2. Health check
    const healthRes = await request(server, 'GET', '/api/health');
    assert.strictEqual(healthRes.status, 200, 'GET /api/health should return 200');
    assert.strictEqual(healthRes.body.status, 'ok');
    passed += 1;
    console.log('PASS: GET /api/health returns ok');

    // 3. GET /api/items returns seeded UOL items and stats
    const listRes = await request(server, 'GET', '/api/items');
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.body.success, true);
    assert.ok(Array.isArray(listRes.body.items) && listRes.body.items.length >= 6);
    assert.ok(typeof listRes.body.stats.total === 'number');
    passed += 1;
    console.log('PASS: GET /api/items returns seeded items and stats');

    // 4. POST /api/items validates missing fields
    const badPostRes = await request(server, 'POST', '/api/items', { title: 'Incomplete' });
    assert.strictEqual(badPostRes.status, 400, 'Invalid POST /api/items should return 400');
    passed += 1;
    console.log('PASS: POST /api/items rejects incomplete payloads');

    // 5. POST /api/items creates and persists a new UOL item
    const createRes = await request(server, 'POST', '/api/items', {
      title: 'HP 65W Blue-Tip Laptop Adapter',
      type: 'lost',
      category: 'Electronics',
      location: 'CS Department',
      date: '2026-12-05',
      description: 'Left in CS Lab 2 after Algorithms class.',
      contactName: 'Zain Raza',
      contactInfo: 'zain.raza@student.uol.edu.pk',
    });
    assert.strictEqual(createRes.status, 201, 'POST /api/items should return 201');
    assert.strictEqual(createRes.body.item.status, 'Lost');
    assert.strictEqual(createRes.body.item.claimed, false);
    const createdId = createRes.body.item.id;

    // Verify persisted in data.json
    const savedOnDisk = JSON.parse(fs.readFileSync(tempDataFile, 'utf8'));
    assert.ok(savedOnDisk.some((entry) => entry.id === createdId), 'Item should persist in JSON store');
    passed += 1;
    console.log('PASS: POST /api/items creates and persists new item');

    // 6. PATCH /api/items/:id/claim updates status to Claimed
    const claimRes = await request(server, 'PATCH', `/api/items/${createdId}/claim`, {
      claimantNote: 'Collected from CS Lab 2 coordinator.',
    });
    assert.strictEqual(claimRes.status, 200);
    assert.strictEqual(claimRes.body.item.claimed, true);
    assert.strictEqual(claimRes.body.item.status, 'Claimed');
    passed += 1;
    console.log('PASS: PATCH /api/items/:id/claim marks item as Claimed');

    // 7. DELETE /api/items/:id removes the item
    const deleteRes = await request(server, 'DELETE', `/api/items/${createdId}`);
    assert.strictEqual(deleteRes.status, 200);
    assert.strictEqual(deleteRes.body.deletedId, createdId);

    const afterDeleteRes = await request(server, 'GET', '/api/items');
    assert.ok(
      !afterDeleteRes.body.items.some((entry) => entry.id === createdId),
      'Deleted item should no longer appear in GET /api/items',
    );
    passed += 1;
    console.log('PASS: DELETE /api/items/:id removes item and persists deletion');

    // 8. 404 check for non-existent item
    const missingClaimRes = await request(server, 'PATCH', '/api/items/non-existent-id/claim', {});
    assert.strictEqual(missingClaimRes.status, 404);
    passed += 1;
    console.log('PASS: PATCH /api/items/:id/claim returns 404 for unknown ID');

    console.log(`\nAll ${passed} API tests passed successfully.`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
