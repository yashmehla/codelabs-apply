const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  referenceId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true
  },
  collegeEmail: {
    type: String,
    required: [true, 'College email is required'],
    trim: true,
    lowercase: true,
    index: true
  },
  collegeRollNo: {
    type: String,
    required: [true, 'College Roll Number is required'],
    trim: true,
    uppercase: true,
    index: true
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  department: {
    type: String,
    trim: true,
    default: 'Computer Science & Engineering'
  },
  yearOfStudy: {
    type: String,
    trim: true,
    default: '1st Year (Batch of 2030)'
  },
  primaryDomain: {
    type: String,
    required: [true, 'Primary domain track is required'],
    trim: true
  },
  experienceLevel: {
    type: String,
    trim: true,
    default: 'Beginner (Passionate to learn)'
  },
  githubProfile: {
    type: String,
    trim: true,
    default: ''
  },
  leetcodeOrCodeforces: {
    type: String,
    trim: true,
    default: ''
  },
  statementOfPurpose: {
    type: String,
    required: [true, 'Statement of Purpose is required'],
    trim: true
  },
  status: {
    type: String,
    trim: true,
    default: 'Pending Review',
    index: true
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Application', applicationSchema);
