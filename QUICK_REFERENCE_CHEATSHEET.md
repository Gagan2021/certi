# ⚡ Quick Reference Cheatsheet

**Purpose:** Instant reference for common modifications

---

## 🎯 "Main Kya Modify Karna Chahta Hoon?"

### 1️⃣ Database Structure Change Karna Hai
```
📁 prisma/schema.prisma
└─ Edit model
└─ Run: npm run db:push
└─ Run: npm run db:generate
```

### 2️⃣ New API Endpoint Banana Hai
```
📁 app/api/[route-name]/route.ts
└─ Create file
└─ Export GET/POST/PUT/DELETE functions
└─ Use: import { prisma } from '@/lib/prisma'
```

### 3️⃣ Admin Panel Mein Naya Feature Add Karna Hai
```
📁 app/admin/[feature-name]/page.tsx (UI)
📁 app/api/admin/[feature-name]/route.ts (API)
📁 components/admin/[feature-name]/ (Components)
📁 components/admin/admin-sidebar.tsx (Add link)
```

### 4️⃣ User-Facing Page Banana Hai
```
📁 app/[route-name]/page.tsx
└─ Create page component
└─ Add metadata for SEO
└─ Fetch data using Prisma
```

### 5️⃣ Component Banana/Edit Karna Hai
```
📁 components/[category]/[component-name].tsx
└─ Client component: Add 'use client' at top
└─ Server component: No 'use client' needed
```

### 6️⃣ Gamification Logic Change Karna Hai
```
📁 lib/gamification.ts (Logic)
📁 app/api/attempts/route.ts (API integration)
└─ Functions: calculateXP, updateStreak, awardBadge
```

### 7️⃣ AI Generation Modify Karna Hai
```
📁 lib/ai-client.ts (AI client)
📁 app/admin/ai-generate/actions.ts (Question generation)
📁 app/admin/ai-blog-generator/page.tsx (Blog generation)
└─ Models: OpenAI, Anthropic, Google AI
```

### 8️⃣ Authentication/Authorization Change Karna Hai
```
📁 lib/auth.ts (NextAuth config)
📁 lib/admin-guard.ts (Admin check)
📁 lib/auth-guard.ts (User check)
📁 app/api/auth/[...nextauth]/route.ts (Auth handlers)
```

### 9️⃣ Email Templates Change Karna Hai
```
📁 lib/email.ts
└─ Functions: sendPasswordResetEmail, sendContactEmail
```

### 🔟 Analytics/Dashboard Modify Karna Hai
```
📁 lib/compute-analytics.ts (Calculations)
📁 app/api/analytics/dashboard/route.ts (API)
📁 app/analytics/page.tsx (UI)
```

---

## 📂 File Location Quick Finder

### "Mujhe [X] Edit Karna Hai"

| What to Edit | File Location |
|--------------|---------------|
| **Database Models** | `prisma/schema.prisma` |
| **API Routes** | `app/api/[route]/route.ts` |
| **Admin Pages** | `app/admin/[feature]/page.tsx` |
| **User Pages** | `app/[route]/page.tsx` |
| **Components** | `components/[category]/[name].tsx` |
| **Auth Logic** | `lib/auth.ts`, `lib/admin-guard.ts` |
| **Gamification** | `lib/gamification.ts` |
| **AI Generation** | `lib/ai-client.ts` |
| **Email** | `lib/email.ts` |
| **Analytics** | `lib/compute-analytics.ts` |
| **SEO** | `lib/seo.ts` |
| **Rate Limiting** | `lib/rate-limit.ts` |
| **Adaptive Retest** | `lib/adaptive-retest.ts` |
| **Weak Concepts** | `lib/weak-concepts.ts` |
| **Leaderboard** | `lib/leaderboard.ts` |

---

## 🔥 Common Modification Patterns

### Pattern 1: Add New Field to User Model
```prisma
// prisma/schema.prisma
model User {
  // ... existing fields
  newField String? // Add this
}
```
```bash
npm run db:push
npm run db:generate
```

### Pattern 2: Create New API Endpoint
```typescript
// app/api/my-endpoint/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth-guard';

export async function GET(request: NextRequest) {
  const user = await requireAuth();
  
  const data = await prisma.model.findMany({
    where: { userId: user.id }
  });
  
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const user = await requireAuth();
  const body = await request.json();
  
  const result = await prisma.model.create({
    data: { ...body, userId: user.id }
  });
  
  return NextResponse.json({ result });
}
```

### Pattern 3: Create Protected Admin Page
```typescript
// app/admin/my-feature/page.tsx
import { requireAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';

export default async function MyFeaturePage() {
  await requireAdmin(); // Throws if not admin
  
  const data = await prisma.model.findMany();
  
  return (
    <div>
      <h1>My Feature</h1>
      {/* Render data */}
    </div>
  );
}
```

### Pattern 4: Create Client Component with State
```typescript
// components/my-feature/my-component.tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function MyComponent() {
  const [state, setState] = useState('');
  
  const handleClick = async () => {
    const response = await fetch('/api/my-endpoint', {
      method: 'POST',
      body: JSON.stringify({ data: state }),
    });
    const result = await response.json();
    console.log(result);
  };
  
  return (
    <div>
      <input value={state} onChange={(e) => setState(e.target.value)} />
      <Button onClick={handleClick}>Submit</Button>
    </div>
  );
}
```

### Pattern 5: Add Server Action
```typescript
// app/admin/my-feature/actions.ts
'use server';

import { requireAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';

export async function myAction(data: any) {
  await requireAdmin();
  
  const result = await prisma.model.create({ data });
  
  return { success: true, result };
}
```

### Pattern 6: Modify Gamification
```typescript
// lib/gamification.ts

export function calculateXP(
  correctCount: number,
  totalQuestions: number,
  difficulty: number
): number {
  const accuracy = correctCount / totalQuestions;
  const baseXP = correctCount * 10;
  const difficultyBonus = difficulty * 5;
  const perfectBonus = accuracy === 1 ? 50 : 0;
  
  return baseXP + difficultyBonus + perfectBonus;
}

export async function updateUserXP(userId: string, xpToAdd: number) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      xp: { increment: xpToAdd },
      level: { increment: Math.floor(xpToAdd / 100) }, // Level up every 100 XP
    },
  });
  
  return user;
}
```

### Pattern 7: Add AI Generation
```typescript
// lib/ai-client.ts

import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function generateQuestions(prompt: string) {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: 'You are a question generator.' },
      { role: 'user', content: prompt },
    ],
    temperature: 0.7,
  });
  
  return response.choices[0].message.content;
}
```

---

## 🛠️ Essential Commands

```bash
# Development
npm run dev                 # Start dev server
npm run build              # Build for production
npm run start              # Start production server

# Database
npm run db:push            # Push schema to DB (dev)
npm run db:migrate         # Create migration (prod)
npm run db:generate        # Generate Prisma client
npm run db:studio          # Open Prisma Studio

# Docker
npm run docker:up          # Start Docker services
npm run docker:down        # Stop Docker services

# Linting
npm run lint               # Run ESLint
```

---

## 🔐 Environment Variables Quick Reference

```env
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/db"

# Auth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret"
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."

# AI
OPENAI_API_KEY="sk-..."
ANTHROPIC_API_KEY="sk-ant-..."
GOOGLE_AI_API_KEY="AIza..."

# Rate Limiting
UPSTASH_REDIS_REST_URL="https://..."
UPSTASH_REDIS_REST_TOKEN="..."

# SEO
NEXT_PUBLIC_APP_URL="https://certiprep.space"
NEXT_PUBLIC_GA_MEASUREMENT_ID="G-..."
```

---

## 📊 Database Models Quick Reference

```
Certification (Certifications like AWS, Azure)
  ├── Topic (Topics like IAM, EC2)
  │   ├── Concept (Sub-topics like Policies, Roles)
  │   │   └── Question (MCQs)
  │   │       └── QuestionOption (4 options)
  │   └── Blog (Learning content)
  └── MockTest (Pre-built tests)

User (User accounts)
  ├── UserCertification (Enrollments)
  ├── Attempt (Test sessions)
  │   └── QuestionAttempt (Per-question logs)
  ├── WeakConceptStats (Weakness tracking)
  ├── DailyChallenge (Daily quiz)
  ├── Leaderboard (Rankings)
  ├── StudyPlan (AI plans)
  └── UserAnalytics (Stats)

AdminUser (Admin accounts)
Setting (System config)
RedirectRule (URL redirects)
ContactMessage (Contact form)
```

---

## 🎨 Component Categories

```
components/
├── ui/                    # shadcn/ui base components
├── landing/               # Landing page sections
├── practice/              # Practice interface
├── mock-tests/            # Mock test interface
├── analytics/             # Analytics visualizations
├── admin/                 # Admin panel components
├── auth/                  # Auth forms & guards
├── profile/               # Profile components
├── study-plans/           # Study plan components
├── blogs/                 # Blog components
├── certifications/        # Certification components
├── learn/                 # Learning interface
└── svgs/                  # SVG illustrations
```

---

## 🚦 API Route Patterns

### Public Route (No Auth)
```typescript
export async function GET(request: NextRequest) {
  const data = await prisma.model.findMany();
  return NextResponse.json({ data });
}
```

### User Protected Route
```typescript
import { requireAuth } from '@/lib/auth-guard';

export async function GET(request: NextRequest) {
  const user = await requireAuth();
  const data = await prisma.model.findMany({
    where: { userId: user.id }
  });
  return NextResponse.json({ data });
}
```

### Admin Protected Route
```typescript
import { requireAdmin } from '@/lib/admin-guard';

export async function POST(request: NextRequest) {
  await requireAdmin();
  const body = await request.json();
  const result = await prisma.model.create({ data: body });
  return NextResponse.json({ result });
}
```

### Rate Limited Route
```typescript
import { rateLimit } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  const identifier = request.ip || 'anonymous';
  const { success } = await rateLimit.limit(identifier);
  
  if (!success) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429 }
    );
  }
  
  // Process request
}
```

---

## 💡 Pro Tips

1. **Always use Prisma for DB queries** - Never write raw SQL unless absolutely necessary
2. **Use Server Components by default** - Only add 'use client' when needed
3. **Protect admin routes** - Always use `requireAdmin()` in admin pages/APIs
4. **Rate limit public APIs** - Use `rateLimit` for public endpoints
5. **Validate input** - Use Zod for request validation
6. **Handle errors** - Always wrap DB queries in try-catch
7. **Use transactions** - For multi-step DB operations
8. **Cache when possible** - Use Redis for frequently accessed data
9. **Optimize queries** - Use `include` and `select` to fetch only needed data
10. **Test locally** - Always test with Docker before deploying

---

**Boss, yeh quick reference hai! Koi bhi modification karna ho toh yaha se instantly dekh sakte ho ki kaunsi file edit karni hai!** ⚡
