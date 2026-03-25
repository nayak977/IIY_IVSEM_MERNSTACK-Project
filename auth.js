const jwt = require('jsonwebtoken');

const JWT_SECRET = 'super-secret-key-123'; // In production, use environment variables

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer TOKEN"

    if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token.' });

        req.user = user;
        next();
    });
}

module.exports = { authenticateToken, JWT_SECRET };
