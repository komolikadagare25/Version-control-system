
const express = require("express");
const issueRouter = express.Router();

const issueController = require("../controllers/issueController");

issueRouter.post("/repo/:id/issues", issueController.createIssue);
issueRouter.get("/issues/all", issueController.getAllIssues);
issueRouter.put("/issues/:id", issueController.updateIssueById);
issueRouter.delete("/issues/:id", issueController.deleteIssueById);

module.exports = issueRouter;
