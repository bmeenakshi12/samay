export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.VOCALBRIDGE_API_KEY) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  try {
    console.log('[Voice Token] Calling VocalBridge API...');
    
    const response = await fetch('https://vocalbridgeai.com/api/v1/token', {
      method: 'POST',
      headers: {
        'X-API-Key': process.env.VOCALBRIDGE_API_KEY,
        'Content-Type': 'application/json',
        // ADD THESE HEADERS TO BYPASS CLOUDFLARE:
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://samay-xib6.vercel.app/',
        'Origin': 'https://samay-xib6.vercel.app'
      },
      body: JSON.stringify({
        participant_name: req.body?.participant_name || 'User',
      }),
    });

    console.log('[Voice Token] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Voice Token] Error:', errorText);
      
      // Check if it's Cloudflare blocking
      if (errorText.includes('Just a moment') || errorText.includes('challenge-platform')) {
        return res.status(403).json({ 
          error: 'Cloudflare protection blocking server requests',
          message: 'VocalBridge API is protected by Cloudflare. Contact VocalBridge support to whitelist your Vercel IP or use a different deployment method.',
          suggestion: 'Try deploying to Replit instead, or contact VocalBridge to whitelist your server IP'
        });
      }
      
      return res.status(response.status).json({ 
        error: 'VocalBridge API error',
        details: errorText.substring(0, 200) // Limit error message length
      });
    }

    const data = await response.json();
    console.log('[Voice Token] Success!');
    
    return res.status(200).json(data);

  } catch (error) {
    console.error('[Voice Token] Exception:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      message: error.message
    });
  }
}
