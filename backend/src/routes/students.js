const express = require('express');
const Student = require('../models/Student');
const Course = require('../models/Course');
const User = require('../models/User');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/authorize');

const router = express.Router();
router.use(authenticateToken);

router.get('/', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const students = await Student.find()
      .populate({ path: 'course', populate: { path: 'program' } })
      .populate('program')
      .populate('user')
      .sort({ createdAt: -1 });
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Unable to load students', error });
  }
});

router.get('/me', async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only student accounts can access their profile' });
    }

    const student = await Student.findOne({ user: req.user.id })
      .populate({ path: 'course', populate: { path: 'program' } })
      .populate('program')
      .populate('user');

    if (!student) {
      return res.status(404).json({ message: 'Student profile not found for this user' });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: 'Unable to load your student profile', error });
  }
});

router.post('/', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const { name, studentId, courseId, grade, userId } = req.body;
    const course = await Course.findById(courseId).populate('program');
    if (!course) {
      return res.status(400).json({ message: 'Valid course is required' });
    }

    const studentData = {
      name,
      studentId,
      course: course._id,
      program: course.program._id,
      grade
    };

    if (userId) {
      const user = await User.findById(userId);
      if (!user || user.role !== 'student') {
        return res.status(400).json({ message: 'Valid student user is required for binding' });
      }
      const existingUserBinding = await Student.findOne({ user: user._id });
      if (existingUserBinding) {
        return res.status(400).json({ message: 'That user is already linked to another student record' });
      }
      studentData.user = user._id;
    }

    const student = new Student(studentData);
    const savedStudent = await student.save();
    const populatedStudent = await Student.findById(savedStudent._id)
      .populate({ path: 'course', populate: { path: 'program' } })
      .populate('program')
      .populate('user');
    res.status(201).json(populatedStudent);
  } catch (error) {
    res.status(400).json({ message: 'Failed to create student', error });
  }
});

router.put('/:id', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const { name, studentId, courseId, grade, userId } = req.body;
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (courseId) {
      const course = await Course.findById(courseId).populate('program');
      if (!course) {
        return res.status(400).json({ message: 'Valid course is required' });
      }
      student.course = course._id;
      student.program = course.program._id;
    }

    if (name) {
      student.name = name;
    }

    if (studentId) {
      student.studentId = studentId;
    }

    if (grade) {
      student.grade = grade;
    }

    if (userId !== undefined) {
      if (userId) {
        const user = await User.findById(userId);
        if (!user || user.role !== 'student') {
          return res.status(400).json({ message: 'Valid student user is required for binding' });
        }
        const existingBinding = await Student.findOne({ user: user._id });
        if (existingBinding && existingBinding._id.toString() !== student._id.toString()) {
          return res.status(400).json({ message: 'That user is already linked to another student record' });
        }
        student.user = user._id;
      } else {
        student.user = undefined;
      }
    }

    await student.save();
    const updatedStudent = await Student.findById(student._id)
      .populate({ path: 'course', populate: { path: 'program' } })
      .populate('program')
      .populate('user');

    res.json(updatedStudent);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update student', error });
  }
});

router.delete('/:id', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json({ message: 'Student deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete student', error });
  }
});

module.exports = router;
