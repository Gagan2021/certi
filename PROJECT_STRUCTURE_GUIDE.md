# 🎯 CertiPrep - Complete Project Structure & Modification Guide

**Last Updated:** April 10, 2026  
**Purpose:** Ek comprehensive guide jo batata hai ki project mein kya kaha hai aur modifications kaise karni hain

---

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Folder Structure](#folder-structure)
4. [Database Architecture](#database-architecture)
5. [API Routes Map](#api-routes-map)
6. [Component Structure](#component-structure)
7. [Modification Guide](#modification-guide)
8. [Common Tasks](#common-tasks)

---

## 🎓 Project Overview

**CertiPrep** ek certification practice platform hai jo IT certifications (AWS, Azure, Kubernetes, etc.) ke liye practice tests provide karta hai.

### Core Features:
- ✅ **Practice Sets**: Topic-wise practice (Basic/Standard/Advanced/Custom)
- ✅ **Mock Tests**: Full-length timed exams with pass prediction
- ✅ **Adaptive Retest**: AI-powered weak concept targeting
- ✅ **Daily Quiz**: 10 MCQs daily with XP rewards
- ✅ **Gamification**: XP, levels, streaks, badges, leaderboard
- ✅ **Analytics Dashboard**: Performance tracking, weakness heatmaps
- ✅ **Study Plans**: AI-generated personalized roadmaps
- ✅ **Admin Panel**: Complete content management system
- ✅ **Blog System**: SEO-optimized learning content
- ✅ **AI Generation**: Questions, topics, blogs auto-generation

---

## 🛠️ Tech Stack

### Frontend/Backend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS + shadcn/ui components
- **State Management**: React hooks + Server Components

### Database & ORM
- **Database**: PostgreSQL (Docker)
- **ORM**: Prisma
- **Caching**: Redis (optional, Docker)

### Authentication
- **Auth**: NextAuth.js (OAuth2 - Google, GitHub)
- **Password**: bcryptjs hashing

### AI Integration
- **OpenAI**: GPT-4o, GPT-4o-mini (questions, blogs, topics)
- **Anthropic**: Claude 3.5 (alternative)
- **Google AI**: Gemini (alternative)

### Other Tools
- **Email**: Nodemailer
- **Rate Limiting**: Upstash Redis
- **Validation**: Zod
- **SEO**: Next.js metadata, sitemaps, JSON-LD

---

## 📁 Folder Structure

```
certification-practice-platform/
│
├── app/                          # Next.js App Router (Pages + API)
│   ├── (routes)/                 # User-facing pages
│   │   ├── certifications/       # Certification listing
│   │   ├── [cert]/               # Dynamic cert pages
│   │   │   ├── [topic]/          # Topic pages
│   │   │   ├── practice/         # Practice interface
│   │   │   └── mock-tests/       # Mock test interface
│   │   ├── analytics/            # User analytics dashboard
│   │   ├── leaderboard/          # Leaderboard pages
│   │   ├── profile/              # User profile
│   │   ├── study-plans/          # Study plan generator
│   │   ├── blogs/                # Blog listing & detail
│   │   ├── about/                # About page
│   │   └── contact/              # Contact form
│   │
│   ├── admin/                    # Admin Panel (Protected)
│   │   ├── certifications/       # Manage certifications
│   │   ├── topics/               # Manage topics
│   │   ├── concepts/             # Manage concepts
│   │   ├── questions/            # Manage questions
│   │   ├── mock-tests/           # Manage mock tests
│   │   ├── ai-generate/          # AI question generation
│   │   ├── ai-blog-generator/    # AI blog generation
│   │   ├── verify-answers/       # Answer verification
│   │   └── settings/             # System settings
│   │
│   └── api/                      # API Routes
│       ├── auth/                 # Authentication endpoints
│       ├── certifications/       # Certification CRUD
│       ├── topics/               # Topic CRUD
│       ├── concepts/             # Concept CRUD
│       ├── questions/            # Question CRUD
│       ├── mock-tests/           # Mock test CRUD
│       ├── attempts/             # Test submission & retrieval
│       ├── daily-quiz/           # Daily challenge
│       ├── leaderboard/          # Leaderboard data
│       ├── analytics/            # Analytics data
│       ├── profile/              # User profile
│       ├── study-plans/          # Study plan generation
│       ├── blogs/                # Blog CRUD
│       └── admin/                # Admin-specific APIs
│
├── components/                   # React Components
│   ├── ui/                       # shadcn/ui base components
│   ├── landing/                  # Landing page sections
│   ├── practice/                 # Practice interface components
│   ├── mock-tests/               # Mock test interface
│   ├── analytics/                # Analytics visualizations
│   ├── admin/                    # Admin panel components
│   ├── auth/                     # Auth forms & guards
│   ├── profile/                  # Profile components
│   ├── study-plans/              # Study plan components
│   ├── blogs/                    # Blog components
│   ├── certifications/           # Certification components
│   ├── learn/                    # Learning interface
│   └── svgs/                     # SVG illustrations
│
├── lib/                          # Utility Functions & Logic
│   ├── prisma.ts                 # Prisma client singleton
│   ├── auth.ts                   # NextAuth configuration
│   ├── admin-auth.ts             # Admin authentication
│   ├── auth-guard.ts             # User auth middleware
│   ├── admin-guard.ts            # Admin auth middleware
│   ├── gamification.ts           # XP, levels, streaks logic
│   ├── adaptive-retest.ts        # Adaptive retest algorithm
│   ├── weak-concepts.ts          # Weak concept tracking
│   ├── leaderboard.ts            # Leaderboard calculations
│   ├── analytics.ts              # Analytics computations
│   ├── compute-analytics.ts      # Analytics aggregation
│   ├── update-analytics.ts       # Analytics updates
│   ├── ai-client.ts              # AI model client (OpenAI, etc.)
│   ├── email.ts                  # Email sending (Nodemailer)
│   ├── rate-limit.ts             # Rate limiting (Upstash)
│   ├── seo.ts                    # SEO utilities
│   ├── security-middleware.ts    # Security checks
│   ├── security-utils.ts         # Security helpers
│   ├── enrollment.ts             # User enrollment logic
│   ├── ensure-user.ts            # User creation helper
│   ├── blog-actions.ts           # Blog server actions
│   ├── init-blog-categories.ts   # Blog category seeding
│   └── utils.ts                  # General utilities
│
├── prisma/                       # Database Schema & Migrations
│   ├── schema.prisma             # Database schema definition
│   └── migrations/               # Migration history
│
├── public/                       # Static Assets
│   ├── images/                   # Images
│   └── icons/                    # Icons
│
├── .env                          # Environment variables (local)
├── .env.example                  # Environment template
├── docker-compose.yml            # Docker services (PostgreSQL, Redis, pgAdmin)
├── package.json                  # Dependencies
├── tsconfig.json                 # TypeScript config
├── tailwind.config.ts            # Tailwind config
├── next.config.js                # Next.js config
└── README.md                     # Project documentation
```

---

## 🗄️ Database Architecture

### Core Entities (Content Hierarchy)
```
Certification (AWS, Azure, etc.)
  └── Topic (IAM, EC2, S3, etc.)
      └── Concept (Policies, Roles, Buckets, etc.)
          └── Question (MCQs with options)
```

### User & Gamification
```
User
  ├── UserCertification (Enrollments)
  ├── Attempt (Test sessions)
  │   └── QuestionAttempt (Per-question logs)
  ├── WeakConceptStats (Weakness tracking)
  ├── DailyChallenge (Daily quiz records)
  ├── Leaderboard (Rankings)
  ├── StudyPlan (AI-generated plans)
  └── UserAnalytics (Aggregated stats)
```

### Admin & Content
```
AdminUser (Admin accounts)
Question
  ├── QuestionOption (4 options per question)
  └── QuestionConcept (Concept tagging)
MockTest (Pre-built test sets)
Blog (Learning content)
  └── BlogCategory
Setting (System config key-value)
RedirectRule (URL redirects)
ContactMessage (Contact form submissions)
```

### Key Models Explained

#### 1. **Certification**
- Represents IT certifications (AWS SAA, Azure AZ-900, etc.)
- Fields: `name`, `slug`, `description`, `provider`, `isFree`, `price`, `imageUrl`, `isPublic`

#### 2. **Topic**
- Sub-sections within a certification
- Fields: `name`, `slug`, `description`, `order`, `certificationId`

#### 3. **Concept**
- Fine-grained sub-topics
- Fields: `name`, `slug`, `description`, `difficulty`, `weight`, `topicId`

#### 4. **Question**
- MCQ questions with 4 options
- Fields: `question`, `type`, `difficulty` (1-5), `explanation`, `referenceLinks`, `topicId`, `certificationId`
- Verification: `verificationStatus`, `verificationNote`, `verifiedAt`

#### 5. **User**
- User accounts with gamification
- Fields: `email`, `name`, `username`, `passwordHash`, `role`
- Gamification: `xp`, `level`, `currentStreak`, `longestStreak`, `lastActiveDate`

#### 6. **Attempt**
- Test session records
- Fields: `type` (practice/mock_test/adaptive_retest/daily_quiz), `mode`, `totalQuestions`, `correctCount`, `score`, `timeTaken`, `isPassed`

#### 7. **WeakConceptStats**
- Tracks user's weak concepts
- Fields: `attemptCount`, `correctCount`, `avgTimeSpent`, `confusionCount`

---

## 🌐 API Routes Map

### Authentication (`/api/auth`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/auth/[...nextauth]` | GET/POST | NextAuth handlers | Public |
| `/api/auth/check-user` | GET | Check if user exists | Public |
| `/api/auth/forgot-password` | POST | Request password reset | Public |
| `/api/auth/reset-password` | POST | Reset password with token | Public |

### Certifications (`/api/certifications`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/certifications` | GET | List all certifications | Public |
| `/api/certifications` | POST | Create certification | Admin |
| `/api/certifications/[id]` | GET | Get certification details | Public |
| `/api/certifications/[id]` | PUT | Update certification | Admin |
| `/api/certifications/[id]` | DELETE | Delete certification | Admin |

### Topics (`/api/topics`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/topics` | GET | List topics | Public |
| `/api/topics` | POST | Create topic | Admin |
| `/api/topics/[id]` | GET | Get topic details | Public |
| `/api/topics/[id]` | PUT | Update topic | Admin |
| `/api/topics/[id]` | DELETE | Delete topic | Admin |
| `/api/topics/generate` | POST | AI topic generation | Admin |

### Concepts (`/api/concepts`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/concepts` | GET | List concepts | Public |
| `/api/concepts` | POST | Create concept | Admin |
| `/api/concepts/[id]` | GET | Get concept details | Public |
| `/api/concepts/[id]` | PUT | Update concept | Admin |
| `/api/concepts/[id]` | DELETE | Delete concept | Admin |

### Questions (`/api/questions`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/questions` | GET | List questions with filters | User |
| `/api/questions` | POST | Create question | Admin |
| `/api/questions/[id]` | GET | Get question details | User |
| `/api/questions/[id]` | PUT | Update question | Admin |
| `/api/questions/[id]` | DELETE | Delete question | Admin |
| `/api/questions/bulk-import` | POST | CSV/JSON import | Admin |
| `/api/questions/bulk-import/template` | GET | Download template | Admin |

### Mock Tests (`/api/mock-tests`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/mock-tests` | GET | List mock tests | User |
| `/api/mock-tests` | POST | Create mock test | Admin |
| `/api/mock-tests/[id]` | GET | Get mock test details | User |
| `/api/mock-tests/generate` | POST | Generate basic mock test | Admin |
| `/api/mock-tests/generate-ai` | POST | AI-powered generation | Admin |

### Attempts (`/api/attempts`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/attempts` | GET | List user's attempts | User |
| `/api/attempts` | POST | Submit attempt | User |
| `/api/attempts/[id]` | GET | Get attempt details | User |
| `/api/attempts/stats` | GET | Get user statistics | User |

### Daily Quiz (`/api/daily-quiz`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/daily-quiz` | GET | Get today's quiz | User |
| `/api/daily-quiz` | POST | Submit quiz | User |

### Leaderboard (`/api/leaderboard`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/leaderboard` | GET | Get leaderboard (daily/weekly/monthly) | Public |

### Analytics (`/api/analytics`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/analytics/dashboard` | GET | Comprehensive dashboard data | User |

### Profile (`/api/profile`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/profile` | GET | Get user profile | User |
| `/api/profile` | PUT | Update profile | User |
| `/api/profile/stats` | GET | Get user stats | User |

### Study Plans (`/api/study-plans`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/study-plans` | GET | List user's study plans | User |
| `/api/study-plans` | POST | Create AI study plan | User |

### Blogs (`/api/blogs`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/blogs` | GET | List blogs | Public |
| `/api/blogs` | POST | Create blog | Admin |
| `/api/blogs/[id]` | GET | Get blog details | Public |
| `/api/blogs/[id]` | PUT | Update blog | Admin |
| `/api/blogs/[id]` | DELETE | Delete blog | Admin |

### Admin APIs (`/api/admin`)
| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/admin/dashboard` | GET | Admin dashboard stats | Admin |
| `/api/admin/users` | GET | List all users | Admin |
| `/api/admin/settings` | GET/PUT | System settings | Admin |
| `/api/admin/verify-answers` | POST | Verify question answers | Admin |
| `/api/admin/redirects` | GET/POST/PUT/DELETE | Manage redirects | Admin |

---

## 🧩 Component Structure

### UI Components (`components/ui/`)
shadcn/ui base components:
- `button.tsx`, `card.tsx`, `input.tsx`, `select.tsx`, `dialog.tsx`, `tabs.tsx`, etc.

### Feature Components

#### Landing Page (`components/landing/`)
- `hero-section.tsx` - Hero with CTA
- `features-grid.tsx` - Feature highlights
- `pain-points-section.tsx` - Problem statements
- `testimonials-section.tsx` - User testimonials
- `screenshots-section.tsx` - Product screenshots
- `analytics-preview.tsx` - Analytics preview

#### Practice Interface (`components/practice/`)
- `practice-interface.tsx` - Main practice UI
- `difficulty-selector.tsx` - Difficulty selection

#### Mock Tests (`components/mock-tests/`)
- `mock-test-interface.tsx` - Timed test interface

#### Analytics (`components/analytics/`)
- `mock-attempts-list.tsx` - Attempt history

#### Admin Panel (`components/admin/`)
- `admin-sidebar.tsx` - Admin navigation
- `admin-header.tsx` - Admin header
- `question-form.tsx` - Question creation form
- `question-bulk-import.tsx` - Bulk import UI
- `certifications/` - Certification management
- `topics/` - Topic management
- `concepts/` - Concept management
- `ai-generate/` - AI generation UI
- `ai-blog-generator/` - Blog generation UI

#### Auth (`components/auth/`)
- `login-page.tsx` - Login form
- `register-page.tsx` - Registration form
- `signin-form.tsx` - Sign-in form
- `protected-route.tsx` - Route protection
- `start-practice-button.tsx` - Practice CTA

#### Profile (`components/profile/`)
- `profile-form.tsx` - Profile edit form

#### Study Plans (`components/study-plans/`)
- `study-plan-form.tsx` - Plan creation form
- `study-plan-list.tsx` - Plan listing

#### Blogs (`components/blogs/`)
- `blog-category-client.tsx` - Category filtering

---

## 🔧 Modification Guide

### 1. Database Changes

**Location**: `prisma/schema.prisma`

**Steps**:
1. Edit `schema.prisma`
2. Run `npm run db:push` (development)
3. Or `npm run db:migrate` (production)
4. Run `npm run db:generate` to update Prisma client

**Example**: Add new field to User model
```prisma
model User {
  // ... existing fields
  bio String? // New field
}
```

### 2. API Route Changes

**Location**: `app/api/[route]/route.ts`

**Structure**:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  // Logic here
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  // Logic here
  return NextResponse.json({ data });
}
```

**Common Patterns**:
- Auth check: `import { requireAuth } from '@/lib/auth-guard'`
- Admin check: `import { requireAdmin } from '@/lib/admin-guard'`
- Rate limiting: `import { rateLimit } from '@/lib/rate-limit'`

### 3. Component Changes

**Location**: `components/[feature]/[component].tsx`

**Client Components** (interactive):
```typescript
'use client';

import { useState } from 'react';

export function MyComponent() {
  const [state, setState] = useState();
  // Logic here
}
```

**Server Components** (data fetching):
```typescript
import { prisma } from '@/lib/prisma';

export async function MyComponent() {
  const data = await prisma.model.findMany();
  return <div>{/* Render */}</div>;
}
```

### 4. Page Changes

**Location**: `app/[route]/page.tsx`

**Server Component Page**:
```typescript
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Title',
  description: 'Page description',
};

export default async function Page() {
  // Fetch data
  return <div>{/* Render */}</div>;
}
```

**Dynamic Route**:
```typescript
export default async function Page({ params }: { params: { id: string } }) {
  const { id } = params;
  // Use id
}
```

### 5. Utility Function Changes

**Location**: `lib/[utility].ts`

**Example**: Add new gamification logic
```typescript
// lib/gamification.ts

export function calculateXP(score: number, difficulty: number): number {
  return score * difficulty * 10;
}
```

### 6. Admin Panel Changes

**Location**: `app/admin/[feature]/page.tsx`

**Protected Route**:
```typescript
import { requireAdmin } from '@/lib/admin-guard';

export default async function AdminPage() {
  await requireAdmin(); // Throws if not admin
  // Admin logic
}
```

---

## 📝 Common Tasks

### Task 1: Add New Certification
**Files to modify**:
1. Admin UI: `app/admin/certifications/new/page.tsx`
2. API: `app/api/certifications/route.ts` (POST)
3. Database: Already supports via Prisma

**Steps**:
1. Go to `/admin/certifications`
2. Click "Add Certification"
3. Fill form (name, slug, description, provider, price, etc.)
4. Submit

### Task 2: Add New Question
**Files to modify**:
1. Admin UI: `app/admin/questions/page.tsx`
2. API: `app/api/questions/route.ts` (POST)
3. Component: `components/admin/question-form.tsx`

**Steps**:
1. Go to `/admin/questions`
2. Click "Add Question"
3. Fill form (question text, options, correct answer, difficulty, concepts)
4. Submit

### Task 3: Generate AI Questions
**Files to modify**:
1. Admin UI: `app/admin/ai-generate/page.tsx`
2. API: `app/admin/ai-generate/actions.ts`
3. AI Client: `lib/ai-client.ts`

**Steps**:
1. Go to `/admin/ai-generate`
2. Select certification, topic, concepts
3. Set difficulty and quantity
4. Add custom instructions (optional)
5. Click "Generate"

### Task 4: Create Mock Test
**Files to modify**:
1. Admin UI: `app/admin/mock-tests/page.tsx`
2. API: `app/api/mock-tests/generate-ai/route.ts`

**Steps**:
1. Go to `/admin/mock-tests`
2. Click "Generate Mock Test"
3. Select certification and difficulty
4. Set question count and time limit
5. Generate

### Task 5: Modify Gamification Logic
**Files to modify**:
1. Logic: `lib/gamification.ts`
2. API: `app/api/attempts/route.ts` (POST)

**Example**: Change XP calculation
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
```

### Task 6: Add New Admin Feature
**Files to create/modify**:
1. Page: `app/admin/[feature]/page.tsx`
2. API: `app/api/admin/[feature]/route.ts`
3. Component: `components/admin/[feature]/[component].tsx`
4. Sidebar: `components/admin/admin-sidebar.tsx` (add link)

**Steps**:
1. Create page in `app/admin/[feature]/page.tsx`
2. Add API route in `app/api/admin/[feature]/route.ts`
3. Create components in `components/admin/[feature]/`
4. Add navigation link in `admin-sidebar.tsx`

### Task 7: Modify Analytics Dashboard
**Files to modify**:
1. API: `app/api/analytics/dashboard/route.ts`
2. Page: `app/analytics/page.tsx`
3. Logic: `lib/compute-analytics.ts`

**Example**: Add new metric
```typescript
// lib/compute-analytics.ts

export async function computeUserAnalytics(userId: string) {
  // Existing metrics
  const totalAttempts = await prisma.attempt.count({ where: { userId } });
  
  // New metric
  const avgScore = await prisma.attempt.aggregate({
    where: { userId, isCompleted: true },
    _avg: { score: true },
  });
  
  return {
    totalAttempts,
    avgScore: avgScore._avg.score || 0,
    // ... other metrics
  };
}
```

### Task 8: Add New Blog Category
**Files to modify**:
1. Database: `prisma/schema.prisma` (already supports)
2. Seeder: `lib/init-blog-categories.ts`
3. Admin UI: `app/admin/blogs/page.tsx`

**Steps**:
1. Add category in `init-blog-categories.ts`
2. Run seeder or add via admin UI
3. Use in blog creation

### Task 9: Modify Email Templates
**Files to modify**:
1. Email logic: `lib/email.ts`
2. API: `app/api/auth/forgot-password/route.ts`

**Example**: Customize password reset email
```typescript
// lib/email.ts

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = `${process.env.NEXTAUTH_URL}/auth/reset-password?token=${token}`;
  
  const html = `
    <h1>Password Reset Request</h1>
    <p>Click the link below to reset your password:</p>
    <a href="${resetUrl}">Reset Password</a>
    <p>This link expires in 1 hour.</p>
  `;
  
  await sendEmail({
    to: email,
    subject: 'Password Reset',
    html,
  });
}
```

### Task 10: Add New AI Model Provider
**Files to modify**:
1. AI Client: `lib/ai-client.ts`
2. Environment: `.env`

**Example**: Add Anthropic Claude
```typescript
// lib/ai-client.ts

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
```

---

## 🎯 Key Files Reference

### Most Important Files

1. **Database Schema**: `prisma/schema.prisma`
   - All database models and relations

2. **Prisma Client**: `lib/prisma.ts`
   - Singleton Prisma client instance

3. **Auth Config**: `lib/auth.ts`
   - NextAuth configuration

4. **Admin Guard**: `lib/admin-guard.ts`
   - Admin authentication middleware

5. **Gamification Logic**: `lib/gamification.ts`
   - XP, levels, streaks calculations

6. **Adaptive Retest**: `lib/adaptive-retest.ts`
   - Weak concept targeting algorithm

7. **AI Client**: `lib/ai-client.ts`
   - AI model integration (OpenAI, etc.)

8. **Email Service**: `lib/email.ts`
   - Email sending (Nodemailer)

9. **SEO Utilities**: `lib/seo.ts`
   - Metadata, sitemaps, structured data

10. **Rate Limiting**: `lib/rate-limit.ts`
    - API rate limiting (Upstash)

---

## 🚀 Development Workflow

### Starting Development
```bash
# 1. Start Docker services
npm run docker:up

# 2. Push database schema
npm run db:push

# 3. Start dev server
npm run dev
```

### Making Changes
```bash
# 1. Edit files
# 2. If database changed:
npm run db:push
npm run db:generate

# 3. Test changes
# 4. Commit
```

### Deployment
```bash
# 1. Build
npm run build

# 2. Start production
npm start
```

---

## 📚 Additional Resources

- **Prisma Docs**: https://www.prisma.io/docs
- **Next.js Docs**: https://nextjs.org/docs
- **shadcn/ui**: https://ui.shadcn.com
- **NextAuth**: https://next-auth.js.org
- **TailwindCSS**: https://tailwindcss.com

---

**Boss, yeh complete guide hai! Ab aap easily samajh sakte ho ki kya kaha hai aur kaise modify karna hai. Koi specific modification chahiye toh batao!** 🚀
