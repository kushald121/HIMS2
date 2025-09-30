// scripts/cleanup-database.ts
import { adminDb } from '../src/lib/firebase/admin';

async function cleanupDatabase() {
  console.log('🧹 Starting database cleanup...');
  
  try {
    // Clean up inactive users older than 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const inactiveUsersQuery = await adminDb
      .collection('users')
      .where('isActive', '==', false)
      .where('deletedAt', '<=', thirtyDaysAgo.toISOString())
      .get();
    
    if (!inactiveUsersQuery.empty) {
      console.log(`🗑️  Found ${inactiveUsersQuery.size} inactive users to clean up`);
      
      const batch = adminDb.batch();
      
      inactiveUsersQuery.docs.forEach((doc: any) => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      console.log('✅ Cleaned up inactive users');
    } else {
      console.log('✅ No inactive users to clean up');
    }
    
    // Clean up old audit logs (older than 90 days)
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    
    const oldLogsQuery = await adminDb
      .collection('audit_logs')
      .where('timestamp', '<=', ninetyDaysAgo.toISOString())
      .limit(500) // Process in batches
      .get();
    
    if (!oldLogsQuery.empty) {
      console.log(`🗑️  Found ${oldLogsQuery.size} old audit logs to clean up`);
      
      const batch = adminDb.batch();
      
      oldLogsQuery.docs.forEach((doc: any) => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      console.log('✅ Cleaned up old audit logs');
    } else {
      console.log('✅ No old audit logs to clean up');
    }
    
    console.log('🎉 Database cleanup completed successfully!');
    
  } catch (error) {
    console.error('❌ Database cleanup failed:', error);
    process.exit(1);
  }
}

async function resetDatabase() {
  console.log('⚠️  DANGER: This will delete ALL data!');
  console.log('🛑 Waiting 5 seconds... Press Ctrl+C to cancel');
  
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  try {
    console.log('🗑️  Deleting all users...');
    
    const usersQuery = await adminDb.collection('users').get();
    
    if (!usersQuery.empty) {
      const batch = adminDb.batch();
      
      usersQuery.docs.forEach((doc: any) => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      console.log(`✅ Deleted ${usersQuery.size} users`);
    }
    
    console.log('🎉 Database reset completed!');
    
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    process.exit(1);
  }
}

async function main() {
  const command = process.argv[2];
  
  switch (command) {
    case 'cleanup':
      await cleanupDatabase();
      break;
    case 'reset':
      await resetDatabase();
      break;
    default:
      console.log('Usage:');
      console.log('  npm run db:cleanup   - Clean up old/inactive records');
      console.log('  npm run db:reset     - Reset entire database (DANGER!)');
      break;
  }
  
  process.exit(0);
}

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

export { cleanupDatabase, resetDatabase };