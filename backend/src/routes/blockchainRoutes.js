const express = require("express");
const blockchainController = require("../controllers/blockchainController");

const router = express.Router();

router.get("/status", blockchainController.getStatus);
router.get("/verify/:itemId", blockchainController.verifyItem);

module.exports = router;
