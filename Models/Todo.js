const mongoose = require('mongoose');

const TodoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Todo title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
    minlength: [3, 'Title must be at least 3 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  completed: {
    type: Boolean,
    default: false
  },
  priority: {
    type: String,
    enum: {
      values: ['Low', 'Medium', 'High', 'Critical'],
      message: 'Priority must be Low, Medium, High, or Critical'
    },
    default: 'Medium'
  },
  status: {
    type: String,
    enum: {
      values: ['Pending', 'In Progress', 'Completed', 'Cancelled', 'On Hold'],
      message: 'Status must be Pending, In Progress, Completed, Cancelled, or On Hold'
    },
    default: 'Pending'
  },
  dueDate: {
    type: Date,
    validate: {
      validator: function(v) {
        return !v || v >= new Date();
      },
      message: 'Due date cannot be in the past'
    }
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Creator is required']
  },
  relatedCase: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Case'
  },
  category: {
    type: String,
    enum: {
      values: ['Investigation', 'Evidence', 'Interview', 'Report', 'Follow-up', 'Research', 'Administrative', 'Other'],
      message: 'Category must be Investigation, Evidence, Interview, Report, Follow-up, Research, Administrative, or Other'
    },
    default: 'Other'
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
    maxlength: [30, 'Each tag cannot exceed 30 characters']
  }],
  completedAt: {
    type: Date
  },
  startedAt: {
    type: Date
  },
  estimatedHours: {
    type: Number,
    min: [0, 'Estimated hours cannot be negative'],
    max: [1000, 'Estimated hours cannot exceed 1000']
  },
  actualHours: {
    type: Number,
    min: [0, 'Actual hours cannot be negative'],
    max: [1000, 'Actual hours cannot exceed 1000']
  },
  notes: [{
    content: {
      type: String,
      required: true,
      maxlength: [1000, 'Note cannot exceed 1000 characters']
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    type: {
      type: String,
      enum: ['Progress', 'Issue', 'Solution', 'General'],
      default: 'General'
    }
  }],
  attachments: [{
    filename: String,
    originalName: String,
    path: String,
    size: Number,
    mimetype: String,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadDate: {
      type: Date,
      default: Date.now
    }
  }],
  subtasks: [{
    title: {
      type: String,
      required: true,
      maxlength: [100, 'Subtask title cannot exceed 100 characters']
    },
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date,
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  reminders: [{
    date: {
      type: Date,
      required: true
    },
    message: {
      type: String,
      maxlength: [200, 'Reminder message cannot exceed 200 characters']
    },
    sent: {
      type: Boolean,
      default: false
    }
  }],
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Todo'
  }],
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurrencePattern: {
    type: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'yearly']
    },
    interval: {
      type: Number,
      min: 1,
      default: 1
    },
    endDate: Date
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  archivedAt: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
TodoSchema.index({ createdBy: 1 });
TodoSchema.index({ assignedTo: 1 });
TodoSchema.index({ relatedCase: 1 });
TodoSchema.index({ completed: 1 });
TodoSchema.index({ priority: 1 });
TodoSchema.index({ dueDate: 1 });
TodoSchema.index({ category: 1 });
TodoSchema.index({ status: 1 });
TodoSchema.index({ tags: 1 });
TodoSchema.index({ isArchived: 1 });

// Virtual for overdue status
TodoSchema.virtual('isOverdue').get(function() {
  return this.dueDate && this.dueDate < new Date() && !this.completed;
});

// Virtual for days until due
TodoSchema.virtual('daysUntilDue').get(function() {
  if (!this.dueDate) return null;
  const diffTime = this.dueDate - new Date();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for completion percentage of subtasks
TodoSchema.virtual('subtaskProgress').get(function() {
  if (!this.subtasks || this.subtasks.length === 0) return 0;
  const completedSubtasks = this.subtasks.filter(subtask => subtask.completed).length;
  return Math.round((completedSubtasks / this.subtasks.length) * 100);
});

// Virtual for time spent vs estimated
TodoSchema.virtual('timeEfficiency').get(function() {
  if (!this.estimatedHours || !this.actualHours) return null;
  return Math.round((this.estimatedHours / this.actualHours) * 100);
});

// Pre-save middleware
TodoSchema.pre('save', function(next) {
  // Update completedAt when todo is marked as completed
  if (this.isModified('completed')) {
    if (this.completed) {
      this.completedAt = new Date();
      this.status = 'Completed';
    } else {
      this.completedAt = undefined;
      this.status = this.status === 'Completed' ? 'Pending' : this.status;
    }
  }

  // Update status based on completion
  if (this.isModified('status')) {
    if (this.status === 'Completed') {
      this.completed = true;
      this.completedAt = this.completedAt || new Date();
    } else if (this.status === 'In Progress' && !this.startedAt) {
      this.startedAt = new Date();
    }
  }

  // Archive completed todos older than 30 days
  if (this.completed && this.completedAt) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    if (this.completedAt < thirtyDaysAgo && !this.isArchived) {
      this.isArchived = true;
      this.archivedAt = new Date();
    }
  }

  next();
});

// Static method to get todo statistics
TodoSchema.statics.getStats = async function(userId) {
  const baseQuery = userId ? { createdBy: userId } : {};
  
  const stats = await this.aggregate([
    { $match: baseQuery },
    {
      $group: {
        _id: null,
        totalTodos: { $sum: 1 },
        completedTodos: {
          $sum: { $cond: [{ $eq: ['$completed', true] }, 1, 0] }
        },
        pendingTodos: {
          $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] }
        },
        inProgressTodos: {
          $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] }
        },
        overdueTodos: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $lt: ['$dueDate', new Date()] },
                  { $eq: ['$completed', false] }
                ]
              },
              1,
              0
            ]
          }
        },
        highPriorityTodos: {
          $sum: { $cond: [{ $eq: ['$priority', 'High'] }, 1, 0] }
        },
        criticalTodos: {
          $sum: { $cond: [{ $eq: ['$priority', 'Critical'] }, 1, 0] }
        }
      }
    }
  ]);

  const categoryStats = await this.aggregate([
    { $match: baseQuery },
    { $group: { _id: '$category', count: { $sum: 1 } } }
  ]);

  const priorityStats = await this.aggregate([
    { $match: baseQuery },
    { $group: { _id: '$priority', count: { $sum: 1 } } }
  ]);

  return {
    overview: stats[0] || {
      totalTodos: 0,
      completedTodos: 0,
      pendingTodos: 0,
      inProgressTodos: 0,
      overdueTodos: 0,
      highPriorityTodos: 0,
      criticalTodos: 0
    },
    byCategory: categoryStats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {}),
    byPriority: priorityStats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {})
  };
};

// Static method to get overdue todos
TodoSchema.statics.getOverdueTodos = function(userId) {
  const query = {
    dueDate: { $lt: new Date() },
    completed: false,
    isArchived: false
  };
  
  if (userId) {
    query.$or = [
      { createdBy: userId },
      { assignedTo: userId }
    ];
  }

  return this.find(query)
    .populate('createdBy', 'username firstName lastName')
    .populate('assignedTo', 'username firstName lastName')
    .populate('relatedCase', 'caseNumber title')
    .sort({ dueDate: 1 });
};

// Static method to get upcoming todos
TodoSchema.statics.getUpcomingTodos = function(userId, days = 7) {
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);

  const query = {
    dueDate: { 
      $gte: new Date(),
      $lte: endDate
    },
    completed: false,
    isArchived: false
  };
  
  if (userId) {
    query.$or = [
      { createdBy: userId },
      { assignedTo: userId }
    ];
  }

  return this.find(query)
    .populate('createdBy', 'username firstName lastName')
    .populate('assignedTo', 'username firstName lastName')
    .populate('relatedCase', 'caseNumber title')
    .sort({ dueDate: 1 });
};

module.exports = mongoose.model('Todo', TodoSchema);