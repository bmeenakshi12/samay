/**
 * Vercel Serverless Function - VocalBridge Token Endpoint
 * This runs on Vercel's servers and securely calls the VocalBridge API
 */

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('[VocalBridge API] Fetching token...');

    // Call VocalBridge API with your secret API key (from environment variable)
    const response = await fetch('https://vocalbridgeai.com/api/v1/token', {
      method: 'POST',
      headers: {
        'X-API-Key': process.env.VOCALBRIDGE_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        participant_name: req.body?.participant_name || 'User',
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[VocalBridge API] Error:', response.status, errorText);
      return res.status(response.status).json({ 
        error: 'Failed to get token from VocalBridge',
        details: errorText 
      });
    }

    const data = await response.json();
    console.log('[VocalBridge API] Token generated successfully');

    // Return the token data to the frontend
    return res.status(200).json(data);

  } catch (error) {
    console.error('[VocalBridge API] Exception:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
}
