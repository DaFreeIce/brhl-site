module.exports = async (req, res) => {
    const username = String(req.query.username || '').trim();

    if (!username) {
        return res.status(400).send('Missing username');
    }

    try {
        // Find Roblox user ID
        const userResponse = await fetch(
            'https://users.roblox.com/v1/usernames/users',
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    usernames: [username],
                    excludeBannedUsers: true
                })
            }
        );

        if (!userResponse.ok) {
            return res.status(502).send('Roblox user lookup failed');
        }

        const userData = await userResponse.json();
        const user = userData.data?.[0];

        if (!user) {
            return res.status(404).send('Roblox user not found');
        }

        // Retrieve avatar headshot
        const avatarResponse = await fetch(
            `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${user.id}&size=150x150&format=Png&isCircular=false`
        );

        if (!avatarResponse.ok) {
            return res.status(502).send('Avatar lookup failed');
        }

        const avatarData = await avatarResponse.json();
        const avatarUrl = avatarData.data?.[0]?.imageUrl;

        if (!avatarUrl) {
            return res.status(404).send('Avatar unavailable');
        }

        // Redirect browser to Roblox's avatar image
        res.setHeader('Cahce-Control', 'public, max-age=3600');
        return res.redirect(302, avatarUrl);

    } catch (error) {
        console.error('Roblox avatar error:', error);
        return res.status(500).send('Unable to retrieve avatar');
    }
};