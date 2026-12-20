const crypto = require('crypto');

const {
    getCookie
} = require('../../lib/roblox-auth')

module.exports = async (req, res) => {
    if (req.method !== 'GET') {
        return res.status(405).json({
            error: 'Method not allowed'
        });
    }

    try {
        const sessionToken = getCookie(req, 'brhl_session');

        if (!sessionToken) {
            return res.status(200).json({
                authenticated: false
            });
        }

        const tokenHash = crypto
            .createHash('sha256')
            .update(sessionToken)
            .digest('hex');

        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SECRET_KEY;

        const headers = {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`
        };

        const sessionResponse = await fetch(
            `${supabaseUrl}/rest/v1/account_sessions?token_hash=eq.${tokenHash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=player_id&limit=1`,
            { headers }
        );

        if (!sessionResponse.ok) {
            throw new Error('Could not check login session.');
        }

        const sessions = await sessionResponse.json();

        if (!sessions.length) {
            return res.status(200).json({
                authenticated: false
            });
        }

        const playerId = sessions[0].player_id;

        const accountResponse = await fetch(
            `${supabaseUrl}/rest/v1/roblox_accounts?player_id=eq.${encodeURIComponent(playerId)}&select=username,display_name,avatar_url,roblox_user_id,verified_at&limit=1`,
            { headers }
        );

        if (!accountResponse.ok) {
            throw new Error('Could not retrieve Roblox account.');
        }

        const accounts = await accountResponse.json();

        if (!accounts.length) {
            return res.status(200).json({
                authenticated: false
            });
        }

        return res.status(200).json({
            authenticated: true,
            playerId,
            account: accounts[0]
        });

    } catch (error) {
        console.error('Account session error:', error);

        return res.status(500).json({
            error: 'Could not check account status.'
        });
    }
};