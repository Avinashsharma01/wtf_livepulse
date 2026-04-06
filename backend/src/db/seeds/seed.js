const pool = require('../pool');

// ============================================================
// EXACT GYM DATA FROM SPEC
// ============================================================
const GYMS = [
  { name: 'WTF Gyms - Lajpat Nagar', city: 'New Delhi', capacity: 220, opens_at: '05:30', closes_at: '22:30' },
  { name: 'WTF Gyms - Connaught Place', city: 'New Delhi', capacity: 180, opens_at: '06:00', closes_at: '22:00' },
  { name: 'WTF Gyms - Bandra West', city: 'Mumbai', capacity: 300, opens_at: '05:00', closes_at: '23:00' },
  { name: 'WTF Gyms - Powai', city: 'Mumbai', capacity: 250, opens_at: '05:30', closes_at: '22:30' },
  { name: 'WTF Gyms - Indiranagar', city: 'Bengaluru', capacity: 200, opens_at: '05:30', closes_at: '22:00' },
  { name: 'WTF Gyms - Koramangala', city: 'Bengaluru', capacity: 180, opens_at: '06:00', closes_at: '22:00' },
  { name: 'WTF Gyms - Banjara Hills', city: 'Hyderabad', capacity: 160, opens_at: '06:00', closes_at: '22:00' },
  { name: 'WTF Gyms - Sector 18 Noida', city: 'Noida', capacity: 140, opens_at: '06:00', closes_at: '21:30' },
  { name: 'WTF Gyms - Salt Lake', city: 'Kolkata', capacity: 120, opens_at: '06:00', closes_at: '21:00' },
  { name: 'WTF Gyms - Velachery', city: 'Chennai', capacity: 110, opens_at: '06:00', closes_at: '21:00' },
];

// Member distribution per gym (from spec)
const MEMBER_DISTRIBUTION = [
  { count: 650, monthly: 0.50, quarterly: 0.30, annual: 0.20, activePercent: 0.88 },
  { count: 550, monthly: 0.40, quarterly: 0.40, annual: 0.20, activePercent: 0.85 },
  { count: 750, monthly: 0.40, quarterly: 0.40, annual: 0.20, activePercent: 0.90 },
  { count: 600, monthly: 0.40, quarterly: 0.40, annual: 0.20, activePercent: 0.87 },
  { count: 550, monthly: 0.40, quarterly: 0.40, annual: 0.20, activePercent: 0.89 },
  { count: 500, monthly: 0.40, quarterly: 0.40, annual: 0.20, activePercent: 0.86 },
  { count: 450, monthly: 0.50, quarterly: 0.30, annual: 0.20, activePercent: 0.84 },
  { count: 400, monthly: 0.60, quarterly: 0.25, annual: 0.15, activePercent: 0.82 },
  { count: 300, monthly: 0.60, quarterly: 0.30, annual: 0.10, activePercent: 0.80 },
  { count: 250, monthly: 0.60, quarterly: 0.30, annual: 0.10, activePercent: 0.78 },
];

// Pricing from spec
const PLAN_PRICES = { monthly: 1499, quarterly: 3999, annual: 11999 };
const PLAN_DURATIONS = { monthly: 30, quarterly: 90, annual: 365 };

// Hourly traffic multipliers from spec
const HOURLY_MULTIPLIERS = {
  0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0.6,
  6: 0.6, 7: 1.0, 8: 1.0, 9: 1.0, 10: 0.4,
  11: 0.4, 12: 0.3, 13: 0.3, 14: 0.2, 15: 0.2,
  16: 0.2, 17: 0.9, 18: 0.9, 19: 0.9, 20: 0.9,
  21: 0.35, 22: 0.35, 23: 0
};

// Day-of-week multipliers from spec (0=Sunday, 6=Saturday)
const DAY_MULTIPLIERS = [0.45, 1.0, 0.95, 0.90, 0.95, 0.85, 0.70];

// Indian first and last names for realistic data
const FIRST_NAMES = [
  'Rahul', 'Priya', 'Ankit', 'Neha', 'Arjun', 'Sneha', 'Vikram', 'Pooja', 'Ravi', 'Divya',
  'Amit', 'Kavita', 'Sanjay', 'Rina', 'Deepak', 'Sonal', 'Karan', 'Meera', 'Nikhil', 'Aisha',
  'Rohit', 'Swati', 'Varun', 'Nisha', 'Gaurav', 'Jaya', 'Manish', 'Tanvi', 'Suresh', 'Anjali',
  'Aditya', 'Shreya', 'Rajesh', 'Pallavi', 'Mohan', 'Komal', 'Sachin', 'Shikha', 'Vivek', 'Garima',
  'Ashish', 'Ruchi', 'Pankaj', 'Simran', 'Tarun', 'Bhavna', 'Akash', 'Tanya', 'Dhruv', 'Aditi',
  'Harsh', 'Namita', 'Mayank', 'Ritika', 'Ajay', 'Megha', 'Vishal', 'Sonali', 'Pranav', 'Aarti',
  'Siddharth', 'Madhuri', 'Kunal', 'Rupa', 'Tushar', 'Sapna', 'Dev', 'Juhi', 'Sameer', 'Kriti',
  'Aman', 'Preeti', 'Ishaan', 'Disha', 'Yash', 'Ananya', 'Shubham', 'Nikita', 'Raghav', 'Sakshi',
  'Sahil', 'Mausam', 'Kabir', 'Trisha', 'Naveen', 'Aparna', 'Rohan', 'Chetna', 'Abhinav', 'Lavanya',
  'Kartik', 'Surbhi', 'Mihir', 'Rashmi', 'Pranay', 'Vasundhara', 'Aryan', 'Mansi', 'Vikas', 'Payal'
];

const LAST_NAMES = [
  'Sharma', 'Mehta', 'Verma', 'Gupta', 'Patel', 'Singh', 'Kumar', 'Joshi', 'Reddy', 'Iyer',
  'Nair', 'Rao', 'Das', 'Bose', 'Mukherjee', 'Chakraborty', 'Banerjee', 'Kapoor', 'Malhotra', 'Ahuja',
  'Srivastava', 'Mishra', 'Pandey', 'Tiwari', 'Dubey', 'Saxena', 'Agarwal', 'Bhatt', 'Thakur', 'Chauhan',
  'Yadav', 'Jain', 'Shah', 'Desai', 'Kulkarni', 'Patil', 'Naik', 'Choudhary', 'Rastogi', 'Bhatia',
  'Arora', 'Khanna', 'Sethi', 'Grover', 'Tandon', 'Bajaj', 'Dhawan', 'Mehra', 'Oberoi', 'Soni'
];

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function generatePhone() {
  const prefix = randomItem(['9', '8', '7']);
  let num = prefix;
  for (let i = 0; i < 9; i++) num += Math.floor(Math.random() * 10);
  return num;
}

// ============================================================
// SEED FUNCTIONS
// ============================================================

async function seedGyms(client) {
  console.log('Seeding gyms... ');
  const gymIds = [];
  for (const gym of GYMS) {
    const result = await client.query(
      `INSERT INTO gyms (name, city, capacity, opens_at, closes_at, status)
       VALUES ($1, $2, $3, $4, $5, 'active')
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [gym.name, gym.city, gym.capacity, gym.opens_at, gym.closes_at]
    );
    if (result.rows.length > 0) {
      gymIds.push(result.rows[0].id);
    }
  }

  // If gyms already exist, fetch their IDs
  if (gymIds.length === 0) {
    const existing = await client.query('SELECT id FROM gyms ORDER BY created_at');
    return existing.rows.map(r => r.id);
  }

  console.log(`  ✓ ${gymIds.length} gyms created`);
  return gymIds;
}

async function seedMembers(client, gymIds) {
  console.log('Seeding 5,000 members...');
  const now = new Date();
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  const ninetyOneDaysAgo = new Date(now.getTime() - 91 * 24 * 60 * 60 * 1000);
  const oneEightyDaysAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
  const usedEmails = new Set();
  let totalInserted = 0;

  for (let gymIdx = 0; gymIdx < gymIds.length; gymIdx++) {
    const gymId = gymIds[gymIdx];
    const dist = MEMBER_DISTRIBUTION[gymIdx];
    const batch = [];

    for (let i = 0; i < dist.count; i++) {
      const firstName = randomItem(FIRST_NAMES);
      const lastName = randomItem(LAST_NAMES);
      const name = `${firstName} ${lastName}`;

      let email;
      do {
        email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${randomInt(1, 9999)}@gmail.com`;
      } while (usedEmails.has(email));
      usedEmails.add(email);

      const phone = generatePhone();

      // Plan type distribution
      const planRoll = Math.random();
      let plan_type;
      if (planRoll < dist.monthly) plan_type = 'monthly';
      else if (planRoll < dist.monthly + dist.quarterly) plan_type = 'quarterly';
      else plan_type = 'annual';

      // 80% new, 20% renewal
      const member_type = Math.random() < 0.8 ? 'new' : 'renewal';
      if (member_type === 'renewal' && plan_type === 'annual') {
        plan_type = Math.random() < 0.5 ? 'monthly' : 'quarterly';
      }

      // Status distribution
      const statusRoll = Math.random();
      let status;
      if (statusRoll < dist.activePercent) status = 'active';
      else if (statusRoll < dist.activePercent + 0.08) status = 'inactive';
      else status = 'frozen';

      // Joined date
      let joined_at;
      if (member_type === 'renewal') {
        joined_at = randomDate(oneEightyDaysAgo, ninetyOneDaysAgo);
      } else {
        joined_at = randomDate(ninetyDaysAgo, now);
      }

      // Plan expires at
      const durationDays = PLAN_DURATIONS[plan_type];
      const plan_expires_at = new Date(joined_at.getTime() + durationDays * 24 * 60 * 60 * 1000);

      batch.push({ name, email, phone, plan_type, member_type, status, joined_at, plan_expires_at, gymId });
    }

    // Batch insert in chunks of 500
    for (let batchStart = 0; batchStart < batch.length; batchStart += 500) {
      const chunk = batch.slice(batchStart, batchStart + 500);
      const values = [];
      const params = [];
      chunk.forEach((m, idx) => {
        const offset = idx * 9;
        values.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6}, $${offset + 7}, $${offset + 8}, $${offset + 9})`);
        params.push(m.gymId, m.name, m.email, m.phone, m.plan_type, m.member_type, m.status, m.joined_at.toISOString(), m.plan_expires_at.toISOString());
      });

      await client.query(
        `INSERT INTO members (gym_id, name, email, phone, plan_type, member_type, status, joined_at, plan_expires_at)
         VALUES ${values.join(', ')}
         ON CONFLICT DO NOTHING`,
        params
      );
      totalInserted += chunk.length;
    }
  }

  console.log(`  ✓ ${totalInserted} members created`);
}

async function seedCheckins(client, gymIds) {
  console.log('Seeding ~270,000 check-in records (90 days)...');
  const now = new Date();
  let totalCheckins = 0;

  // Get all members grouped by gym
  for (let gymIdx = 0; gymIdx < gymIds.length; gymIdx++) {
    const gymId = gymIds[gymIdx];
    const gymCapacity = GYMS[gymIdx].capacity;
    const gymName = GYMS[gymIdx].name;

    const membersResult = await client.query(
      `SELECT id, status FROM members WHERE gym_id = $1`,
      [gymId]
    );
    const activeMembers = membersResult.rows.filter(m => m.status === 'active');
    const allMembers = membersResult.rows;

    // Generate 90 days of historical checkins
    for (let dayOffset = 89; dayOffset >= 1; dayOffset--) {
      const date = new Date(now.getTime() - dayOffset * 24 * 60 * 60 * 1000);
      const dayOfWeek = date.getDay(); // 0=Sunday
      const dayMultiplier = DAY_MULTIPLIERS[dayOfWeek];

      // Target ~30 checkins per gym per day on average (300/10 gyms adjusted)
      // But we need ~270k total / 10 gyms / 90 days = ~300 per gym per day
      const baseCheckinsPerDay = Math.round((gymCapacity * 1.5) * dayMultiplier);
      const batch = [];

      for (let hour = 0; hour < 24; hour++) {
        const hourlyMultiplier = HOURLY_MULTIPLIERS[hour] || 0;
        if (hourlyMultiplier === 0) continue;

        const hourlyCheckins = Math.round(baseCheckinsPerDay * hourlyMultiplier / 4.7); // normalize by total weight

        for (let c = 0; c < hourlyCheckins; c++) {
          const member = randomItem(activeMembers.length > 0 ? activeMembers : allMembers);
          const minute = randomInt(0, 59);
          const second = randomInt(0, 59);

          const checkedIn = new Date(date);
          checkedIn.setHours(hour, minute, second, 0);

          // All historical checkins have checked_out
          const durationMin = randomInt(45, 90);
          const checkedOut = new Date(checkedIn.getTime() + durationMin * 60 * 1000);

          batch.push({ memberId: member.id, gymId, checkedIn, checkedOut });
        }
      }

      // Batch insert
      if (batch.length > 0) {
        for (let batchStart = 0; batchStart < batch.length; batchStart += 1000) {
          const chunk = batch.slice(batchStart, batchStart + 1000);
          const values = [];
          const params = [];
          chunk.forEach((c, idx) => {
            const offset = idx * 4;
            values.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`);
            params.push(c.memberId, c.gymId, c.checkedIn.toISOString(), c.checkedOut.toISOString());
          });

          await client.query(
            `INSERT INTO checkins (member_id, gym_id, checked_in, checked_out)
             VALUES ${values.join(', ')}`,
            params
          );
          totalCheckins += chunk.length;
        }
      }
    }

    console.log(`  ✓ ${gymName}: historical checkins seeded`);
  }

  console.log(`  ✓ Total historical check-ins: ${totalCheckins}`);
  return totalCheckins;
}

async function seedCurrentOccupancy(client, gymIds) {
  console.log('Seeding current-day open check-ins...');
  const now = new Date();

  // ANOMALY SCENARIO B: Bandra West (index 2) — capacity breach: 275+ open checkins
  const bandraIdx = 2;
  const bandraGymId = gymIds[bandraIdx];
  const bandraMembers = await client.query(
    `SELECT id FROM members WHERE gym_id = $1 AND status = 'active' LIMIT 285`,
    [bandraGymId]
  );

  const bandraValues = [];
  const bandraParams = [];
  bandraMembers.rows.forEach((m, idx) => {
    const checkedIn = new Date(now.getTime() - randomInt(5, 85) * 60 * 1000); // checked in within last 85 min
    const offset = idx * 3;
    bandraValues.push(`($${offset + 1}, $${offset + 2}, $${offset + 3})`);
    bandraParams.push(m.id, bandraGymId, checkedIn.toISOString());
  });

  if (bandraValues.length > 0) {
    await client.query(
      `INSERT INTO checkins (member_id, gym_id, checked_in)
       VALUES ${bandraValues.join(', ')}`,
      bandraParams
    );
    console.log(`  ✓ Bandra West: ${bandraMembers.rows.length} open check-ins (capacity breach scenario)`);
  }

  // ANOMALY SCENARIO A: Velachery (index 9) — ZERO open checkins, last checkin > 2h10m ago
  const velacheryIdx = 9;
  const velacheryGymId = gymIds[velacheryIdx];
  // Ensure last checkin for Velachery is >2h10m old — we already seeded historical with checked_out
  // Add one recent-but-closed checkin 2h15m ago
  const velacheryMembers = await client.query(
    `SELECT id FROM members WHERE gym_id = $1 AND status = 'active' LIMIT 5`,
    [velacheryGymId]
  );
  if (velacheryMembers.rows.length > 0) {
    const twoHoursAgo = new Date(now.getTime() - 135 * 60 * 1000); // 2h15m ago
    const checkedOut = new Date(twoHoursAgo.getTime() + 50 * 60 * 1000);
    await client.query(
      `INSERT INTO checkins (member_id, gym_id, checked_in, checked_out)
       VALUES ($1, $2, $3, $4)`,
      [velacheryMembers.rows[0].id, velacheryGymId, twoHoursAgo.toISOString(), checkedOut.toISOString()]
    );
    console.log('  ✓ Velachery: 0 open check-ins (zero checkin scenario)');
  }

  // Seed normal open checkins for other gyms (not Bandra, not Velachery)
  const openCheckinCounts = [
    { gymIdx: 0, min: 18, max: 25 },   // Lajpat Nagar (medium)
    { gymIdx: 1, min: 15, max: 22 },   // Connaught Place (medium)
    // Bandra is already done above
    { gymIdx: 3, min: 28, max: 35 },   // Powai (large)
    { gymIdx: 4, min: 17, max: 25 },   // Indiranagar (medium)
    { gymIdx: 5, min: 15, max: 22 },   // Koramangala (medium)
    { gymIdx: 6, min: 15, max: 20 },   // Banjara Hills (medium)
    { gymIdx: 7, min: 10, max: 15 },   // Sector 18 (small)
    { gymIdx: 8, min: 8, max: 14 },    // Salt Lake (small)
    // Velachery is zero (done above)
  ];

  for (const config of openCheckinCounts) {
    const gymId = gymIds[config.gymIdx];
    const count = randomInt(config.min, config.max);
    const members = await client.query(
      `SELECT id FROM members WHERE gym_id = $1 AND status = 'active' LIMIT $2`,
      [gymId, count]
    );

    if (members.rows.length > 0) {
      const values = [];
      const params = [];
      members.rows.forEach((m, idx) => {
        const checkedIn = new Date(now.getTime() - randomInt(5, 60) * 60 * 1000);
        const offset = idx * 3;
        values.push(`($${offset + 1}, $${offset + 2}, $${offset + 3})`);
        params.push(m.id, gymId, checkedIn.toISOString());
      });

      await client.query(
        `INSERT INTO checkins (member_id, gym_id, checked_in)
         VALUES ${values.join(', ')}`,
        params
      );
      console.log(`  ✓ ${GYMS[config.gymIdx].name}: ${members.rows.length} open check-ins`);
    }
  }
}

async function seedPayments(client, gymIds) {
  console.log('Seeding payments...');
  const now = new Date();
  let totalPayments = 0;

  for (let gymIdx = 0; gymIdx < gymIds.length; gymIdx++) {
    const gymId = gymIds[gymIdx];

    const members = await client.query(
      `SELECT id, plan_type, member_type, joined_at FROM members WHERE gym_id = $1`,
      [gymId]
    );

    const batch = [];
    for (const member of members.rows) {
      const amount = PLAN_PRICES[member.plan_type];
      const paidAt = new Date(new Date(member.joined_at).getTime() + randomInt(-5, 5) * 60 * 1000);

      // First payment for everyone
      batch.push({
        memberId: member.id,
        gymId,
        amount,
        plan_type: member.plan_type,
        payment_type: 'new',
        paid_at: paidAt
      });

      // Second payment for renewal members
      if (member.member_type === 'renewal') {
        const durationDays = PLAN_DURATIONS[member.plan_type];
        const renewalDate = new Date(paidAt.getTime() + durationDays * 24 * 60 * 60 * 1000);
        batch.push({
          memberId: member.id,
          gymId,
          amount,
          plan_type: member.plan_type,
          payment_type: 'renewal',
          paid_at: renewalDate
        });
      }
    }

    // Batch insert payments
    for (let batchStart = 0; batchStart < batch.length; batchStart += 500) {
      const chunk = batch.slice(batchStart, batchStart + 500);
      const values = [];
      const params = [];
      chunk.forEach((p, idx) => {
        const offset = idx * 6;
        values.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6})`);
        params.push(p.memberId, p.gymId, p.amount, p.plan_type, p.payment_type, p.paid_at.toISOString());
      });

      await client.query(
        `INSERT INTO payments (member_id, gym_id, amount, plan_type, payment_type, paid_at)
         VALUES ${values.join(', ')}`,
        params
      );
      totalPayments += chunk.length;
    }
  }

  console.log(`  ✓ ${totalPayments} payments created`);
}

async function setupRevenueDropScenario(client, gymIds) {
  // ANOMALY SCENARIO C: Salt Lake (index 8) — revenue drop
  // Same day last week should have ≥15,000, today should have ≤3,000
  console.log('Setting up revenue drop scenario for Salt Lake...');

  const saltLakeGymId = gymIds[8];
  const now = new Date();

  // Get the same weekday last week
  const lastWeekSameDay = new Date(now);
  lastWeekSameDay.setDate(lastWeekSameDay.getDate() - 7);

  // Get some members of Salt Lake
  const members = await client.query(
    `SELECT id FROM members WHERE gym_id = $1 LIMIT 12`,
    [saltLakeGymId]
  );

  if (members.rows.length >= 12) {
    // Seed 11 payments for last week same day (≥ ₹15,000)
    const lastWeekPayments = [];
    const lastWeekParams = [];
    for (let i = 0; i < 11; i++) {
      const offset = i * 6;
      const paidAt = new Date(lastWeekSameDay);
      paidAt.setHours(randomInt(8, 18), randomInt(0, 59), 0, 0);
      lastWeekPayments.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6})`);
      lastWeekParams.push(members.rows[i].id, saltLakeGymId, 1499, 'monthly', 'new', paidAt.toISOString());
    }

    await client.query(
      `INSERT INTO payments (member_id, gym_id, amount, plan_type, payment_type, paid_at)
       VALUES ${lastWeekPayments.join(', ')}`,
      lastWeekParams
    );

    // Seed 1 payment for today (≤ ₹3,000) — to create >70% drop
    const todayPaidAt = new Date(now);
    todayPaidAt.setHours(8, 30, 0, 0);
    await client.query(
      `INSERT INTO payments (member_id, gym_id, amount, plan_type, payment_type, paid_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [members.rows[11].id, saltLakeGymId, 1499, 'monthly', 'new', todayPaidAt.toISOString()]
    );

    console.log('  ✓ Salt Lake: Revenue drop scenario configured (last week: ₹16,489 vs today: ₹1,499)');
  }
}

async function updateChurnRiskMembers(client, gymIds) {
  console.log('Configuring churn risk members...');
  const now = new Date();

  // Get all active members
  const activeMembers = await client.query(
    `SELECT id, gym_id FROM members WHERE status = 'active' ORDER BY random()`
  );

  const total = activeMembers.rows.length;
  // At least 150 high risk (45-60 days)
  // At least 80 critical risk (60+ days)
  const highRiskCount = 160;
  const criticalRiskCount = 90;

  // Set high risk members (last checkin 45-60 days ago)
  for (let i = 0; i < highRiskCount && i < total; i++) {
    const member = activeMembers.rows[i];
    const daysAgo = randomInt(45, 60);
    const lastCheckin = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    const checkedOut = new Date(lastCheckin.getTime() + randomInt(45, 90) * 60 * 1000);

    // Insert the actual checkin record
    await client.query(
      `INSERT INTO checkins (member_id, gym_id, checked_in, checked_out)
       VALUES ($1, $2, $3, $4)`,
      [member.id, member.gym_id, lastCheckin.toISOString(), checkedOut.toISOString()]
    );
  }

  // Set critical risk members (last checkin 60+ days ago)
  for (let i = highRiskCount; i < highRiskCount + criticalRiskCount && i < total; i++) {
    const member = activeMembers.rows[i];
    const daysAgo = randomInt(61, 85);
    const lastCheckin = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    const checkedOut = new Date(lastCheckin.getTime() + randomInt(45, 90) * 60 * 1000);

    await client.query(
      `INSERT INTO checkins (member_id, gym_id, checked_in, checked_out)
       VALUES ($1, $2, $3, $4)`,
      [member.id, member.gym_id, lastCheckin.toISOString(), checkedOut.toISOString()]
    );
  }

  console.log(`  ✓ ${highRiskCount} high-risk + ${criticalRiskCount} critical-risk members configured`);
}

async function updateLastCheckinTimestamps(client) {
  console.log('Updating members.last_checkin_at from checkins table...');

  await client.query(`
    UPDATE members m
    SET last_checkin_at = sub.last_checkin
    FROM (
      SELECT member_id, MAX(checked_in) as last_checkin
      FROM checkins
      GROUP BY member_id
    ) sub
    WHERE m.id = sub.member_id
  `);

  console.log('  ✓ last_checkin_at synchronized with checkins table');
}

async function refreshMaterializedView(client) {
  console.log('Refreshing materialized view...');
  await client.query('REFRESH MATERIALIZED VIEW gym_hourly_stats');
  console.log('  ✓ gym_hourly_stats refreshed');
}

async function runAnalyze(client) {
  console.log('Running ANALYZE on all tables...');
  await client.query('ANALYZE gyms');
  await client.query('ANALYZE members');
  await client.query('ANALYZE checkins');
  await client.query('ANALYZE payments');
  await client.query('ANALYZE anomalies');
  console.log('  ✓ Table statistics updated');
}

// ============================================================
// MAIN SEED FUNCTION
// ============================================================
async function seed() {
  const startTime = Date.now();
  console.log('═══════════════════════════════════════════');
  console.log('  WTF LivePulse - Database Seed Script');
  console.log('═══════════════════════════════════════════');

  // Check if already seeded
  try {
    const gymCount = await pool.query('SELECT COUNT(*) FROM gyms');
    if (parseInt(gymCount.rows[0].count) > 0) {
      console.log('  ℹ Database already seeded. Skipping.');
      return;
    }
  } catch (e) {
    // Table might not exist yet, which is fine
    console.log('  ℹ Tables may not exist yet, proceeding...');
  }

  const client = await pool.connect();
  try {
    // Disable FK checks temporarily for speed — actually we can't in PG easily,
    // so we just maintain insertion order: gyms → members → checkins → payments

    const gymIds = await seedGyms(client);
    if (gymIds.length !== 10) {
      console.error('  ✗ Expected 10 gyms, got:', gymIds.length);
      return;
    }

    await seedMembers(client, gymIds);
    await seedCheckins(client, gymIds);
    await seedCurrentOccupancy(client, gymIds);
    await updateChurnRiskMembers(client, gymIds);
    await seedPayments(client, gymIds);
    await setupRevenueDropScenario(client, gymIds);
    await updateLastCheckinTimestamps(client);
    await refreshMaterializedView(client);
    await runAnalyze(client);

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log('═══════════════════════════════════════════');
    console.log(`  ✓ Seed completed in ${elapsed}s`);
    console.log('═══════════════════════════════════════════');
  } catch (error) {
    console.error('  ✗ Seed error:', error.message);
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { seed };
