import mongoose from 'mongoose';
import User from '../src/models/User.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

async function runVerification() {
  console.log('====================================================');
  console.log('🧪 HACKFORGE USER MODEL VERIFICATION SUITE');
  console.log('====================================================\n');

  // Test 1: Successful Model Import
  console.log('Test 1: Model Import & Instantiation');
  assert(typeof User === 'function', 'User model imported successfully');
  assert(User.modelName === 'User', 'Model name is "User"');

  // Test 2: Valid User Document Validation
  console.log('\nTest 2: Valid User Document Validation');
  const validUser = new User({
    name: '  Aditya Raj  ',
    email: '  Aditya.Dev@EXAMPLE.com  ',
    passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890',
    role: 'USER',
    avatar: 'https://github.com/adiii637.png',
    bio: 'Fullstack developer passionate about microservices & hackathons',
    github: 'https://github.com/adiii637',
    linkedin: 'https://linkedin.com/in/adiii637',
    skills: [
      { name: 'JavaScript', proficiency: 'EXPERT', yearsExperience: 3 },
      { name: 'Node.js', proficiency: 'ADVANCED', yearsExperience: 2 },
      { name: 'MongoDB', proficiency: 'INTERMEDIATE', yearsExperience: 2 },
      { name: 'Docker', proficiency: 'BEGINNER', yearsExperience: 1 },
    ],
    interests: ['AI', 'Web3', 'Open Source', 'AI'], // Notice duplicate 'AI' to test deduplication
    availability: 'AVAILABLE',
  });

  const validationError = validUser.validateSync();
  assert(!validationError, 'Valid user document passed validation with 0 errors');
  assert(validUser.name === 'Aditya Raj', 'Name was properly trimmed');
  assert(validUser.email === 'aditya.dev@example.com', 'Email was trimmed and lowercased');
  assert(validUser.role === 'USER', 'Role defaulted to "USER"');
  assert(validUser.isActive === true, 'isActive defaulted to true');
  assert(validUser.availability === 'AVAILABLE', 'Availability is "AVAILABLE"');
  assert(validUser.skills.length === 4, 'All 4 skills preserved');
  assert(validUser.interests.length === 3, 'Interests deduplicated from 4 to 3 items');

  // Test 3: Required Fields Validation
  console.log('\nTest 3: Required Fields Enforcement');
  const emptyUser = new User({});
  const emptyError = emptyUser.validateSync();
  assert(!!emptyError, 'Empty user correctly triggered validation error');
  assert(!!emptyError.errors['name'], 'Validation caught missing "name"');
  assert(!!emptyError.errors['email'], 'Validation caught missing "email"');
  assert(!!emptyError.errors['passwordHash'], 'Validation caught missing "passwordHash"');

  // Test 4: Email Regex Validation
  console.log('\nTest 4: Invalid Email Format Rejection');
  const invalidEmailUser = new User({
    name: 'Dev User',
    email: 'not-a-valid-email',
    passwordHash: 'dummyhash',
  });
  const emailError = invalidEmailUser.validateSync();
  assert(!!emailError.errors['email'], 'Invalid email format was rejected by regex validator');

  // Test 5: Invalid Enum for Role
  console.log('\nTest 5: Invalid Role Rejection');
  const invalidRoleUser = new User({
    name: 'Admin User',
    email: 'admin@hackforge.io',
    passwordHash: 'dummyhash',
    role: 'SUPER_ADMIN', // Invalid role
  });
  const roleError = invalidRoleUser.validateSync();
  assert(!!roleError.errors['role'], 'Invalid role "SUPER_ADMIN" was rejected');

  // Test 6: Invalid Enum for Availability
  console.log('\nTest 6: Invalid Availability Rejection');
  const invalidAvailUser = new User({
    name: 'Dev User',
    email: 'avail@hackforge.io',
    passwordHash: 'dummyhash',
    availability: 'VACATION', // Invalid enum
  });
  const availError = invalidAvailUser.validateSync();
  assert(!!availError.errors['availability'], 'Invalid availability "VACATION" was rejected');

  // Test 7: Invalid Skill Proficiency Enum
  console.log('\nTest 7: Invalid Skill Proficiency Enum');
  const invalidSkillUser = new User({
    name: 'Skill User',
    email: 'skills@hackforge.io',
    passwordHash: 'dummyhash',
    skills: [{ name: 'React', proficiency: 'GOD_MODE', yearsExperience: 2 }],
  });
  const skillError = invalidSkillUser.validateSync();
  assert(
    !!skillError.errors['skills.0.proficiency'],
    'Invalid proficiency "GOD_MODE" was rejected'
  );

  // Test 8: Negative Years of Experience Rejection
  console.log('\nTest 8: Negative Experience Rejection');
  const negativeExpUser = new User({
    name: 'Exp User',
    email: 'exp@hackforge.io',
    passwordHash: 'dummyhash',
    skills: [{ name: 'Go', proficiency: 'BEGINNER', yearsExperience: -2 }],
  });
  const expError = negativeExpUser.validateSync();
  assert(
    !!expError.errors['skills.0.yearsExperience'],
    'Negative years of experience (-2) was rejected'
  );

  // Test 9: Duplicate Skills Prevention
  console.log('\nTest 9: Duplicate Skills Prevention');
  const dupSkillUser = new User({
    name: 'Dup User',
    email: 'dup@hackforge.io',
    passwordHash: 'dummyhash',
    skills: [
      { name: 'Node.js', proficiency: 'ADVANCED', yearsExperience: 2 },
      { name: 'node.js', proficiency: 'BEGINNER', yearsExperience: 1 }, // Duplicate case-insensitive
    ],
  });
  const dupSkillError = dupSkillUser.validateSync();
  assert(
    !!dupSkillError.errors['skills'],
    'Duplicate skill name ("Node.js" and "node.js") was rejected'
  );

  // Test 10: passwordHash Security Configuration
  console.log('\nTest 10: Password Hash Security Configuration');
  const passwordHashField = User.schema.paths['passwordHash'];
  assert(passwordHashField.options.select === false, 'passwordHash has select: false configured');

  // Test 11: Schema Indexes Inspection
  console.log('\nTest 11: Schema Indexes Verification');
  const indexes = User.schema.indexes();
  const indexFields = indexes.map((idx) => Object.keys(idx[0])[0]);
  assert(indexFields.includes('email'), 'Unique index configured for email');
  assert(indexFields.includes('skills.name'), 'Multi-key index configured for skills.name');
  assert(indexFields.includes('availability'), 'Index configured for availability');
  assert(indexFields.includes('role'), 'Index configured for role');

  // Test 12: Actual MongoDB Connection Ping (Non-destructive check)
  console.log('\nTest 12: Live Database Connection Check');
  const mongoUri =
    process.env.AUTH_USER_DB_URI ||
    'mongodb://hackforge_admin:hackforge_secret_pass@localhost:27018/hackforge_auth_user?authSource=admin';

  try {
    const conn = await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
    const pingResult = await conn.connection.db.admin().ping();
    assert(pingResult.ok === 1, `Connected to MongoDB database "${conn.connection.name}"`);
    await mongoose.disconnect();
  } catch (err) {
    console.error(`  ❌ Live DB ping failed: ${err.message}`);
    failed++;
  }

  console.log('\n====================================================');
  console.log(`📊 SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runVerification();
