const express = require('express');
const Course = require('../models/Course');
const Program = require('../models/Program');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/authorize');

const router = express.Router();
router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const courses = await Course.find().populate('program').sort({ createdAt: -1 });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: 'Unable to load courses', error });
  }
});

router.post('/', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const { code, title, programId, credits } = req.body;
    const program = await Program.findById(programId);
    if (!program) {
      return res.status(400).json({ message: 'Valid program is required' });
    }

    const course = new Course({ code, title, program: program._id, credits });
    const savedCourse = await course.save();
    res.status(201).json(await savedCourse.populate('program'));
  } catch (error) {
    res.status(400).json({ message: 'Failed to create course', error });
  }
});

router.put('/:id', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const { code, title, programId, credits } = req.body;
    const updateData = { code, title, credits };

    if (programId) {
      const program = await Program.findById(programId);
      if (!program) {
        return res.status(400).json({ message: 'Valid program is required' });
      }
      updateData.program = program._id;
    }

    const course = await Course.findByIdAndUpdate(req.params.id, updateData, { new: true }).populate('program');
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json(course);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update course', error });
  }
});

router.delete('/:id', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const deleted = await Course.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json({ message: 'Course deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete course', error });
  }
});

module.exports = router;
