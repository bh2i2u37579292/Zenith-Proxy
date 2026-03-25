const https = require('https');
const http = require('http');
const url = require('url');

const PORT = process.env.PORT || 3000;

// CORS headers — allow requests from any origin
function setCORSHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

// Fetch from Yahoo Finance
function fetchFromYahoo(yahooUrl) {
  return new Promise((resolve, reject) => {
    const options = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Accept-Language': 'en-US,en;q=0.9',
      }
    };

    https.get(yahooUrl, options, (response) => {
      let data = '';
      response.on('data', chunk => data += chunk);
      response.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error('Failed to parse Yahoo Finance response'));
        }
      });
    }).on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  setCORSHeaders(res);

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsed = url.parse(req.url, true);
  const path = parsed.pathname;
  const query = parsed.query;

  // Health check
  if (path === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'Zenith Terminal Proxy' }));
    return;
  }

  // Route: /quote-summary/:ticker?modules=...
  if (path.startsWith('/quote-summary/')) {
    const ticker = path.replace('/quote-summary/', '').split('?')[0];
    const modules = query.modules || 'price';
    const yahooUrl = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${ticker}?modules=${modules}`;

    try {
      const data = await fetchFromYahoo(yahooUrl);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  // Route: /chart/:ticker?range=1y&interval=1d
  if (path.startsWith('/chart/')) {
    const ticker = path.replace('/chart/', '').split('?')[0];
    const range = query.range || '1y';
    const interval = query.interval || '1d';
    const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=${range}&interval=${interval}`;

    try {
      const data = await fetchFromYahoo(yahooUrl);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  // Route: /search?q=AAPL
  if (path === '/search') {
    const q = query.q || '';
    const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/search?q=${encodeURIComponent(q)}&newsCount=8`;

    try {
      const data = await fetchFromYahoo(yahooUrl);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Route not found' }));
});

server.listen(PORT, () => {
  console.log(`Zenith Terminal Proxy running on port ${PORT}`);
});
