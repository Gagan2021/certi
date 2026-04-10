# 🗺️ Modification Roadmap - Step by Step Guide

**Purpose:** Agar aapko koi specific modification karni hai toh yeh guide follow karo

---

## 🎯 Common Modification Scenarios

### Scenario 1: "Mujhe User Profile Mein Naya Field Add Karna Hai"

**Example:** User ka phone number add karna hai

#### Step 1: Database Schema Update
```prisma
// File: prisma/schema.prisma

model User {
  // ... existing fields
  phoneNumber String? // Add this line
}
```

#### Step 2: Push to Database
```bash
npm run db:push
npm run db:generate
```

#### Step 3: Update API Route
```typescript
// File: app/api/profile/route.ts

export async function PUT(request: NextRequest) {
  const user = await requireAuth();
  const body = await request.json();
  
  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: {
      name: body.name,
      phoneNumber: body.phoneNumber, // Add this
    },
  });
  
  return NextResponse.json({ user: updatedUser });
}
```

#### Step 4: Update Profile Form Component
```typescript
// File: components/profile/profile-form.tsx

'use client';

export function ProfileForm({ user }) {
  const [phoneNumber, setPhoneNumber] = useState(user.phoneNumber || '');
  
  return (
    <form>
      {/* ... existing fields */}
      <input
        type="tel"
        value={phoneNumber}
        onChange={(e) => setPhoneNumber(e.target.value)}
        placeholder="Phone Number"
      />
    </form>
  );
}
```

**Files Modified:**
- ✅ `prisma/schema.prisma`
- ✅ `app/api/profile/route.ts`
- ✅ `components/profile/profile-form.tsx`

---

### Scenario 2: "Mujhe XP Calculation Change Karni Hai"

**Example:** Perfect score pe 100 XP bonus dena hai instead of 50

#### Step 1: Update Gamification Logic
```typescript
// File: lib/gamification.ts

export function calculateXP(
  correctCount: number,
  totalQuestions: number,
  difficulty: number
): number {
  const accuracy = correctCount / totalQuestions;
  const baseXP = correctCount * 10;
  const difficultyBonus = difficulty * 5;
  const perfectBonus = accuracy === 1 ? 100 : 0; // Changed from 50 to 100
  
  return baseXP + difficultyBonus + perfectBonus;
}
```

#### Step 2: Test Changes
```bash
# No database changes needed
# Just restart dev server
npm run dev
```

**Files Modified:**
- ✅ `lib/gamification.ts`

**Note:** Yeh change automatically apply ho jayega kyunki `app/api/attempts/route.ts` already `calculateXP` function use kar raha hai.

---

### Scenario 3: "Mujhe Admin Panel Mein Naya Feature Add Karna Hai"

**Example:** User management feature add karna hai

#### Step 1: Create Admin Page
```typescript
// File: app/admin/users/page.tsx

import { requireAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';

export default async function UsersPage() {
  await requireAdmin();
  
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  
  return (
    <div>
      <h1>User Management</h1>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>XP</th>
            <th>Level</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map(user => (
            <tr key={user.id}>
              <td>{user.name}</td>
              <td>{user.email}</td>
              <td>{user.xp}</td>
              <td>{user.level}</td>
              <td>
                <button>Edit</button>
                <button>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

#### Step 2: Create API Route
```typescript
// File: app/api/admin/users/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  await requireAdmin();
  
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
  });
  
  return NextResponse.json({ users });
}

export async function DELETE(request: NextRequest) {
  await requireAdmin();
  
  const { userId } = await request.json();
  
  await prisma.user.delete({
    where: { id: userId },
  });
  
  return NextResponse.json({ success: true });
}
```

#### Step 3: Add to Admin Sidebar
```typescript
// File: components/admin/admin-sidebar.tsx

export function AdminSidebar() {
  return (
    <nav>
      {/* ... existing links */}
      <Link href="/admin/users">
        <Users className="mr-2" />
        User Management
      </Link>
    </nav>
  );
}
```

**Files Created/Modified:**
- ✅ `app/admin/users/page.tsx` (new)
- ✅ `app/api/admin/users/route.ts` (new)
- ✅ `components/admin/admin-sidebar.tsx` (modified)

---

### Scenario 4: "Mujhe Question Difficulty Scale Change Karni Hai"

**Example:** 1-5 scale se 1-10 scale pe jana hai

#### Step 1: Update Database Schema
```prisma
// File: prisma/schema.prisma

model Question {
  // ... existing fields
  difficulty Int @default(5) // Change default if needed
  // Note: Int already supports 1-10, no schema change needed
}
```

#### Step 2: Update Question Form
```typescript
// File: components/admin/question-form.tsx

export function QuestionForm() {
  return (
    <form>
      {/* ... existing fields */}
      <select name="difficulty">
        <option value="1">1 - Very Easy</option>
        <option value="2">2 - Easy</option>
        <option value="3">3 - Easy-Medium</option>
        <option value="4">4 - Medium</option>
        <option value="5">5 - Medium</option>
        <option value="6">6 - Medium-Hard</option>
        <option value="7">7 - Hard</option>
        <option value="8">8 - Hard</option>
        <option value="9">9 - Very Hard</option>
        <option value="10">10 - Expert</option>
      </select>
    </form>
  );
}
```

#### Step 3: Update AI Generation Prompt
```typescript
// File: app/admin/ai-generate/actions.ts

const prompt = `
Generate ${quantity} multiple choice questions for:
- Certification: ${certification.name}
- Topic: ${topic.name}
- Difficulty: ${difficulty}/10 (1=easiest, 10=hardest)
...
`;
```

#### Step 4: Update XP Calculation (Optional)
```typescript
// File: lib/gamification.ts

export function calculateXP(
  correctCount: number,
  totalQuestions: number,
  difficulty: number // Now 1-10 instead of 1-5
): number {
  const accuracy = correctCount / totalQuestions;
  const baseXP = correctCount * 10;
  const difficultyBonus = difficulty * 3; // Adjusted multiplier
  const perfectBonus = accuracy === 1 ? 100 : 0;
  
  return baseXP + difficultyBonus + perfectBonus;
}
```

**Files Modified:**
- ✅ `components/admin/question-form.tsx`
- ✅ `app/admin/ai-generate/actions.ts`
- ✅ `lib/gamification.ts`

---

### Scenario 5: "Mujhe New AI Model Add Karna Hai"

**Example:** Anthropic Claude add karna hai

#### Step 1: Install SDK
```bash
npm install @anthropic-ai/sdk
```

#### Step 2: Add Environment Variable
```env
# File: .env

ANTHROPIC_API_KEY="sk-ant-api03-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
```

#### Step 3: Update AI Client
```typescript
// File: lib/ai-client.ts

import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function generateWithClaude(prompt: string) {
  const response = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
  });
  
  return response.content[0].text;
}

// Add model selector
export async function generateQuestions(
  prompt: string,
  model: 'openai' | 'anthropic' = 'openai'
) {
  if (model === 'anthropic') {
    return await generateWithClaude(prompt);
  }
  return await generateWithOpenAI(prompt);
}
```

#### Step 4: Update Admin UI
```typescript
// File: app/admin/ai-generate/page.tsx

export default function AIGeneratePage() {
  const [model, setModel] = useState<'openai' | 'anthropic'>('openai');
  
  return (
    <form>
      {/* ... existing fields */}
      <select value={model} onChange={(e) => setModel(e.target.value)}>
        <option value="openai">OpenAI GPT-4o-mini</option>
        <option value="anthropic">Anthropic Claude 3.5</option>
      </select>
    </form>
  );
}
```

**Files Modified:**
- ✅ `.env`
- ✅ `lib/ai-client.ts`
- ✅ `app/admin/ai-generate/page.tsx`
- ✅ `package.json` (via npm install)

---

### Scenario 6: "Mujhe Mock Test Time Limit Change Karni Hai"

**Example:** Default 90 minutes se 120 minutes karna hai

#### Step 1: Update Mock Test Creation
```typescript
// File: app/api/mock-tests/generate-ai/route.ts

export async function POST(request: NextRequest) {
  // ... existing code
  
  const mockTest = await prisma.mockTest.create({
    data: {
      certificationId,
      name: `${certification.name} - Mock Test`,
      totalQuestions: 65,
      timeLimit: 120, // Changed from 90 to 120
      passingScore: 70.0,
      difficulty: 'advanced',
      questionIds,
    },
  });
  
  return NextResponse.json({ mockTest });
}
```

#### Step 2: Update Mock Test Interface
```typescript
// File: components/mock-tests/mock-test-interface.tsx

export function MockTestInterface({ mockTest }) {
  const timeLimit = mockTest.timeLimit || 120; // Default 120 minutes
  
  // ... rest of component
}
```

**Files Modified:**
- ✅ `app/api/mock-tests/generate-ai/route.ts`
- ✅ `components/mock-tests/mock-test-interface.tsx`

---

### Scenario 7: "Mujhe Leaderboard Calculation Change Karni Hai"

**Example:** Streak ka weight increase karna hai

#### Step 1: Update Leaderboard Logic
```typescript
// File: lib/leaderboard.ts

export function calculateLeaderboardScore(
  xp: number,
  streak: number,
  accuracy: number
): number {
  const xpScore = xp;
  const streakScore = streak * 20; // Changed from 10 to 20
  const accuracyScore = accuracy * 100;
  
  return xpScore + streakScore + accuracyScore;
}
```

#### Step 2: Recalculate Existing Leaderboard (Optional)
```typescript
// File: scripts/recalculate-leaderboard.ts (new script)

import { prisma } from '@/lib/prisma';
import { calculateLeaderboardScore } from '@/lib/leaderboard';

async function recalculateLeaderboard() {
  const entries = await prisma.leaderboard.findMany();
  
  for (const entry of entries) {
    const newScore = calculateLeaderboardScore(
      entry.xp,
      entry.streak,
      entry.accuracy
    );
    
    await prisma.leaderboard.update({
      where: { id: entry.id },
      data: { score: newScore },
    });
  }
  
  console.log('Leaderboard recalculated!');
}

recalculateLeaderboard();
```

**Files Modified:**
- ✅ `lib/leaderboard.ts`
- ✅ `scripts/recalculate-leaderboard.ts` (new, optional)

---

### Scenario 8: "Mujhe Email Template Customize Karni Hai"

**Example:** Password reset email ka design change karna hai

#### Step 1: Update Email Function
```typescript
// File: lib/email.ts

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = `${process.env.NEXTAUTH_URL}/auth/reset-password?token=${token}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .button {
          background-color: #4F46E5;
          color: white;
          padding: 12px 24px;
          text-decoration: none;
          border-radius: 6px;
          display: inline-block;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Password Reset Request</h1>
        <p>You requested to reset your password for CertiPrep.</p>
        <p>Click the button below to reset your password:</p>
        <a href="${resetUrl}" class="button">Reset Password</a>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
      </div>
    </body>
    </html>
  `;
  
  await sendEmail({
    to: email,
    subject: 'Reset Your CertiPrep Password',
    html,
  });
}
```

**Files Modified:**
- ✅ `lib/email.ts`

---

### Scenario 9: "Mujhe New Badge System Add Karni Hai"

**Example:** Achievements/badges add karna hai

#### Step 1: Create Badge Model
```prisma
// File: prisma/schema.prisma

model Badge {
  id          String   @id @default(cuid())
  name        String
  description String
  icon        String
  criteria    Json     // { type: 'xp', value: 1000 }
  createdAt   DateTime @default(now())
  
  userBadges UserBadge[]
  
  @@map("badges")
}

model UserBadge {
  id        String   @id @default(cuid())
  userId    String
  badgeId   String
  earnedAt  DateTime @default(now())
  
  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  badge Badge @relation(fields: [badgeId], references: [id], onDelete: Cascade)
  
  @@unique([userId, badgeId])
  @@index([userId])
  @@map("user_badges")
}

// Add to User model
model User {
  // ... existing fields
  badges UserBadge[]
}
```

#### Step 2: Push Schema
```bash
npm run db:push
npm run db:generate
```

#### Step 3: Create Badge Logic
```typescript
// File: lib/badges.ts

export async function checkAndAwardBadges(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { badges: true },
  });
  
  const badges = await prisma.badge.findMany();
  const newBadges = [];
  
  for (const badge of badges) {
    // Check if user already has badge
    if (user.badges.some(ub => ub.badgeId === badge.id)) continue;
    
    // Check criteria
    const criteria = badge.criteria as any;
    let earned = false;
    
    if (criteria.type === 'xp' && user.xp >= criteria.value) {
      earned = true;
    } else if (criteria.type === 'streak' && user.currentStreak >= criteria.value) {
      earned = true;
    }
    
    if (earned) {
      await prisma.userBadge.create({
        data: { userId, badgeId: badge.id },
      });
      newBadges.push(badge);
    }
  }
  
  return newBadges;
}
```

#### Step 4: Integrate with Attempts
```typescript
// File: app/api/attempts/route.ts

export async function POST(request: NextRequest) {
  // ... existing code
  
  // After updating XP
  const newBadges = await checkAndAwardBadges(user.id);
  
  return NextResponse.json({
    attempt,
    xpEarned,
    newBadges, // Return newly earned badges
  });
}
```

#### Step 5: Create Badge Seeder
```typescript
// File: scripts/seed-badges.ts

import { prisma } from '@/lib/prisma';

async function seedBadges() {
  const badges = [
    {
      name: 'First Steps',
      description: 'Complete your first practice session',
      icon: '🎯',
      criteria: { type: 'attempts', value: 1 },
    },
    {
      name: 'XP Master',
      description: 'Earn 1000 XP',
      icon: '⭐',
      criteria: { type: 'xp', value: 1000 },
    },
    {
      name: 'Streak Champion',
      description: 'Maintain a 10-day streak',
      icon: '🔥',
      criteria: { type: 'streak', value: 10 },
    },
  ];
  
  for (const badge of badges) {
    await prisma.badge.create({ data: badge });
  }
  
  console.log('Badges seeded!');
}

seedBadges();
```

**Files Created/Modified:**
- ✅ `prisma/schema.prisma`
- ✅ `lib/badges.ts` (new)
- ✅ `app/api/attempts/route.ts`
- ✅ `scripts/seed-badges.ts` (new)

---

### Scenario 10: "Mujhe Rate Limiting Adjust Karni Hai"

**Example:** API rate limit increase karna hai

#### Step 1: Update Rate Limit Config
```typescript
// File: lib/rate-limit.ts

import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export const rateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, '10 s'), // Changed from 10 to 20 requests per 10 seconds
});

export const strictRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '60 s'), // 5 requests per minute for sensitive endpoints
});
```

#### Step 2: Apply to Specific Routes
```typescript
// File: app/api/auth/forgot-password/route.ts

import { strictRateLimit } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  const identifier = request.ip || 'anonymous';
  const { success } = await strictRateLimit.limit(identifier);
  
  if (!success) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
  }
  
  // ... rest of logic
}
```

**Files Modified:**
- ✅ `lib/rate-limit.ts`
- ✅ `app/api/auth/forgot-password/route.ts` (example)

---

## 🎯 Modification Checklist

Before making any modification, ask yourself:

### 1. Database Changes?
- [ ] Update `prisma/schema.prisma`
- [ ] Run `npm run db:push`
- [ ] Run `npm run db:generate`
- [ ] Update seed scripts if needed

### 2. API Changes?
- [ ] Create/update API route in `app/api/`
- [ ] Add authentication if needed (`requireAuth`, `requireAdmin`)
- [ ] Add rate limiting if needed
- [ ] Add input validation (Zod)
- [ ] Handle errors properly

### 3. UI Changes?
- [ ] Create/update component in `components/`
- [ ] Add 'use client' if interactive
- [ ] Use shadcn/ui components
- [ ] Add proper TypeScript types
- [ ] Handle loading states

### 4. Logic Changes?
- [ ] Update utility functions in `lib/`
- [ ] Update tests if any
- [ ] Check for side effects
- [ ] Update documentation

### 5. Admin Panel Changes?
- [ ] Create/update admin page in `app/admin/`
- [ ] Add to admin sidebar
- [ ] Add admin API routes
- [ ] Protect with `requireAdmin()`

### 6. Testing?
- [ ] Test locally with Docker
- [ ] Test authentication flow
- [ ] Test API endpoints (Postman/Thunder Client)
- [ ] Test UI interactions
- [ ] Check console for errors

### 7. Documentation?
- [ ] Update README if needed
- [ ] Update API documentation
- [ ] Add comments to complex code
- [ ] Update environment variables example

---

## 🚀 Quick Start for Common Tasks

### Add New Certification
```bash
# 1. Go to admin panel
http://localhost:3000/admin/certifications

# 2. Click "Add Certification"
# 3. Fill form and submit
```

### Generate AI Questions
```bash
# 1. Go to AI generate page
http://localhost:3000/admin/ai-generate

# 2. Select cert, topic, concepts
# 3. Set difficulty and quantity
# 4. Click "Generate"
```

### Create Mock Test
```bash
# 1. Go to mock tests page
http://localhost:3000/admin/mock-tests

# 2. Click "Generate Mock Test"
# 3. Select certification
# 4. Click "Generate"
```

### View Database
```bash
# Open Prisma Studio
npm run db:studio

# Or use pgAdmin
http://localhost:5050
```

---

**Boss, yeh complete modification roadmap hai! Ab aap koi bhi change easily kar sakte ho. Har scenario ke liye step-by-step guide hai!** 🗺️
