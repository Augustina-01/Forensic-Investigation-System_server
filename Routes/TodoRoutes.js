const express = require('express');
const {
  getAllTodos,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
  toggleComplete
} = require('../Controllers/TodoController');
const { authenticateToken } = require('../Middleware/Auth');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

router.get('/', getAllTodos);
router.get('/:id', getTodoById);
router.post('/', createTodo);
router.put('/:id', updateTodo);
router.delete('/:id', deleteTodo);
router.patch('/:id/toggle', toggleComplete);

module.exports = router;