const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
    try {
        // 1. Get Authorization header
        const authHeader = req.headers.authorization;

        // 2. Check whether token exists
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, token missing"
            });
        }

        // 3. Extract token
        const token = authHeader.split(" ")[1];

        // 4. Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // 5. Store user information in request
        req.user = {
    userId: user._id,
    role: user.role
    };

        // 6. Continue to next middleware or controller
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Not authorized, invalid or expired token"
        });
    }
};

module.exports = protect;