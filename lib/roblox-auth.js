const crypto = require('crypto');

const SITE_URL = 'https://brhl-site-dafreeice.vercel.app';
const REDIRECT_URI = `${SITE_URL}/api/auth/roblox/callback`;
const COOKIE_NAME = 'brhl_oauth';

function signPayload(payload) {
    return crypto
        .createHmac('sha256', process.env.ROBLOX_CLIENT_SECRET)
        .update(payload)
        .digest('base64url');
}

function createOAuthCookie(data) {
    const payload = Buffer
        .from(JSON.stringify(data))
        .toString('base64url');

    return `${payload}.${signPayload(payload)}`;
}

function verifyOAuthCookie(value) {
    if (!value || !process.env.ROBLOX_CLIENT_SECRET) {
        return null;
    }

    const parts = value.split('.');

    if (parts.length !== 2) return null;

    const [payload, signature] = parts;
    const expected = signPayload(payload);

    const a = Buffer.from(signature);
    const b = Buffer.from(expected);

    if (a.length !== b.length ||
        !crypto.timingSafeEqual(a, b)) {
        return null;
    }

    try {
        const data = JSON.parse(
            Buffer.from(payload, 'base64url').toString()
        );

        if (Date.now() - data.createdAt > 10 * 60 * 1000) {
            return null;
        }

        return data;
    } catch {
        return null;
    }
}

function getCookie(req, name) {
    const cookies = (req.headers.cookie || '').split(';');

    for (const cookie of cookies) {
        const separator = cookie.indexOf('=');

        if (separator === -1) continue;

        const key = cookie.slice(0, separator).trim();

        if (key === name) {
            return decodeURIComponent(
                cookie.slice(separator + 1).trim()
            );
        }
    }

    return null;
}

function setOAuthCookie(res, value) {
    res.setHeader(
        'Set-Cookie',
        `${COOKIE_NAME}=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`
    );
}

function clearOAuthCookie(res) {
    res.setHeader(
        'Set-Cookie',
        `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`
    );
}

module.exports = {
    SITE_URL,
    REDIRECT_URI,
    COOKIE_NAME,
    createOAuthCookie,
    verifyOAuthCookie,
    getCookie,
    setOAuthCookie,
    clearOAuthCookie
};