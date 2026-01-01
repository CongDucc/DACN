import mongoose from 'mongoose';
import connectDB from '../server/db/mongodb';
import User from '../server/models/user.model';

/**
 * Seed initial data: CHỈ tạo 1 Admin account đầu tiên
 * Admin sẽ tự tạo các accounts khác qua giao diện
 */
async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    await connectDB();

    // ========== SEED ADMIN USER ==========
    console.log('\n👤 Creating Admin account...');

    const adminUser = {
      userID: 1,
      username: 'admin',
      password: 'admin123', // Will be hashed by pre-save hook
      fullName: 'Administrator',
      email: 'admin@wms.com',
      roleID: 1, // Admin role
      mobilePhone: '0123456789',
      isActive: true,
    };

    const existingAdmin = await User.findOne({ username: 'admin' });
    if (existingAdmin) {
      console.log('   ⚠️  Admin user already exists!');
      console.log('   ℹ️  You can login with: admin / admin123');
    } else {
      await User.create(adminUser);
      console.log('   ✅ Created admin user successfully!');
      console.log('   ℹ️  Username: admin');
      console.log('   ℹ️  Password: admin123');
    }

    // ========== SUMMARY ==========
    console.log('\n📊 Summary:');
    const userCount = await User.countDocuments();
    console.log(`   Total Users: ${userCount}`);

    console.log('\n✅ Database seeding completed!\n');
    console.log('🔑 Login: admin / admin123');
    console.log('💡 Use admin account to create other users via UI\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Run seed
seedDatabase();
