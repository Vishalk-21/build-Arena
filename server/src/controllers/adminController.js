// Admin Dashboard Controller
const getAdminDashboard = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            message: "Welcome to the Admin Dashboard",
            admin: {
                id: req.user.userId,
                role: req.user.role
            }
        });

    } catch (error) {
        console.error("Admin dashboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

module.exports = {
    getAdminDashboard
};