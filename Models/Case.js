const mongoose = require('mongoose');

const CaseSchema = new mongoose.Schema({
  caseNumber: {
    type: String,
    required: [true, 'Case number is required'],
    unique: true,
    trim: true,
    uppercase: true,
    match: [/^FIS-\d{4}-\d{3}$/, 'Case number must follow format: FIS-YYYY-XXX']
  },
  title: {
    type: String,
    required: [true, 'Case title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
    minlength: [5, 'Title must be at least 5 characters']
  },
  description: {
    type: String,
    required: [true, 'Case description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters'],
    minlength: [10, 'Description must be at least 10 characters']
  },
  status: {
    type: String,
    enum: {
      values: ['Active', 'Under Investigation', 'Closed', 'Cold Case', 'Pending Review'],
      message: 'Status must be Active, Under Investigation, Closed, Cold Case, or Pending Review'
    },
    default: 'Active'
  },
  priority: {
    type: String,
    enum: {
      values: ['Low', 'Medium', 'High', 'Critical'],
      message: 'Priority must be Low, Medium, High, or Critical'
    },
    default: 'Medium'
  },
  threatLevel: {
    type: String,
    enum: {
      values: ['Low', 'Medium', 'High', 'Critical'],
      message: 'Threat level must be Low, Medium, High, or Critical'
    },
    default: 'Low'
  },
  category: {
    type: String,
    enum: ['Theft', 'Assault', 'Fraud', 'Cybercrime', 'Murder', 'Robbery', 'Vandalism', 'Other'],
    default: 'Other'
  },
  clues: [{
    type: String,
    trim: true,
    maxlength: [500, 'Each clue cannot exceed 500 characters']
  }],
  evidence: [{
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Evidence description cannot exceed 500 characters']
    },
    type: {
      type: String,
      enum: ['Physical', 'Digital', 'Testimonial', 'Documentary', 'Other'],
      default: 'Other'
    },
    collectedBy: {
      type: String,
      trim: true
    },
    collectionDate: {
      type: Date,
      default: Date.now
    },
    chainOfCustody: [{
      handler: String,
      timestamp: { type: Date, default: Date.now },
      action: String,
      notes: String
    }]
  }],
  suspect: {
    name: {
      type: String,
      trim: true,
      default: 'Unknown',
      maxlength: [100, 'Suspect name cannot exceed 100 characters']
    },
    age: {
      type: Number,
      min: [0, 'Age cannot be negative'],
      max: [150, 'Age cannot exceed 150']
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', 'Unknown'],
      default: 'Unknown'
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    lastKnownLocation: {
      type: String,
      trim: true,
      maxlength: [200, 'Location cannot exceed 200 characters']
    },
    criminalHistory: [{
      offense: String,
      date: Date,
      jurisdiction: String,
      outcome: String
    }],
    aliases: [{
      type: String,
      trim: true
    }],
    identificationMarks: [{
      type: String,
      trim: true
    }]
  },
  victim: {
    name: {
      type: String,
      trim: true,
      maxlength: [100, 'Victim name cannot exceed 100 characters']
    },
    age: {
      type: Number,
      min: [0, 'Age cannot be negative'],
      max: [150, 'Age cannot exceed 150']
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', 'Unknown'],
      default: 'Unknown'
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    contactInfo: {
      phone: String,
      email: String,
      address: String
    },
    relationship: {
      type: String,
      trim: true,
      maxlength: [100, 'Relationship cannot exceed 100 characters']
    }
  },
  location: {
    address: {
      type: String,
      trim: true,
      maxlength: [300, 'Address cannot exceed 300 characters']
    },
    coordinates: {
      latitude: {
        type: Number,
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90']
      },
      longitude: {
        type: Number,
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180']
      }
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Location description cannot exceed 500 characters']
    },
    type: {
      type: String,
      enum: ['Residential', 'Commercial', 'Public', 'Vehicle', 'Online', 'Other'],
      default: 'Other'
    }
  },
  investigator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Investigator is required']
  },
  investigatorName: {
    type: String,
    trim: true,
    maxlength: [100, 'Investigator name cannot exceed 100 characters']
  },
  dateReported: {
    type: Date,
    default: Date.now,
    required: [true, 'Date reported is required']
  },
  dateOccurred: {
    type: Date,
    validate: {
      validator: function(v) {
        return !v || v <= new Date();
      },
      message: 'Date occurred cannot be in the future'
    }
  },
  dateClosed: {
    type: Date,
    validate: {
      validator: function(v) {
        return !v || v >= this.dateReported;
      },
      message: 'Date closed cannot be before date reported'
    }
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
    maxlength: [50, 'Each tag cannot exceed 50 characters']
  }],
  attachments: [{
    filename: {
      type: String,
      required: true
    },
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
    },
    description: String
  }],
  notes: [{
    content: {
      type: String,
      required: true,
      maxlength: [2000, 'Note cannot exceed 2000 characters']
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
      enum: ['General', 'Interview', 'Evidence', 'Follow-up', 'Update'],
      default: 'General'
    },
    isPrivate: {
      type: Boolean,
      default: false
    }
  }],
  timeline: [{
    event: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    description: String,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  relatedCases: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Case'
  }],
  isPublic: {
    type: Boolean,
    default: false
  },
  isClosed: {
    type: Boolean,
    default: false
  },
  closureReason: {
    type: String,
    trim: true,
    maxlength: [500, 'Closure reason cannot exceed 500 characters']
  },
  assignedTeam: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['Lead Investigator', 'Assistant', 'Forensic Expert', 'Analyst', 'Other'],
      default: 'Assistant'
    },
    assignedDate: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
CaseSchema.index({ 
  title: 'text', 
  description: 'text', 
  clues: 'text',
  'suspect.name': 'text',
  'victim.name': 'text',
  tags: 'text'
});
CaseSchema.index({ caseNumber: 1 });
CaseSchema.index({ status: 1 });
CaseSchema.index({ priority: 1 });
CaseSchema.index({ threatLevel: 1 });
CaseSchema.index({ investigator: 1 });
CaseSchema.index({ dateReported: -1 });
CaseSchema.index({ isPublic: 1 });
CaseSchema.index({ category: 1 });

// Virtual for case age in days
CaseSchema.virtual('ageInDays').get(function() {
  return Math.floor((new Date() - this.dateReported) / (1000 * 60 * 60 * 24));
});

// Virtual for case duration (if closed)
CaseSchema.virtual('durationInDays').get(function() {
  if (this.dateClosed) {
    return Math.floor((this.dateClosed - this.dateReported) / (1000 * 60 * 60 * 24));
  }
  return null;
});

// Auto-generate case number if not provided
CaseSchema.pre('save', async function(next) {
  if (!this.caseNumber) {
    const year = new Date().getFullYear();
    const count = await this.constructor.countDocuments({
      caseNumber: new RegExp(`^FIS-${year}-`)
    });
    this.caseNumber = `FIS-${year}-${String(count + 1).padStart(3, '0')}`;
  }
  
  // Auto-set investigator name if not provided
  if (this.investigator && !this.investigatorName) {
    const User = mongoose.model('User');
    const investigator = await User.findById(this.investigator);
    if (investigator) {
      this.investigatorName = investigator.fullName || investigator.username;
    }
  }
  
  // Update closure status
  this.isClosed = this.status === 'Closed';
  
  // Add timeline entry for status changes
  if (this.isModified('status')) {
    this.timeline.push({
      event: `Status changed to ${this.status}`,
      description: `Case status updated to ${this.status}`,
      performedBy: this.investigator
    });
  }
  
  next();
});

// Static method to get case statistics
CaseSchema.statics.getStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: null,
        totalCases: { $sum: 1 },
        activeCases: {
          $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] }
        },
        closedCases: {
          $sum: { $cond: [{ $eq: ['$status', 'Closed'] }, 1, 0] }
        },
        criticalCases: {
          $sum: { $cond: [{ $eq: ['$threatLevel', 'Critical'] }, 1, 0] }
        },
        highPriorityCases: {
          $sum: { $cond: [{ $eq: ['$priority', 'High'] }, 1, 0] }
        }
      }
    }
  ]);

  const statusStats = await this.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);

  const priorityStats = await this.aggregate([
    { $group: { _id: '$priority', count: { $sum: 1 } } }
  ]);

  const threatStats = await this.aggregate([
    { $group: { _id: '$threatLevel', count: { $sum: 1 } } }
  ]);

  return {
    overview: stats[0] || {
      totalCases: 0,
      activeCases: 0,
      closedCases: 0,
      criticalCases: 0,
      highPriorityCases: 0
    },
    byStatus: statusStats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {}),
    byPriority: priorityStats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {}),
    byThreatLevel: threatStats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {})
  };
};

// Static method to search cases
CaseSchema.statics.searchCases = function(query, options = {}) {
  const {
    page = 1,
    limit = 10,
    status,
    priority,
    threatLevel,
    category,
    investigator,
    isPublic
  } = options;

  const searchQuery = {};

  if (query) {
    searchQuery.$text = { $search: query };
  }

  if (status) searchQuery.status = status;
  if (priority) searchQuery.priority = priority;
  if (threatLevel) searchQuery.threatLevel = threatLevel;
  if (category) searchQuery.category = category;
  if (investigator) searchQuery.investigator = investigator;
  if (isPublic !== undefined) searchQuery.isPublic = isPublic;

  return this.find(searchQuery)
    .populate('investigator', 'username firstName lastName')
    .sort({ dateReported: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
};

module.exports = mongoose.model('Case', CaseSchema);