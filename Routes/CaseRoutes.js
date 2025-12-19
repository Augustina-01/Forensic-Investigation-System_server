const express = require('express');
const {
  getAllCases,
  getCaseById,
  createCase,
  updateCase,
  deleteCase,
  matchClues
} = require('../Controllers/CaseController');
const { authenticateToken, requireAdmin } = require('../Middleware/Auth');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Public and admin routes
router.get('/', getAllCases);
router.get('/:id', getCaseById);
router.post('/match-clues', matchClues);

// Admin/Investigator only routes
router.post('/', createCase);
router.put('/:id', updateCase);
router.delete('/:id', deleteCase);

module.exports = router;