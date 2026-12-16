
const mongoose = require("mongoose");

const Issue = require("../models/issueModel");
const Repository = require("../models/repoModel");

// CREATE ISSUE
const createIssue = async (req, res) => {
    try {
        const { title, description } = req.body;
        const { id } = req.params;

        if (!title || !description) {
            return res.status(400).json({
                message: "Title and description are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid Repository ID"
            });
        }

        const repository = await Repository.findById(id);

        if (!repository) {
            return res.status(404).json({
                message: "Repository not found"
            });
        }

        const issue = new Issue({
            title,
            description,
            repository: repository._id
        });

        const savedIssue = await issue.save();

        // Add issue reference to repository
        repository.issues.push(savedIssue._id);
        await repository.save();

        res.status(201).json({
            message: "Issue created successfully",
            issue: savedIssue
        });

    } catch (error) {
        console.error("Create issue error:", error);

        res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        });
    }
};


// UPDATE ISSUE BY ID
const updateIssueById = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid Issue ID"
            });
        }

        const updateFields = {};

        if (title !== undefined) updateFields.title = title;
        if (description !== undefined) updateFields.description = description;
        if (status !== undefined) updateFields.status = status;

        const issue = await Issue.findByIdAndUpdate(
            id,
            { $set: updateFields },
            { new: true, runValidators: true }
        );

        if (!issue) {
            return res.status(404).json({
                message: "Issue not found"
            });
        }

        res.status(200).json({
            message: "Issue updated successfully",
            issue
        });

    } catch (error) {
        console.error("Update issue error:", error);

        res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        });
    }
};


// DELETE ISSUE BY ID
const deleteIssueById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid Issue ID"
            });
        }

        const issue = await Issue.findByIdAndDelete(id);

        if (!issue) {
            return res.status(404).json({
                message: "Issue not found"
            });
        }

        // Remove issue reference from repository
        await Repository.findByIdAndUpdate(
            issue.repository,
            { $pull: { issues: issue._id } }
        );

        res.status(200).json({
            message: "Issue deleted successfully"
        });

    } catch (error) {
        console.error("Delete issue error:", error);

        res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        });
    }
};


// GET ALL ISSUES
const getAllIssues = async (req, res) => {
    try {
        const issues = await Issue.find({})
            .populate("repository", "name description");

        res.status(200).json(issues);

    } catch (error) {
        console.error("Fetch issues error:", error);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


module.exports = {
    createIssue,
    updateIssueById,
    deleteIssueById,
    getAllIssues
};
