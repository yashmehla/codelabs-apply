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
    trim: true,
    maxlength: 80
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
    required: [true, 'Department is required'],
    enum: ['Computer Science & Engineering', 'Information Technology', 'AI & Data Science', 'Electronics & Comm.', 'Other Engineering'],
    default: 'Computer Science & Engineering'
  },
  yearOfStudy: {
    type: String,
    required: [true, 'Year of study is required'],
    enum: ['1st Year (Batch of 2030)', '2nd Year (Batch of 2029)', '3rd Year (Batch of 2028)', '4th Year (Batch of 2027)'],
    default: '1st Year (Batch of 2030)'
  },
  primaryDomain: {
    type: String,
    required: [true, 'Primary domain track is required'],
    enum: [
      'AI & Machine Learning (Track 01)',
      'Development in MERN & Java (Track 02)',
      'Technical DSA in C++ & Java (Track 03)'
    ]
  },
  experienceLevel: {
    type: String,
    required: true,
    enum: ['Beginner (Passionate to learn)', 'Intermediate (Built projects / solved problems)', 'Advanced (Hackathons / Competitive coder)'],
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
    trim: true,
    maxlength: 1500
  },
  status: {
    type: String,
    enum: ['Pending Review', 'Shortlisted for Review', 'Inducted (Accepted)', 'Rejected'],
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
