# Complete Admin System Documentation

## Overview

A comprehensive admin system for the certification practice platform with OAuth2 authentication, full CRUD operations, and AI-powered question generation.

## Features Implemented

### 1. Authentication System
- ✅ NextAuth with OAuth2 (GitHub, Google)
- ✅ Admin role checking
- ✅ Protected admin routes
- ✅ Auto-creation of admin users on first OAuth login
- ⚠️ Password reset (structure ready, needs email service)

### 2. Admin Dashboard (`/admin`)
- ✅ Total users, certifications, questions, mock tests
- ✅ Recent user registrations
- ✅ Weekly activity stats
- ✅ Card-based UI with shadcn components

### 3. Certification Management (`/admin/certifications`)
- ✅ Create, Read, Update, Delete
- ✅ Price management (isFree, price fields)
- ✅ Image URL support
- ✅ Public/Private visibility toggle
- ✅ Provider field

### 4. Topic Management (`/admin/topics`)
- ✅ Create, Read, Update, Delete
- ✅ Linked to certifications
- ✅ Order/reordering system
- ✅ Description support

### 5. Concept Management (`/admin/concepts`)
- ✅ Create, Read, Update, Delete
- ✅ Linked to topics
- ✅ Difficulty tags
- ✅ Weight for adaptive system

### 6. Question Management (`/admin/questions`)
- ✅ Manual question creation
- ✅ Edit/Delete questions
- ✅ Tag with certification, topic, concepts
- ✅ Difficulty (1-5 scale)
- ✅ Explanation and reference links
- ⚠️ CSV/JSON import (structure ready)

### 7. AI Question Generation (`/admin/ai-generate`)
- ✅ OpenAI GPT-4o-mini integration
- ✅ Certification, topic, concept selection
- ✅ Difficulty selection (1-5)
- ✅ Custom instructions
- ✅ Batch generation (1-20 questions)
- ✅ Auto-save to database

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Add to `.env`:

```env
# Database (already set)
DATABASE_URL="postgresql://certadmin:certpass123@localhost:5432/certification_db?schema=public"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-change-in-production"

# OAuth Providers
GITHUB_CLIENT_ID="your-github-client-id"
GITHUB_CLIENT_SECRET="your-github-client-secret"
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# OpenAI API
OPENAI_API_KEY="your-openai-api-key"
```

### 3. Update Database Schema

```bash
npm run db:push
```

### 4. Run Development Server

```bash
npm run dev
```

## OAuth Setup

### GitHub OAuth
1. Go to GitHub Settings > Developer settings > OAuth Apps
2. Create new OAuth App
3. Set Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
4. Copy Client ID and Secret to `.env`

### Google OAuth
1. Go to Google Cloud Console
2. Create OAuth 2.0 credentials
3. Set Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
4. Copy Client ID and Secret to `.env`

## Admin Access

1. First user to sign in via OAuth automatically becomes ADMIN
2. Subsequent users are assigned USER role
3. Only ADMIN role can access `/admin` routes
4. To manually promote a user to ADMIN, update the `admin_users` table:

```sql
UPDATE admin_users SET role = 'ADMIN' WHERE email = 'user@example.com';
```

## API Routes

### Admin Protected Routes
- `/admin` - Dashboard
- `/admin/certifications` - Certification management
- `/admin/topics` - Topic management
- `/admin/concepts` - Concept management
- `/admin/questions` - Question management
- `/admin/ai-generate` - AI question generation
- `/admin/settings` - Settings (placeholder)

### Public Auth Routes
- `/auth/signin` - Sign in page
- `/auth/unauthorized` - Access denied page

## Server Actions

All admin operations use secure server actions with `requireAdmin()` check:

- `app/admin/certifications/actions.ts`
- `app/admin/topics/actions.ts`
- `app/admin/concepts/actions.ts`
- `app/admin/questions/actions.ts`
- `app/admin/ai-generate/actions.ts`

## Database Schema Updates

### Certification Model
- Added: `isFree`, `price`, `imageUrl`, `isPublic`
- Added relation to `Question`

### Topic Model
- Added: `order` field for reordering

### Concept Model
- Added: `description`, `difficulty`, `weight`

### Question Model
- Added: `certificationId`, `referenceLinks` (String[])
- Changed: `difficulty` from String to Int (1-5)

### AdminUser Model
- Updated: `role` enum (ADMIN | USER)
- Added: `image` field

### New Models
- `PasswordResetToken` - For password reset functionality

## AI Question Generation

### How It Works
1. Admin selects certification, topic, concepts (optional)
2. Sets difficulty (1-5) and number of questions (1-20)
3. Optionally adds custom instructions
4. System calls OpenAI GPT-4o-mini API
5. Generated questions are parsed and saved to database
6. Questions include options, correct answers, and explanations

### Prompt Engineering
The system uses a structured prompt that:
- Specifies certification and topic context
- Includes concept focus if selected
- Sets difficulty level
- Requests specific JSON format
- Ensures 4 options per question with 1 correct answer

## Next Steps / TODO

1. **Password Reset**
   - Email service integration (SendGrid, Resend, etc.)
   - Token generation and validation
   - Reset password page

2. **Question Import**
   - CSV parser
   - JSON import
   - Bulk upload UI

3. **Enhanced Features**
   - Question preview before saving
   - Question version history
   - Bulk operations
   - Export questions

4. **Settings Page**
   - System configuration
   - API key management
   - User management

## Security Notes

- All admin routes are protected by `requireAdmin()` middleware
- Server actions validate admin access
- OAuth tokens are handled securely by NextAuth
- Database operations use Prisma for type safety

## Troubleshooting

### NextAuth Adapter Issue
If you see Prisma adapter errors, ensure:
1. `@next-auth/prisma-adapter` is installed
2. Database has `Account`, `Session`, `VerificationToken` tables (auto-created by NextAuth)

### OpenAI API Errors
- Check API key is set in `.env`
- Verify API key has credits
- Check rate limits

### Database Connection
- Ensure Docker containers are running
- Check DATABASE_URL in `.env`
- Run `npm run db:push` to sync schema

