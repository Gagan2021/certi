# Quick Start Guide - CertPlatform

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database
- OpenAI API key
- Gmail account (for email service)

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local

# Configure .env.local with:
DATABASE_URL=postgresql://user:password@localhost:5432/certification_db
OPENAI_API_KEY=your_openai_key
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_secret_key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Run database migrations
npx prisma migrate dev

# Start development server
npm run dev
```

Visit `http://localhost:3000`

---

## 📚 Key Features

### For Users
- **Practice:** Multiple difficulty levels and modes
- **Mock Tests:** AI-generated exam simulations
- **Analytics:** Track performance and weak concepts
- **Leaderboards:** Compete with other learners
- **Gamification:** Earn XP, level up, maintain streaks

### For Admins
- **Content Management:** Create certifications, topics, questions
- **AI Generation:** Auto-generate questions and topics
- **Mock Tests:** Create and manage mock tests
- **User Management:** View and manage users
- **Analytics:** Monitor platform statistics

---

## 🔑 Admin Access

1. Create admin account in database:
```sql
INSERT INTO admin_users (email, name, role, "createdAt", "updatedAt")
VALUES ('admin@example.com', 'Admin', 'ADMIN', NOW(), NOW());
```

2. Access admin panel: `/admin`

---

## 📖 Main Pages

### User Pages
- `/` - Home page
- `/certifications` - Browse certifications
- `/mock-tests` - Mock test dashboard
- `/dashboard` - User dashboard
- `/analytics` - Performance analytics
- `/leaderboard` - Leaderboards
- `/profile` - User profile
- `/blogs` - Blog articles

### Static Pages
- `/about` - About the platform
- `/privacy-policy` - Privacy policy
- `/terms-of-service` - Terms of service
- `/disclaimer` - Disclaimer
- `/help-center` - Help center with FAQs
- `/contact` - Contact form

### Admin Pages
- `/admin` - Dashboard
- `/admin/certifications` - Manage certifications
- `/admin/topics` - Manage topics
- `/admin/topics/generate` - AI topic generator
- `/admin/questions` - Manage questions
- `/admin/mock-tests` - Manage mock tests
- `/admin/ai-generate` - AI question generator

---

## 🔌 API Endpoints

### Authentication
```
POST /api/auth/[...nextauth]
POST /api/auth/check-user
POST /api/auth/forgot-password
POST /api/auth/reset-password
```

### Questions
```
GET /api/questions
POST /api/questions
GET /api/questions/[id]
PUT /api/questions/[id]
DELETE /api/questions/[id]
GET /api/questions/by-difficulty
```

### Mock Tests
```
GET /api/mock-tests?certificationId=X
POST /api/mock-tests
GET /api/mock-tests/[id]
DELETE /api/mock-tests/[id]
POST /api/mock-tests/generate
```

### Topics
```
GET /api/topics
POST /api/topics
GET /api/topics/[id]
PUT /api/topics/[id]
DELETE /api/topics/[id]
POST /api/topics/generate
```

### Analytics
```
GET /api/analytics/dashboard
GET /api/leaderboard
```

---

## 🎯 Common Tasks

### Create a Certification
1. Go to `/admin/certifications`
2. Click "Add Certification"
3. Fill in details
4. Save

### Generate Topics with AI
1. Go to `/admin/topics/generate`
2. Select certification
3. Set number of topics (1-20)
4. Click "Generate Topics with AI"
5. Review and confirm

### Generate Mock Test
1. Go to `/admin/mock-tests`
2. Select certification
3. Choose difficulty level
4. Set question count
5. Click "Generate Mock Test"

### Add Questions
1. Go to `/admin/questions`
2. Click "Add Question"
3. Fill in question details
4. Add options and mark correct answer
5. Save

---

## 🔍 Weak Concepts Algorithm

The platform automatically identifies weak concepts using:
- **Accuracy:** Correct answers / Total attempts
- **Confusion:** Repeated wrong options
- **Time:** Average time spent vs topic average
- **Recency:** Recent attempts weighted higher

Weak Score = (1 - accuracy) × 0.4 + confusion × 0.3 + time × 0.3

---

## 📊 Analytics Dashboard

Users can view:
- Overall accuracy and XP
- Recent attempts and daily activity
- Performance trends
- Topic-wise accuracy
- Weak concepts with recommendations
- Certification progress

---

## 🎮 Gamification System

- **XP:** Earned from practice and mock tests
- **Levels:** Calculated from total XP
- **Streaks:** Daily practice streaks
- **Leaderboards:** Daily, weekly, monthly rankings
- **Badges:** Achievements (coming soon)

---

## 🔐 Security

- NextAuth.js for authentication
- Password hashing with bcrypt
- Secure token generation
- Input validation with Zod
- Role-based access control
- HTTPS recommended for production

---

## 📱 Responsive Design

- Mobile-first approach
- Works on all devices
- Touch-friendly interfaces
- Dark mode support

---

## 🚀 Deployment

### Vercel (Recommended)
```bash
npm install -g vercel
vercel
```

### Docker
```bash
docker build -t certplatform .
docker run -p 3000:3000 certplatform
```

### Manual
```bash
npm run build
npm start
```

---

## 🐛 Troubleshooting

### Database Connection Error
- Check DATABASE_URL in .env.local
- Ensure PostgreSQL is running
- Verify database exists

### OpenAI API Error
- Check OPENAI_API_KEY is valid
- Verify API key has sufficient credits
- Check rate limits

### Email Not Sending
- Verify SMTP credentials
- Enable "Less secure app access" for Gmail
- Check email service logs

---

## 📞 Support

- Help Center: `/help-center`
- Contact: `/contact`
- Email: support@certplatform.com

---

## 📚 Documentation

- API Documentation: See FINAL_IMPLEMENTATION_SUMMARY.md
- Database Schema: See prisma/schema.prisma
- Architecture: See FINAL_IMPLEMENTATION_SUMMARY.md

---

## 🎉 You're Ready!

The platform is production-ready. Start by:
1. Creating certifications
2. Adding topics and questions
3. Generating mock tests
4. Inviting users to practice

Happy learning! 🎓
