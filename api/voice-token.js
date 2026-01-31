export default async function handler(req, res) {
  // CORS headers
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
    console.log('[Voice Token] Starting request...');
    console.log('[Voice Token] API Key exists:', !!process.env.VOCALBRIDGE_API_KEY);
    
    // Call VocalBridge API
    const response = await fetch('https://vocalbridgeai.com/api/v1/token', {
      method: 'POST',
      headers: {
        'X-API-Key': process.env.VOCALBRIDGE_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        participant_name: 'User',
      }),
    });

    console.log('[Voice Token] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Voice Token] Error:', errorText);
      return res.status(response.status).json({ 
        error: 'VocalBridge API error',
        status: response.status,
        details: errorText 
      });
    }

    const data = await response.json();
    console.log('[Voice Token] Success! Token generated');

    // Return the full response to frontend
    return res.status(200).json(data);

  } catch (error) {
    console.error('[Voice Token] Exception:', error.message);
    return res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
}
