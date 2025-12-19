const Todo = require('../Models/Todo');

const getAllTodos = async (req, res) => {
  try {
    const { page = 1, limit = 10, completed, priority, category } = req.query;
    const query = { createdBy: req.user._id };

    if (completed !== undefined) query.completed = completed === 'true';
    if (priority) query.priority = priority;
    if (category) query.category = category;

    const todos = await Todo.find(query)
      .populate('assignedTo', 'username firstName lastName')
      .populate('relatedCase', 'caseNumber title')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Todo.countDocuments(query);

    res.json({
      todos,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getTodoById = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id)
      .populate('assignedTo', 'username firstName lastName')
      .populate('createdBy', 'username firstName lastName')
      .populate('relatedCase', 'caseNumber title')
      .populate('notes.author', 'username firstName lastName');

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    if (todo.createdBy.toString() !== req.user._id.toString() && 
        (!todo.assignedTo || todo.assignedTo._id.toString() !== req.user._id.toString()) &&
        req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(todo);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const createTodo = async (req, res) => {
  try {
    const todoData = {
      ...req.body,
      createdBy: req.user._id
    };

    const newTodo = new Todo(todoData);
    await newTodo.save();

    const populatedTodo = await Todo.findById(newTodo._id)
      .populate('assignedTo', 'username firstName lastName')
      .populate('relatedCase', 'caseNumber title');

    res.status(201).json({
      message: 'Todo created successfully',
      todo: populatedTodo
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateTodo = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    if (todo.createdBy.toString() !== req.user._id.toString() && 
        (!todo.assignedTo || todo.assignedTo.toString() !== req.user._id.toString()) &&
        req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const updatedTodo = await Todo.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('assignedTo', 'username firstName lastName')
     .populate('relatedCase', 'caseNumber title');

    res.json({
      message: 'Todo updated successfully',
      todo: updatedTodo
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deleteTodo = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    if (todo.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Todo.findByIdAndDelete(req.params.id);

    res.json({ message: 'Todo deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const toggleComplete = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    if (todo.createdBy.toString() !== req.user._id.toString() && 
        (!todo.assignedTo || todo.assignedTo.toString() !== req.user._id.toString()) &&
        req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    todo.completed = !todo.completed;
    await todo.save();

    const populatedTodo = await Todo.findById(todo._id)
      .populate('assignedTo', 'username firstName lastName')
      .populate('relatedCase', 'caseNumber title');

    res.json({
      message: 'Todo status updated successfully',
      todo: populatedTodo
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getAllTodos,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
  toggleComplete
};