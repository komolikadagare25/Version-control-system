
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/userModel");

// SIGNUP
const signup = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase()
        });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            username,
            email: email.toLowerCase(),
            password: hashedPassword
        });

        await newUser.save();

        const token = jwt.sign(
            { userId: newUser._id },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.status(201).json({
            message: "User registered successfully",
            token,
            userId: newUser._id
        });

    } catch (error) {
        console.error("Signup error:", error);

        if (error.code === 11000) {
            return res.status(400).json({
                message: "Username or email already exists"
            });
        }

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// LOGIN
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(400).json({
                message: "Invalid email or password"
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(400).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.status(200).json({
            message: "Login successful",
            token,
            userId: user._id
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// GET ALL USERS
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find({})
            .select("-password");

        res.status(200).json(users);

    } catch (error) {
        console.error("Fetch users error:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// GET USER PROFILE
const getUserProfile = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid User ID"
            });
        }

        const user = await User.findById(id)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json(user);

    } catch (error) {
        console.error("Get profile error:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// UPDATE USER PROFILE
const updateUserProfile = async (req, res) => {
    try {
        const { id } = req.params;
        const { username, email, password } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid User ID"
            });
        }

        const updateFields = {};

        if (username !== undefined) {
            updateFields.username = username;
        }

        if (email !== undefined) {
            updateFields.email = email.toLowerCase();
        }

        if (password) {
            updateFields.password = await bcrypt.hash(password, 10);
        }

        const user = await User.findByIdAndUpdate(
            id,
            { $set: updateFields },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "Profile updated successfully",
            user
        });

    } catch (error) {
        console.error("Update profile error:", error);

        if (error.code === 11000) {
            return res.status(400).json({
                message: "Username or email already exists"
            });
        }

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// DELETE USER PROFILE
const deleteUserProfile = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid User ID"
            });
        }

        const user = await User.findByIdAndDelete(id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "User profile deleted successfully"
        });

    } catch (error) {
        console.error("Delete profile error:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


module.exports = {
    signup,
    login,
    getAllUsers,
    getUserProfile,
    updateUserProfile,
    deleteUserProfile
};
