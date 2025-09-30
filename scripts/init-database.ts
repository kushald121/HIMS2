// scripts/init-database.ts
import { adminDb } from '../src/lib/firebase/admin';
import { hashPassword } from '../src/lib/utils/hash';
import { v4 as uuidv4 } from 'uuid';

interface UserSeed {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'doctor' | 'nurse' | 'receptionist' | 'patient';
}

const seedUsers: UserSeed[] = [
  {
    email: 'admin@hims.com',
    password: 'Admin123!',
    firstName: 'System',
    lastName: 'Administrator',
    role: 'admin',
  },
  {
    email: 'dr.smith@hims.com',
    password: 'Doctor123!',
    firstName: 'John',
    lastName: 'Smith',
    role: 'doctor',
  },
  {
    email: 'nurse.jones@hims.com',
    password: 'Nurse123!',
    firstName: 'Sarah',
    lastName: 'Jones',
    role: 'nurse',
  },
  {
    email: 'reception@hims.com',
    password: 'Reception123!',
    firstName: 'Mary',
    lastName: 'Wilson',
    role: 'receptionist',
  },
  {
    email: 'patient@example.com',
    password: 'Patient123!',
    firstName: 'Jane',
    lastName: 'Doe',
    role: 'patient',
  },
];

async function initializeDatabase() {
  console.log('🚀 Initializing HIMS database...');

  try {
    // Check if admin user already exists
    const existingUsers = await adminDb.collection('users').limit(1).get();
    
    if (!existingUsers.empty) {
      console.log('⚠️  Database already initialized. Skipping seed data creation.');
      console.log('💡 To re-seed, manually delete the users collection first.');
      return;
    }

    console.log('📝 Creating seed users...');
    
    const batch = adminDb.batch();
    
    for (const userData of seedUsers) {
      const userId = uuidv4();
      const hashedPassword = await hashPassword(userData.password);
      
      const userDoc = adminDb.collection('users').doc(userId);
      
      batch.set(userDoc, {
        email: userData.email,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role,
        isActive: true,
        emailVerified: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      
      console.log(`✅ Prepared user: ${userData.email} (${userData.role})`);
    }
    
    // Commit the batch
    await batch.commit();
    
    console.log('🎉 Database initialization completed successfully!');
    console.log('\n📋 Seed Users Created:');
    console.log('='.repeat(50));
    
    seedUsers.forEach(user => {
      console.log(`Email: ${user.email}`);
      console.log(`Password: ${user.password}`);
      console.log(`Role: ${user.role}`);
      console.log('-'.repeat(30));
    });
    
    console.log('\n⚠️  IMPORTANT SECURITY NOTES:');
    console.log('1. Change all default passwords immediately in production');
    console.log('2. Disable or remove seed accounts that are not needed');
    console.log('3. Enable proper email verification in production');
    console.log('4. Set up proper backup and monitoring');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

async function createCollectionIndexes() {
  console.log('📇 Creating database indexes...');
  
  try {
    // Note: Firestore indexes are typically created through the Firebase Console
    // or using the Firebase CLI. This is just for documentation purposes.
    
    console.log('📝 Required indexes (create manually in Firebase Console):');
    console.log('1. users collection:');
    console.log('   - email (ASC)');
    console.log('   - role (ASC)');
    console.log('   - isActive (ASC)');
    console.log('   - createdAt (DESC)');
    console.log('');
    console.log('2. Composite indexes:');
    console.log('   - role (ASC), isActive (ASC), createdAt (DESC)');
    console.log('   - isActive (ASC), createdAt (DESC)');
    
  } catch (error) {
    console.error('❌ Index creation failed:', error);
  }
}

async function main() {
  await initializeDatabase();
  await createCollectionIndexes();
  
  console.log('\n🏁 Setup complete!');
  process.exit(0);
}

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

export { initializeDatabase, createCollectionIndexes };