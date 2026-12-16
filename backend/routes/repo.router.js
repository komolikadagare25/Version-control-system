
const express = require("express");
const repoRouter = express.Router();
const repoController = require("../controllers/repoController.js");

repoRouter.post("/repo/create", repoController.createRepository);
repoRouter.get("/repo/all", repoController.getAllRepositories);

repoRouter.get("/repo/id/:id", repoController.getRepositoryById);
repoRouter.get("/repo/name/:name", repoController.getRepositoryByName);
repoRouter.get("/repo/user/:userId", repoController.fetchRepositoryForCurrentUser);

repoRouter.put("/repo/update/:id", repoController.updateRepository);
repoRouter.patch("/repo/toggle/:id", repoController.toggleRepositoryVisibility);
repoRouter.delete("/repo/:id", repoController.deleteRepository);

module.exports = repoRouter;
