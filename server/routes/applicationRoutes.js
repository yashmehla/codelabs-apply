const express = require('express');
const router = express.Router();
const Application = require('../models/Application');
const connectDB = require('../config/db');
const applyRateLimiter = require('../middleware/rateLimiter');
const securityGuard = require('../middleware/securityGuard');
const authenticateAdmin = require('../middleware/auth');

const sanitize = (str) => {
  if (typeof str !== 'string') return '';
  return str.replace(/<[^>]*>?/gm, '').trim();
};

// POST /api/apply - Public candidate application endpoint
router.post('/apply', applyRateLimiter, securityGuard, async (req, res) => {
  try {
    // Ensure MongoDB connection is active
    await connectDB();

    const {
      fullName,
      collegeEmail,
      collegeRollNo,
      phone,
      department,
      yearOfStudy,
      primaryDomain,
      experienceLevel,
      githubProfile,
      leetcodeOrCodeforces,
      statementOfPurpose
    } = req.body;

    if (!fullName || !collegeEmail || !collegeRollNo || !primaryDomain || !statementOfPurpose) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all required fields (Full Name, Roll Number, Email, Domain, and Statement of Purpose).'
      });
    }

    const cleanEmail = sanitize(collegeEmail).toLowerCase();
    const cleanRollNo = sanitize(collegeRollNo).toUpperCase();

    // Check for duplicate application
    const existing = await Application.findOne({
      $or: [{ collegeRollNo: cleanRollNo }, { collegeEmail: cleanEmail }]
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `An application for Roll Number "${cleanRollNo}" or Email "${cleanEmail}" was already submitted (Ref ID: ${existing.referenceId}).`
      });
    }

    // Generate unique human-readable Reference ID (e.g. CL-2026-8492)
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const referenceId = `CL-2026-${randomDigits}`;

    const newApp = new Application({
      referenceId,
      fullName: sanitize(fullName),
      collegeEmail: cleanEmail,
      collegeRollNo: cleanRollNo,
      phone: sanitize(phone),
      department: sanitize(department) || 'Computer Science & Engineering',
      yearOfStudy: sanitize(yearOfStudy) || '1st Year (Batch of 2030)',
      primaryDomain: sanitize(primaryDomain),
      experienceLevel: sanitize(experienceLevel) || 'Beginner (Passionate to learn)',
      githubProfile: sanitize(githubProfile),
      leetcodeOrCodeforces: sanitize(leetcodeOrCodeforces),
      statementOfPurpose: sanitize(statementOfPurpose),
      status: 'Pending Review',
      submittedAt: new Date()
    });

    const saved = await newApp.save();

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully! Please retain your Reference ID.',
      referenceId: saved.referenceId,
      fullName: saved.fullName,
      primaryDomain: saved.primaryDomain,
      submittedAt: saved.submittedAt
    });
  } catch (error) {
    console.error('Error submitting application:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Database error processing application. Please check MongoDB Atlas connection.'
    });
  }
});

// GET /api/admin/applicants - Protected Admin Query
router.get('/admin/applicants', authenticateAdmin, async (req, res) => {
  try {
    await connectDB();
    const { domain, status, search, page = 1, limit = 50 } = req.query;

    const query = {};
    if (domain && domain !== 'all') {
      query.primaryDomain = { $regex: domain, $options: 'i' };
    }
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search) {
      const q = search.trim();
      query.$or = [
        { fullName: { $regex: q, $options: 'i' } },
        { collegeRollNo: { $regex: q, $options: 'i' } },
        { collegeEmail: { $regex: q, $options: 'i' } },
        { referenceId: { $regex: q, $options: 'i' } }
      ];
    }

    const total = await Application.countDocuments(query);
    const applicants = await Application.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit, 10))
      .lean();

    const totalAll = await Application.countDocuments({});
    const countAI = await Application.countDocuments({ primaryDomain: /AI/i });
    const countDev = await Application.countDocuments({ primaryDomain: /Development/i });
    const countDSA = await Application.countDocuments({ primaryDomain: /DSA/i });
    const countShortlisted = await Application.countDocuments({ status: /Shortlisted/i });

    res.json({
      success: true,
      data: applicants,
      stats: {
        totalAll,
        countAI,
        countDev,
        countDSA,
        countShortlisted
      },
      pagination: {
        total,
        page: parseInt(page, 10),
        pages: Math.ceil(total / limit) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching applicants:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error fetching applicants.' });
  }
});

// PUT /api/admin/applicants/:id/status - Update candidate status
router.put('/admin/applicants/:id/status', authenticateAdmin, async (req, res) => {
  try {
    await connectDB();
    const { id } = req.params;
    const { status } = req.body;

    const updated = await Application.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Applicant not found.' });
    }

    res.json({
      success: true,
      message: `Applicant status updated to "${status}".`,
      data: updated
    });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error updating status.' });
  }
});

// DELETE /api/admin/applicants/:id - Delete candidate
router.delete('/admin/applicants/:id', authenticateAdmin, async (req, res) => {
  try {
    await connectDB();
    const { id } = req.params;
    const deleted = await Application.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Applicant not found.' });
    }

    res.json({
      success: true,
      message: 'Application record removed successfully.'
    });
  } catch (error) {
    console.error('Error deleting applicant:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error deleting applicant.' });
  }
});

// GET /api/admin/export - Export to CSV
router.get('/admin/export', authenticateAdmin, async (req, res) => {
  try {
    await connectDB();
    const applicants = await Application.find({}).sort({ createdAt: -1 }).lean();

    const headers = [
      'Reference ID',
      'Full Name',
      'Roll Number',
      'Email',
      'Phone',
      'Department',
      'Year',
      'Primary Domain',
      'Experience Level',
      'GitHub Profile',
      'LeetCode/Codeforces',
      'Status',
      'Submitted Date',
      'Statement of Purpose'
    ];

    const rows = applicants.map(a => [
      `"${a.referenceId || ''}"`,
      `"${(a.fullName || '').replace(/"/g, '""')}"`,
      `"${a.collegeRollNo || ''}"`,
      `"${a.collegeEmail || ''}"`,
      `"${a.phone || ''}"`,
      `"${a.department || ''}"`,
      `"${a.yearOfStudy || ''}"`,
      `"${a.primaryDomain || ''}"`,
      `"${a.experienceLevel || ''}"`,
      `"${a.githubProfile || ''}"`,
      `"${a.leetcodeOrCodeforces || ''}"`,
      `"${a.status || ''}"`,
      `"${a.submittedAt ? new Date(a.submittedAt).toLocaleString() : ''}"`,
      `"${(a.statementOfPurpose || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="CodeLABS_Fall2026_Applicants.csv"');
    res.status(200).send(csvContent);
  } catch (error) {
    console.error('Error exporting CSV:', error);
    res.status(500).json({ success: false, message: 'Server error generating export.' });
  }
});

module.exports = router;
