# Certification Practice Platform

A comprehensive, SEO-optimized certification exam practice platform built with Next.js 15, PostgreSQL, Prisma, TailwindCSS, and shadcn/ui.

## Features

- **Topic-wise Practice Sets**: Basic (10), Standard (20), Advanced (30), and Custom question sets
- **Full Mock Tests**: Timed, exam-style tests with pass prediction
- **Adaptive Retest System**: AI-powered retests focusing on weak concepts (60% weak, 25% related, 15% new)
- **Analytics Dashboard**: Track accuracy, time, and weakness heatmaps
- **Daily Quiz**: 10 MCQs with XP rewards and streak tracking
- **Gamification**: XP points, levels, streaks, and badges
- **Leaderboard**: Daily, weekly, and monthly rankings
- **Study Plan Generator**: AI-generated personalized study roadmaps
- **Admin Panel**: Manage certifications, topics, concepts, and questions
- **SEO Optimized**: Static generation, metadata, sitemaps, and structured data

## Tech Stack

- **Frontend/Backend**: Next.js 15 (App Router)
- **Database**: PostgreSQL (via Docker)
- **ORM**: Prisma
- **UI**: TailwindCSS + shadcn/ui
- **Auth**: NextAuth (ready for integration)
- **Caching**: Redis (optional, via Docker)

## Getting Started

### Prerequisites

- Node.js 18+ 
- Docker and Docker Compose
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd certification-practice-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and update the database URL if needed.

4. **Start Docker services**
   ```bash
   npm run docker:up
   # or
   docker-compose up -d
   ```

5. **Set up the database**
   ```bash
   # Generate Prisma client
   npm run db:generate

   # Push schema to database
   npm run db:push

   # Or run migrations
   npm run db:migrate
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

7. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Docker Services

The platform includes the following Docker services:

- **PostgreSQL**: Database server (port 5432)
- **pgAdmin**: Database management UI (port 5050)
  - Email: admin@certplatform.com
  - Password: admin123
- **Redis**: Caching (port 6379)

To stop services:
```bash
npm run docker:down
# or
docker-compose down
```

## Project Structure

```
├── app/                    # Next.js App Router pages
│   ├── certifications/     # Certification listing and detail pages
│   ├── [cert]/             # Dynamic certification routes
│   ├── admin/              # Admin panel
│   ├── analytics/          # Analytics dashboard
│   ├── leaderboard/        # Leaderboard pages
│   └── api/                # API routes
├── components/             # React components
│   ├── ui/                 # shadcn/ui components
│   ├── landing/            # Landing page sections
│   ├── practice/           # Practice interface components
│   └── admin/              # Admin components
├── lib/                    # Utility functions
│   ├── prisma.ts           # Prisma client
│   ├── adaptive-retest.ts  # Adaptive retest engine
│   ├── gamification.ts     # XP, streaks, badges
│   ├── leaderboard.ts      # Leaderboard calculations
│   └── seo.ts              # SEO utilities
├── prisma/                 # Prisma schema and migrations
│   └── schema.prisma       # Database schema
└── public/                 # Static assets
```

## Database Schema

The platform uses the following main models:

- **Certification**: IT certifications (AWS, Azure, Kubernetes, etc.)
- **Topic**: Topics within certifications
- **Concept**: Fine-grained sub-topics
- **Question**: Practice questions with multiple choice options
- **User**: User accounts with gamification stats
- **Attempt**: Test session records
- **QuestionAttempt**: Per-question attempt logs
- **WeakConceptStats**: User-specific weakness tracking
- **DailyChallenge**: Daily quiz records
- **Leaderboard**: Ranking entries
- **StudyPlan**: AI-generated study plans
- **AdminUser**: Admin accounts

## API Routes

- `POST /api/questions` - Create a new question
- `GET /api/questions` - Fetch questions with filters
- `POST /api/attempts` - Submit a test attempt

## SEO Features

- Static generation for certification and topic pages
- Dynamic sitemap generation (`/sitemap.xml`)
- JSON-LD structured data (QAPage, BreadcrumbList, Course)
- Optimized metadata for all pages
- SEO-friendly URLs

## Admin Panel

Access the admin panel at `/admin` to:
- Add certifications
- Add topics and concepts
- Add questions with multiple choice options
- Tag questions with difficulty and concepts

## Development

### Database Management

```bash
# Open Prisma Studio
npm run db:studio

# Create a new migration
npm run db:migrate
```

### Code Structure

- **Server Components**: Used for data fetching and SEO
- **Client Components**: Used for interactive UI
- **Server Actions**: Ready for form submissions (to be implemented)
- **API Routes**: RESTful endpoints for data operations

## Deployment

The platform is ready for deployment on Vercel:

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

For database, use a managed PostgreSQL service (e.g., Vercel Postgres, Supabase, or Railway).

## Future Enhancements

- [ ] NextAuth integration for authentication
- [ ] AI explanation generation (LLM integration)
- [ ] Real-time leaderboard updates
- [ ] Email notifications
- [ ] Mobile app
- [ ] Advanced analytics visualizations
- [ ] Social features (sharing, comments)

## License

MIT

