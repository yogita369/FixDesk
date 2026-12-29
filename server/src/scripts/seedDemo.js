require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Complaint = require('../models/Complaint');

// Idempotent local demo seed for testing and UI screenshots.
// Pass DEMO_RESIDENT_EMAIL / DEMO_RESIDENT_PASSWORD in .env if desired.
async function seedDemo() {
  await connectDB(process.env.MONGO_URI);

  const admin = await User.findOne({ role: 'admin' });
  if (!admin) {
    console.error('No admin user found. Run `npm run seed:admin` first.');
    process.exitCode = 1;
    return;
  }

  const residentEmail = (process.env.DEMO_RESIDENT_EMAIL || 'aarav@fixdesk.local').toLowerCase();
  const residentPassword = process.env.DEMO_RESIDENT_PASSWORD || 'Resident@123';

  let resident = await User.findOne({ email: residentEmail });
  if (!resident) {
    const passwordHash = await bcrypt.hash(residentPassword, 10);
    resident = await User.create({
      name: 'Aarav Sharma',
      email: residentEmail,
      passwordHash,
      role: 'resident',
    });
    console.log(`Created demo resident: ${residentEmail}`);
  } else {
    console.log(`Using existing demo resident: ${residentEmail}`);
  }

  const sampleComplaints = [
    {
      title: 'Corridor tube light flickering on 3rd floor',
      description: 'The tube light outside Flat 304 flickers continuously after 7 PM.',
      category: 'Electrical',
      location: 'Block A - 3rd Floor Corridor',
      priority: 'Medium',
      status: 'Open',
      history: [
        { status: 'Open', changedBy: resident._id, note: 'Complaint submitted' },
      ],
    },
    {
      title: 'Water leakage under kitchen sink',
      description: 'Slow drip from the P-trap pipe whenever the tap runs.',
      category: 'Plumbing',
      location: 'Block B - Flat 202',
      priority: 'High',
      status: 'In Progress',
      assignedTo: 'Ramesh Verma (Plumber)',
      history: [
        { status: 'Open', changedBy: resident._id, note: 'Complaint submitted' },
        { status: 'In Progress', changedBy: admin._id, note: 'Assigned Ramesh; inspecting pipe joint' },
      ],
    },
    {
      title: 'Wi-Fi dropping near study lounge',
      description: 'Access point disconnects every 15 minutes in the ground-floor lounge.',
      category: 'Internet',
      location: 'Clubhouse - Study Lounge',
      priority: 'High',
      status: 'Resolved',
      assignedTo: 'Kiran IT Support',
      history: [
        { status: 'Open', changedBy: resident._id, note: 'Complaint submitted' },
        { status: 'In Progress', changedBy: admin._id, note: 'Reset router and updated firmware' },
        { status: 'Resolved', changedBy: admin._id, note: 'Tested stable connection for 2 hours' },
      ],
    },
    {
      title: 'Garbage bin overflow near Gate 2',
      description: 'Wet waste bin was not cleared during morning collection.',
      category: 'Cleaning',
      location: 'Gate 2 Waste Bay',
      priority: 'Low',
      status: 'Closed',
      assignedTo: 'Housekeeping Team B',
      history: [
        { status: 'Open', changedBy: resident._id, note: 'Complaint submitted' },
        { status: 'In Progress', changedBy: admin._id, note: 'Dispatched housekeeping team' },
        { status: 'Resolved', changedBy: admin._id, note: 'Area cleared and sanitized' },
        { status: 'Closed', changedBy: resident._id, note: 'Confirmed clean, thank you!' },
      ],
    },
    {
      title: 'Elevator door sensor sticking in Tower C',
      description: 'Door occasionally hesitates before closing on the 5th floor.',
      category: 'Other',
      location: 'Tower C - Lift 1',
      priority: 'High',
      status: 'Reopened',
      assignedTo: 'Lift Vendor Support',
      history: [
        { status: 'Open', changedBy: resident._id, note: 'Complaint submitted' },
        { status: 'In Progress', changedBy: admin._id, note: 'Technician cleaned sensor strip' },
        { status: 'Resolved', changedBy: admin._id, note: 'Tested 5 cycles successfully' },
        { status: 'Reopened', changedBy: resident._id, note: 'Stuck again twice this morning on floor 5' },
      ],
    },
    {
      title: 'Parking bay drainage clogged',
      description: 'Standing water near slot P-18 after cleaning wash.',
      category: 'Plumbing',
      location: 'Basement Parking - P18',
      priority: 'Medium',
      status: 'Open',
      history: [
        { status: 'Open', changedBy: resident._id, note: 'Complaint submitted' },
      ],
    },
  ];

  let inserted = 0;
  for (const data of sampleComplaints) {
    const exists = await Complaint.findOne({ title: data.title, createdBy: resident._id });
    if (!exists) {
      await Complaint.create({ ...data, createdBy: resident._id });
      inserted += 1;
    }
  }

  console.log(`Demo seed complete. Added ${inserted} new complaint(s).`);
}

seedDemo()
  .catch((err) => {
    console.error('Demo seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close().catch(() => {});
  });
