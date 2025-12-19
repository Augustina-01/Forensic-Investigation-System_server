const Case = require('../Models/Case');

const getAllCases = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, priority, search } = req.query;
    const query = {};

    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (search) {
      query.$text = { $search: search };
    }

    if (req.user.role === 'public') {
      query.isPublic = true;
    }

    const cases = await Case.find(query)
      .populate('investigator', 'username firstName lastName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Case.countDocuments(query);

    res.json({
      cases,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getCaseById = async (req, res) => {
  try {
    const caseItem = await Case.findById(req.params.id)
      .populate('investigator', 'username firstName lastName')
      .populate('notes.author', 'username firstName lastName');

    if (!caseItem) {
      return res.status(404).json({ message: 'Case not found' });
    }

    if (req.user.role === 'public' && !caseItem.isPublic) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(caseItem);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const createCase = async (req, res) => {
  try {
    const caseData = {
      ...req.body,
      investigator: req.user._id,
      investigatorName: `${req.user.firstName} ${req.user.lastName}` || req.user.username
    };

    const newCase = new Case(caseData);
    await newCase.save();

    const populatedCase = await Case.findById(newCase._id)
      .populate('investigator', 'username firstName lastName');

    res.status(201).json({
      message: 'Case created successfully',
      case: populatedCase
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateCase = async (req, res) => {
  try {
    const caseItem = await Case.findById(req.params.id);

    if (!caseItem) {
      return res.status(404).json({ message: 'Case not found' });
    }

    if (req.user.role !== 'admin' && caseItem.investigator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const updatedCase = await Case.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('investigator', 'username firstName lastName');

    res.json({
      message: 'Case updated successfully',
      case: updatedCase
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deleteCase = async (req, res) => {
  try {
    const caseItem = await Case.findById(req.params.id);

    if (!caseItem) {
      return res.status(404).json({ message: 'Case not found' });
    }

    if (req.user.role !== 'admin' && caseItem.investigator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Case.findByIdAndDelete(req.params.id);

    res.json({ message: 'Case deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const matchClues = async (req, res) => {
  try {
    const { clues } = req.body;

    if (!clues || !Array.isArray(clues)) {
      return res.status(400).json({ message: 'Clues array is required' });
    }

    const query = {
      $or: clues.map(clue => ({
        clues: { $regex: clue, $options: 'i' }
      }))
    };

    if (req.user.role === 'public') {
      query.isPublic = true;
    }

    const matchingCases = await Case.find(query)
      .populate('investigator', 'username firstName lastName')
      .select('caseNumber title description clues suspect victim location threatLevel status');

    const matches = matchingCases.map(caseItem => {
      const matchedClues = caseItem.clues.filter(caseClue =>
        clues.some(inputClue =>
          caseClue.toLowerCase().includes(inputClue.toLowerCase()) ||
          inputClue.toLowerCase().includes(caseClue.toLowerCase())
        )
      );

      return {
        case: caseItem,
        matchScore: matchedClues.length,
        matchedClues,
        matchPercentage: ((matchedClues.length / clues.length) * 100).toFixed(2)
      };
    });

    matches.sort((a, b) => b.matchScore - a.matchScore);

    res.json({ matches });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getAllCases,
  getCaseById,
  createCase,
  updateCase,
  deleteCase,
  matchClues
};