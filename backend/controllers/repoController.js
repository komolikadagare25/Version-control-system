
const dotenv = require("dotenv");
dotenv.config();

const mongoose = require("mongoose");

const Issue = require("../models/issueModel");
const repoModel = require("../models/repoModel");
const userModel = require("../models/userModel");

// CREATE REPOSITORY
const createRepository = async (req, res) => {
    const {
        owner,
        name,
        issues,
        content,
        description,
        visibility
    } = req.body;

    try {
        if (!name) {
            return res.status(400).json({
                error: "Repository Name Required!!"
            });
        }

        if (!owner || !mongoose.Types.ObjectId.isValid(owner)) {
            return res.status(400).json({
                error: "Invalid User Id"
            });
        }

        // Verify that owner exists
        const user = await userModel.findById(owner);

        if (!user) {
            return res.status(404).json({
                error: "Owner not found. Please provide an existing User ID."
            });
        }

        // Validate issue IDs if provided
        if (issues && issues.length > 0) {
            if (!Array.isArray(issues)) {
                return res.status(400).json({
                    error: "Issues must be an array"
                });
            }

            for (const issueId of issues) {
                if (!mongoose.Types.ObjectId.isValid(issueId)) {
                    return res.status(400).json({
                        error: "Invalid Issue ID"
                    });
                }

                const issueExists = await Issue.findById(issueId);

                if (!issueExists) {
                    return res.status(404).json({
                        error: `Issue not found: ${issueId}`
                    });
                }
            }
        }

        const newRepository = new repoModel({
            name,
            description,
            content: content || [],
            visibility: visibility ?? true,
            owner: user._id,
            issues: issues || []
        });

        const result = await newRepository.save();

        // Add repository to user's repositories array
        user.repositories.push(result._id);
        await user.save();

        res.status(201).json({
            message: "Repository Created",
            repositoryID: result._id
        });

    } catch (error) {
        console.error("Error creating repository:", error);

        res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        });
    }
};


// GET ALL REPOSITORIES
const getAllRepositories = async (req, res) => {
    try {
        const repositories = await repoModel.find({})
            .populate("owner", "username email")
            .populate("issues");

        res.status(200).json(repositories);

    } catch (error) {
        console.error("Error fetching repositories:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// GET REPOSITORY BY ID
const getRepositoryById = async (req, res) => {
    const { id } = req.params;

    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid Repository ID"
            });
        }

        const repository = await repoModel.findById(id)
            .populate("owner", "username email")
            .populate("issues");

        if (!repository) {
            return res.status(404).json({
                message: "Repository not found"
            });
        }

        res.status(200).json(repository);

    } catch (error) {
        console.error("Error fetching repository:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// GET REPOSITORY BY NAME
const getRepositoryByName = async (req, res) => {
    const { name } = req.params;

    try {
        const repository = await repoModel.findOne({ name })
            .populate("owner", "username email")
            .populate("issues");

        if (!repository) {
            return res.status(404).json({
                message: "Repository not found"
            });
        }

        res.status(200).json(repository);

    } catch (error) {
        console.error("Error fetching repository by name:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// GET REPOSITORIES FOR CURRENT USER
const fetchRepositoryForCurrentUser = async (req, res) => {
    const { userId } = req.params;

    try {
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid User ID"
            });
        }

        const repositories = await repoModel.find({
            owner: userId
        })
            .populate("owner", "username email")
            .populate("issues");

        res.status(200).json(repositories);

    } catch (error) {
        console.error("Error fetching user repositories:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// UPDATE REPOSITORY
const updateRepository = async (req, res) => {
    const { id } = req.params;

    const {
        name,
        description,
        content,
        visibility
    } = req.body;

    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid Repository ID"
            });
        }

        const updateFields = {};

        if (name !== undefined) updateFields.name = name;
        if (description !== undefined) updateFields.description = description;
        if (content !== undefined) updateFields.content = content;
        if (visibility !== undefined) updateFields.visibility = visibility;

        const repository = await repoModel.findByIdAndUpdate(
            id,
            { $set: updateFields },
            { new: true, runValidators: true }
        );

        if (!repository) {
            return res.status(404).json({
                message: "Repository not found"
            });
        }

        res.status(200).json({
            message: "Repository updated successfully",
            repository
        });

    } catch (error) {
        console.error("Error updating repository:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// TOGGLE REPOSITORY VISIBILITY
const toggleRepositoryVisibility = async (req, res) => {
    const { id } = req.params;

    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid Repository ID"
            });
        }

        const repository = await repoModel.findById(id);

        if (!repository) {
            return res.status(404).json({
                message: "Repository not found"
            });
        }

        repository.visibility = !repository.visibility;

        await repository.save();

        res.status(200).json({
            message: "Repository visibility updated",
            visibility: repository.visibility
        });

    } catch (error) {
        console.error("Error toggling visibility:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


// DELETE REPOSITORY
const deleteRepository = async (req, res) => {
    const { id } = req.params;

    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid Repository ID"
            });
        }

        const repository = await repoModel.findByIdAndDelete(id);

        if (!repository) {
            return res.status(404).json({
                message: "Repository not found"
            });
        }

        // Remove repository reference from owner
        await userModel.findByIdAndUpdate(
            repository.owner,
            { $pull: { repositories: repository._id } }
        );

        res.status(200).json({
            message: "Repository deleted successfully"
        });

    } catch (error) {
        console.error("Error deleting repository:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


module.exports = {
    createRepository,
    getAllRepositories,
    getRepositoryById,
    getRepositoryByName,
    fetchRepositoryForCurrentUser,
    updateRepository,
    toggleRepositoryVisibility,
    deleteRepository
};
