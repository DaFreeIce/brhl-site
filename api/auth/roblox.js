const crypto = require('crypto');

const {
    REDIRECT_URI,
    createOAuthCookie,
    setOAuthCookie
} = require('../../lib/roblox-auth');

module.exports = (req, res) => {
    if (req.method !== 'GET') {
        return res.status(405).json({
            error: 'Method not allowed'
        });
    }

    const clientId = process.env.ROBLOX_CLIENT_ID;
    const clientSecret = process.env.ROBLOX_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        return res.status(500).json({
            error: 'Roblox OAuth is not configured'
        });
    }

    const state = crypto.randomBytes(32).toString('base64url');
    const nonce = crypto.randomBytes(32).toString('base64url');

    const verifier = crypto.randomBytes(32).toString('base64url');

    const challenge = crypto
        .createHash('sha256')
        .update(verifier)
        .digest('base64url');

    const cookie = createOAuthCookie({
        state,
        nonce,
        verifier,
        createdAt: Date.now()
    });

    setOAuthCookie(res, cookie);

    const authorizationUrl = new URL(
        'https://apis.roblox.com/oauth/v1/authorize'
    );

    authorizationUrl.searchParams.set('client_id', clientId);
    authorizationUrl.searchParams.set('redirect_uri', REDIRECT_URI);
    authorizationUrl.searchParams.set('response_type', 'code');
    authorizationUrl.searchParams.set('scope', 'openid profile');
    authorizationUrl.searchParams.set('state', state);
    authorizationUrl.searchParams.set('nonce', nonce);
    authorizationUrl.searchParams.set('code_challenge', challenge);
    authorizationUrl.searchParams.set('code_challenge_method', 'S256');

    res.status(302);
    res.setHeader('Location', authorizationUrl.toString());
    return res.end();
};