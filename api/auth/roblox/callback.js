const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const {
    SITE_URL,
    REDIRECT_URI,
    COOKIE_NAME,
    verifyOAuthCookie,
    getCookie
} = require('../../../lib/roblox-auth');

const SESSION_COOKIE = 'brhl_session';

function clearOAuthCookie() {
    return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

function fail(res, message) {
    res.setHeader('Set-Cookie', clearOAuthCookie());
    res.writeHead(302, {
        Location: `${SITE_URL}/?roblox_error=${encodeURIComponent(message)}`
    });
    return res.end();
}

async function supabaseRequest(endpoint, options = {}) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;

    if (!url || !key) {
        throw new Error('Supabase is not configured.');
    }

    const response = await fetch(`${url}/rest/v1/${endpoint}`, {
        ...options,
        headers: {
            apikey: key,
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
            ...options.headers
        }
    });

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
        console.error('Supabase error:', data);
        throw new Error('Could not save your account.');
    }

    return data;
}

function getRoster() {
    const context = vm.createContext({ console });

    const files = [
        'league.js',
        'season1.js',
        'schedule.js',
        'players.js'
    ];

    for (const file of files) {
        const filePath = path.join(
            process.cwd(),
            'data',
            file
        );

        const code = fs.readFileSync(filePath, 'utf8');

        vm.runInContext(code, context, {
            filename: file,
            timeout: 5000
        });
    }

    return vm.runInContext('SEASONS.S1.players', context);
}

module.exports = async (req, res) => {
    if (req.method !== 'GET') {
        return res.status(405).json({
            error: 'Method not allowed'
        });
    }

    const oauthCookie = getCookie(req, COOKIE_NAME);
    const oauth = verifyOAuthCookie(oauthCookie);

    if (!oauth) {
        return fail(res, 'Your Roblox login expired. Please try again.');
    }

    const { code, state, error } = req.query;

    if (error) {
        return fail(res, 'Roblox authorization was cancelled.');
    }

    if (
        !state ||
        state.length !== oauth.state.length ||
        !crypto.timingSafeEqual(
            Buffer.from(state),
            Buffer.from(oauth.state)
        )
    ) {
        return fail(res, 'Roblox verification could not be confirmed.');
    }

    if (!code) {
        return fail(res, 'Roblox did not return an authorization code.');
    }

    try {
        // Exchange the authorization code for an access token.
        const tokenResponse = await fetch(
            'https://apis.roblox.com/oauth/v1/token',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: new URLSearchParams({
                    grant_type: 'authorization_code',
                    code,
                    client_id: process.env.ROBLOX_CLIENT_ID,
                    client_secret: process.env.ROBLOX_CLIENT_SECRET,
                    redirect_uri: REDIRECT_URI,
                    code_verifier: oauth.verifier
                })
            }
        );

        const tokens = await tokenResponse.json();

        if (!tokenResponse.ok || !tokens.access_token) {
            console.error('Roblox token error:', tokens);
            return fail(res, 'Roblox authorization failed. Please try again.');
        }

        // Retrieve the verified Roblox account.
        const userResponse = await fetch(
            'https://apis.roblox.com/oauth/v1/userinfo',
            {
                headers: {
                    Authorization: `Bearer ${tokens.access_token}`
                }
            }
        );

        const user = await userResponse.json();

        if (!userResponse.ok || !user.sub || !user.preferred_username) {
            console.error('Roblox userinfo error:', user);
            return fail(res, 'Could not verify your Roblox account.');
        }

        const username = user.preferred_username;

        // Match the Roblox username to the BRHL roster.
        const roster = getRoster();

        const rosterPlayer = roster.find((player) =>
            String(player.robloxUsername || '').toLowerCase() ===
            username.toLowerCase()
        );

        if (!rosterPlayer) {
            return fail(
                res,
                'Your Roblox username was not found on the BRHL roster.'
            );
        }

        const robloxUserId = String(user.sub);

        // Check whether this Roblox account is already connected.
        const existingAccounts = await supabaseRequest(
            `roblox_accounts?roblox_user_id=eq.${encodeURIComponent(robloxUserId)}&select=player_id&limit=1`
        );

        let playerId;

        if (existingAccounts.length > 0) {
            playerId = existingAccounts[0].player_id;

            // Refresh the saved Roblox account information.
            await supabaseRequest(
                `roblox_accounts?roblox_user_id=eq.${encodeURIComponent(robloxUserId)}`,
                {
                    method: 'PATCH',
                    headers: {
                        Prefer: 'return=minimal'
                    },
                    body: JSON.stringify({
                        username,
                        display_name: user.name || username,
                        avatar_url: user.picture || null,
                        verified_at: new Date().toISOString()
                    })
                }
            );
        } else {
            // Create a BRHL account record.
            const newPlayers = await supabaseRequest('players', {
                method: 'POST',
                headers: {
                    Prefer: 'return=representation'
                },
                body: JSON.stringify({})
            });

            if (!newPlayers || !newPlayers[0]?.id) {
                throw new Error('Could not create your BRHL account.');
            }

            playerId = newPlayers[0].id;

            await supabaseRequest('roblox_accounts', {
                method: 'POST',
                headers: {
                    Prefer: 'return=minimal'
                },
                body: JSON.stringify({
                    player_id: playerId,
                    roblox_user_id: robloxUserId,
                    username,
                    display_name: user.name || username,
                    avatar_url: user.picture || null,
                    verified_at: new Date().toISOString()
                })
            });
        }

        // Create a BRHL login session.
        const sessionToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto
            .createHash('sha256')
            .update(sessionToken)
            .digest('hex');

        const expiresAt = new Date(
            Date.now() + 30 * 24 * 60 * 60 * 1000
        ).toISOString();

        await supabaseRequest('account_sessions', {
            method: 'POST',
            headers: {
                Prefer: 'return=minimal'
            },
            body: JSON.stringify({
                player_id: playerId,
                token_hash: tokenHash,
                expires_at: expiresAt,
                last_used_at: new Date().toISOString()
            })
        });

        // Keep the session token in an HttpOnly cookie.
        res.setHeader('Set-Cookie', [
            clearOAuthCookie(),
            `${SESSION_COOKIE}=${sessionToken}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`
        ]);

        res.writeHead(302, {
            Location: `${SITE_URL}/?roblox=connected`
        });

        return res.end();

    } catch (error) {
        console.error('Roblox callback error:', error);
        return fail(res, 'Something went wrong connecting your Roblox account.');
    }
};