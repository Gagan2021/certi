# 🏗️ CertiPrep - Architecture & Data Flow

**Purpose:** Visual representation of system architecture and data flow

---

## 🎯 System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                             │
├─────────────────────────────────────────────────────────────────┤
│  Next.js 15 App Router (React 18 + TypeScript)                  │
│  ├── User Pages (/, /certifications, /practice, /analytics)     │
│  ├── Admin Panel (/admin/*)                                     │
│  └── Auth Pages (/auth/signin, /auth/register)                  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      MIDDLEWARE LAYER                            │
├─────────────────────────────────────────────────────────────────┤
│  ├── NextAuth (OAuth2 - Google, GitHub)                         │
│  ├── Auth Guards (requireAuth, requireAdmin)                    │
│  ├── Rate Limiting (Upstash Redis)                              │
│  └── Security Middleware (CSRF, XSS protection)                 │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                       API LAYER (REST)                           │
├─────────────────────────────────────────────────────────────────┤
│  ├── /api/auth/* (Authentication)                               │
│  ├── /api/certifications/* (CRUD)                               │
│  ├── /api/topics/* (CRUD)                                       │
│  ├── /api/concepts/* (CRUD)                                     │
│  ├── /api/questions/* (CRUD + Bulk Import)                      │
│  ├── /api/mock-tests/* (CRUD + AI Generation)                   │
│  ├── /api/attempts/* (Submit + Retrieve)                        │
│  ├── /api/daily-quiz/* (Daily Challenge)                        │
│  ├── /api/leaderboard/* (Rankings)                              │
│  ├── /api/analytics/* (Dashboard Data)                          │
│  ├── /api/profile/* (User Profile)                              │
│  ├── /api/study-plans/* (AI Study Plans)                        │
│  ├── /api/blogs/* (Blog CRUD)                                   │
│  └── /api/admin/* (Admin Operations)                            │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      BUSINESS LOGIC LAYER                        │
├─────────────────────────────────────────────────────────────────┤
│  ├── Gamification (XP, Levels, Streaks, Badges)                 │
│  ├── Adaptive Retest (Weak Concept Targeting)                   │
│  ├── Analytics Computation (Stats, Trends, Heatmaps)            │
│  ├── Leaderboard Calculation (Daily/Weekly/Monthly)             │
│  ├── AI Generation (Questions, Topics, Blogs, Study Plans)      │
│  ├── Weak Concept Tracking (Accuracy, Confusion)                │
│  └── Email Service (Password Reset, Notifications)              │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                       DATA ACCESS LAYER                          │
├─────────────────────────────────────────────────────────────────┤
│  Prisma ORM (Type-safe Database Client)                         │
│  ├── Models (Certification, Topic, Concept, Question, etc.)     │
│  ├── Relations (One-to-Many, Many-to-Many)                      │
│  ├── Transactions (Multi-step operations)                       │
│  └── Migrations (Schema versioning)                             │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                       DATABASE LAYER                             │
├─────────────────────────────────────────────────────────────────┤
│  PostgreSQL (Docker Container)                                   │
│  ├── Certifications, Topics, Concepts, Questions                │
│  ├── Users, Attempts, QuestionAttempts                          │
│  ├── WeakConceptStats, DailyChallenge, Leaderboard              │
│  ├── StudyPlans, MockTests, Blogs                               │
│  └── AdminUsers, Settings, RedirectRules                        │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      EXTERNAL SERVICES                           │
├─────────────────────────────────────────────────────────────────┤
│  ├── OpenAI API (GPT-4o, GPT-4o-mini)                           │
│  ├── Anthropic API (Claude 3.5)                                 │
│  ├── Google AI API (Gemini)                                     │
│  ├── Upstash Redis (Rate Limiting, Caching)                     │
│  ├── Nodemailer (Email Sending)                                 │
│  └── Google Analytics (Tracking)                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow Diagrams

### 1. User Practice Flow

```
User Opens Practice Page
         ↓
    [GET /api/questions?topicId=X&difficulty=Y]
         ↓
    Prisma fetches questions with options
         ↓
    Questions rendered in Practice Interface
         ↓
    User answers questions
         ↓
    [POST /api/attempts]
         ↓
    ┌─────────────────────────────────────┐
    │ Backend Processing:                 │
    │ 1. Validate answers                 │
    │ 2. Calculate score                  │
    │ 3. Calculate XP (gamification.ts)   │
    │ 4. Update streak                    │
    │ 5. Update weak concepts             │
    │ 6. Save attempt & question attempts │
    │ 7. Update user analytics            │
    └─────────────────────────────────────┘
         ↓
    Return results with XP earned
         ↓
    Show results page with analytics
```

### 2. Mock Test Flow

```
User Selects Mock Test
         ↓
    [GET /api/mock-tests/[id]]
         ↓
    Fetch mock test with questions
         ↓
    Start timer (client-side)
         ↓
    User answers questions
         ↓
    Timer expires OR user submits
         ↓
    [POST /api/attempts]
         ↓
    ┌─────────────────────────────────────┐
    │ Backend Processing:                 │
    │ 1. Validate answers                 │
    │ 2. Calculate score                  │
    │ 3. Check passing score (70%)        │
    │ 4. Set isPassed flag                │
    │ 5. Calculate XP (higher for mocks)  │
    │ 6. Update weak concepts             │
    │ 7. Save attempt                     │
    └─────────────────────────────────────┘
         ↓
    Return results with pass/fail status
         ↓
    Show detailed results with recommendations
```

### 3. Adaptive Retest Flow

```
User Requests Adaptive Retest
         ↓
    [GET /api/weak-concepts?userId=X]
         ↓
    Fetch user's weak concepts
         ↓
    ┌─────────────────────────────────────┐
    │ Adaptive Algorithm:                 │
    │ 1. Get weak concepts (accuracy<60%) │
    │ 2. Get related concepts             │
    │ 3. Get new concepts                 │
    │ 4. Select questions:                │
    │    - 60% from weak concepts         │
    │    - 25% from related concepts      │
    │    - 15% from new concepts          │
    └─────────────────────────────────────┘
         ↓
    Generate adaptive question set
         ↓
    User takes adaptive test
         ↓
    [POST /api/attempts] (type: adaptive_retest)
         ↓
    Update weak concept stats
         ↓
    Show improvement metrics
```

### 4. Daily Quiz Flow

```
User Opens Daily Quiz
         ↓
    [GET /api/daily-quiz]
         ↓
    ┌─────────────────────────────────────┐
    │ Backend Logic:                      │
    │ 1. Check if quiz exists for today   │
    │ 2. If not, create new quiz:         │
    │    - Get user's enrolled certs      │
    │    - Select 10 random questions     │
    │    - Save to DailyChallenge         │
    │ 3. Return quiz questions            │
    └─────────────────────────────────────┘
         ↓
    User answers 10 questions
         ↓
    [POST /api/daily-quiz]
         ↓
    ┌─────────────────────────────────────┐
    │ Backend Processing:                 │
    │ 1. Validate answers                 │
    │ 2. Calculate score                  │
    │ 3. Calculate XP:                    │
    │    - Base: correct * 10             │
    │    - Perfect bonus: +50 if 10/10    │
    │ 4. Update streak                    │
    │ 5. Mark quiz as completed           │
    │ 6. Update leaderboard               │
    └─────────────────────────────────────┘
         ↓
    Return results with XP earned
         ↓
    Show results with streak info
```

### 5. AI Question Generation Flow

```
Admin Opens AI Generate Page
         ↓
    Selects: Certification, Topic, Concepts, Difficulty, Quantity
         ↓
    [POST /api/admin/ai-generate]
         ↓
    ┌─────────────────────────────────────┐
    │ AI Generation Process:              │
    │ 1. Build prompt with context        │
    │ 2. Call OpenAI API (GPT-4o-mini)    │
    │ 3. Parse JSON response              │
    │ 4. Validate question format         │
    │ 5. Save to database:                │
    │    - Create Question                │
    │    - Create QuestionOptions (4)     │
    │    - Link QuestionConcepts          │
    │ 6. Return generated questions       │
    └─────────────────────────────────────┘
         ↓
    Show generated questions with preview
         ↓
    Admin can edit/delete if needed
```

### 6. Leaderboard Update Flow

```
User Completes Activity (Practice/Quiz/Mock)
         ↓
    XP & Streak Updated
         ↓
    [Trigger Leaderboard Update]
         ↓
    ┌─────────────────────────────────────┐
    │ Leaderboard Calculation:            │
    │ 1. Get user's current stats         │
    │ 2. Calculate score:                 │
    │    score = XP + (streak * 10) +     │
    │            (accuracy * 100)         │
    │ 3. Determine period (daily/weekly)  │
    │ 4. Update/Create leaderboard entry  │
    │ 5. Recalculate ranks                │
    └─────────────────────────────────────┘
         ↓
    Leaderboard updated
         ↓
    [GET /api/leaderboard?period=daily]
         ↓
    Show updated rankings
```

### 7. Analytics Dashboard Flow

```
User Opens Analytics Dashboard
         ↓
    [GET /api/analytics/dashboard]
         ↓
    ┌─────────────────────────────────────┐
    │ Analytics Computation:              │
    │ 1. Overall Stats:                   │
    │    - Total attempts                 │
    │    - Overall accuracy               │
    │    - Total XP                       │
    │    - Current streak                 │
    │ 2. Recent Activity (last 10)        │
    │ 3. Topic-wise Accuracy (raw SQL)    │
    │ 4. Daily Activity (last 30 days)    │
    │ 5. Performance Trends               │
    │ 6. Weak Concepts (accuracy < 60%)   │
    │ 7. Certification Progress           │
    └─────────────────────────────────────┘
         ↓
    Return comprehensive analytics data
         ↓
    Render charts, graphs, heatmaps
```

### 8. Study Plan Generation Flow

```
User Requests Study Plan
         ↓
    Inputs: Certification, Exam Date, Hours/Day
         ↓
    [POST /api/study-plans]
         ↓
    ┌─────────────────────────────────────┐
    │ AI Study Plan Generation:           │
    │ 1. Get certification topics         │
    │ 2. Get user's weak concepts         │
    │ 3. Calculate days until exam        │
    │ 4. Build AI prompt with context     │
    │ 5. Call OpenAI API                  │
    │ 6. Parse study plan JSON            │
    │ 7. Structure weekly schedule:       │
    │    - Topic allocation               │
    │    - Practice sessions              │
    │    - Mock tests                     │
    │    - Revision days                  │
    │ 8. Save to database                 │
    └─────────────────────────────────────┘
         ↓
    Return structured study plan
         ↓
    Show weekly schedule with tasks
```

---

## 🔐 Authentication Flow

```
User Clicks "Sign In"
         ↓
    Redirected to /auth/signin
         ↓
    User selects OAuth provider (Google/GitHub)
         ↓
    NextAuth redirects to provider
         ↓
    User authorizes on provider
         ↓
    Provider redirects back with code
         ↓
    NextAuth exchanges code for tokens
         ↓
    ┌─────────────────────────────────────┐
    │ NextAuth Callback:                  │
    │ 1. Get user info from provider      │
    │ 2. Check if user exists in DB       │
    │ 3. If not, create new user          │
    │ 4. Create session                   │
    │ 5. Set session cookie               │
    └─────────────────────────────────────┘
         ↓
    User redirected to dashboard
         ↓
    Session stored in database
         ↓
    Subsequent requests include session cookie
         ↓
    Middleware validates session
```

---

## 🛡️ Admin Authorization Flow

```
Admin Accesses /admin/*
         ↓
    Page calls requireAdmin()
         ↓
    ┌─────────────────────────────────────┐
    │ Admin Guard Logic:                  │
    │ 1. Get session from NextAuth        │
    │ 2. If no session, throw 401         │
    │ 3. Get user from database           │
    │ 4. Check if role === 'ADMIN'        │
    │ 5. If not admin, throw 403          │
    │ 6. Return admin user                │
    └─────────────────────────────────────┘
         ↓
    If authorized, render admin page
         ↓
    If not, redirect to /auth/unauthorized
```

---

## 📊 Database Relationships

```
Certification (1) ──────────── (Many) Topic
                                      │
                                      │ (1)
                                      │
                                      ↓
                                   (Many) Concept
                                      │
                                      │ (Many)
                                      │
                                      ↓
                                   (Many) Question
                                      │
                                      ├── (Many) QuestionOption
                                      └── (Many) QuestionConcept

User (1) ──────────── (Many) UserCertification ──────────── (1) Certification
  │
  ├── (Many) Attempt
  │      └── (Many) QuestionAttempt ──────────── (1) Question
  │
  ├── (Many) WeakConceptStats ──────────── (1) Concept
  │
  ├── (Many) DailyChallenge
  │
  ├── (Many) Leaderboard
  │
  ├── (Many) StudyPlan ──────────── (1) Certification
  │
  └── (1) UserAnalytics

Blog (1) ──────────── (1) BlogCategory
  │
  ├── (1) Certification (optional)
  ├── (1) Topic (optional)
  └── (1) Concept (optional)

MockTest (1) ──────────── (1) Certification
  └── (Many) Attempt
```

---

## 🎮 Gamification System

```
User Action (Practice/Quiz/Mock)
         ↓
    ┌─────────────────────────────────────┐
    │ XP Calculation:                     │
    │ baseXP = correctCount * 10          │
    │ difficultyBonus = difficulty * 5    │
    │ perfectBonus = (100% correct) ? 50  │
    │ totalXP = base + difficulty + bonus │
    └─────────────────────────────────────┘
         ↓
    ┌─────────────────────────────────────┐
    │ Streak Update:                      │
    │ 1. Check lastActiveDate             │
    │ 2. If yesterday, increment streak   │
    │ 3. If today, maintain streak        │
    │ 4. If older, reset to 1             │
    │ 5. Update longestStreak if needed   │
    └─────────────────────────────────────┘
         ↓
    ┌─────────────────────────────────────┐
    │ Level Calculation:                  │
    │ level = Math.floor(xp / 100) + 1    │
    │ (Every 100 XP = 1 level)            │
    └─────────────────────────────────────┘
         ↓
    ┌─────────────────────────────────────┐
    │ Badge Award (Future):               │
    │ - First Practice                    │
    │ - 10 Day Streak                     │
    │ - 100% Accuracy                     │
    │ - 1000 XP Milestone                 │
    └─────────────────────────────────────┘
         ↓
    Update User record
         ↓
    Update Leaderboard
         ↓
    Return gamification data to client
```

---

## 🧠 Weak Concept Tracking

```
User Answers Question
         ↓
    Get question's concepts
         ↓
    For each concept:
         ↓
    ┌─────────────────────────────────────┐
    │ Update WeakConceptStats:            │
    │ 1. Increment attemptCount           │
    │ 2. If correct, increment correctCount│
    │ 3. Update avgTimeSpent              │
    │ 4. If wrong & same option repeated: │
    │    increment confusionCount         │
    │ 5. Set lastAttemptedAt              │
    └─────────────────────────────────────┘
         ↓
    Calculate accuracy = correct/attempts
         ↓
    If accuracy < 60%:
         ↓
    Mark as weak concept
         ↓
    Use in adaptive retest algorithm
         ↓
    Show in analytics dashboard
```

---

## 🔄 Caching Strategy (Future Enhancement)

```
Request → Check Redis Cache
              ↓
         Cache Hit?
         ↓         ↓
        Yes        No
         ↓         ↓
    Return     Query Database
    Cached         ↓
    Data      Store in Cache
         ↓         ↓
         └─────────┘
              ↓
         Return Data

Cache Keys:
- user:{userId}:profile
- cert:{certId}:topics
- topic:{topicId}:concepts
- leaderboard:{period}:{date}
- analytics:{userId}:dashboard

Cache TTL:
- User profile: 5 minutes
- Certifications: 1 hour
- Topics/Concepts: 1 hour
- Leaderboard: 5 minutes
- Analytics: 10 minutes
```

---

## 📧 Email Flow

```
User Requests Password Reset
         ↓
    [POST /api/auth/forgot-password]
         ↓
    ┌─────────────────────────────────────┐
    │ Password Reset Process:             │
    │ 1. Check if user exists             │
    │ 2. Generate random token (nanoid)   │
    │ 3. Set expiry (1 hour)              │
    │ 4. Save to PasswordResetToken       │
    │ 5. Build reset URL with token       │
    │ 6. Send email via Nodemailer        │
    │ 7. Return success (no user info)    │
    └─────────────────────────────────────┘
         ↓
    User receives email
         ↓
    User clicks reset link
         ↓
    [GET /auth/reset-password?token=X]
         ↓
    Show password reset form
         ↓
    User enters new password
         ↓
    [POST /api/auth/reset-password]
         ↓
    ┌─────────────────────────────────────┐
    │ Reset Password Process:             │
    │ 1. Validate token                   │
    │ 2. Check expiry                     │
    │ 3. Hash new password (bcrypt)       │
    │ 4. Update user password             │
    │ 5. Delete token                     │
    │ 6. Return success                   │
    └─────────────────────────────────────┘
         ↓
    User redirected to login
```

---

**Boss, yeh complete architecture aur data flow hai! Ab aap easily samajh sakte ho ki system kaise kaam karta hai aur data kaise flow hota hai!** 🏗️
