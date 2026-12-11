const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {

        // Check whether user role is allowed
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource"
            });
        }

        // User has the required role
        next();
    };
};

module.exports = authorizeRoles;