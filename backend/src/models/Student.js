const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    studentId: { type: String, required: true, unique: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    program: { type: mongoose.Schema.Types.ObjectId, ref: 'Program', required: true },
    grade: { type: String, required: true, trim: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Student', StudentSchema);
