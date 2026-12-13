require('dotenv').config();
const { createPool } = require('./lib/db');
const pool = createPool();
if (!pool) { console.error('DATABASE_URL not set'); process.exit(1); }

async function seedSchedules() {
  try {
    // First clear old robotics / FBLA entries to keep schedules clean
    await pool.query("DELETE FROM busy_schedules WHERE title LIKE '%Robotics%' OR title LIKE '%FBLA%'");

    const schedules = [
      { title: 'VEX Robotics Practice & Autonomous Coding', day: 'Tuesday', start: '07:45', end: '08:45', desc: 'Tuesday morning robotics build team' },
      { title: 'VEX Robotics Practice & Autonomous Coding', day: 'Thursday', start: '07:45', end: '08:45', desc: 'Thursday morning robotics build team' },
      { title: 'FBLA Morning Chapter Officer Meeting', day: 'Thursday', start: '08:00', end: '08:30', desc: 'Thursday morning FBLA officer meeting' }
    ];

    for (const s of schedules) {
      await pool.query(
        `INSERT INTO busy_schedules (title, day_of_week, start_time, end_time, description)
         VALUES ($1, $2, $3, $4, $5)`,
        [s.title, s.day, s.start, s.end, s.desc]
      );
      console.log(`✓ Added recurring busy block: ${s.title} on ${s.day} (${s.start} - ${s.end})`);
    }

    console.log('\n🎉 Recurring Robotics & FBLA schedules successfully added to DB!');
  } catch (err) {
    console.error('Error seeding schedules:', err);
  } finally {
    await pool.end();
  }
}

seedSchedules();
