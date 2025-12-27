# Mock Test Generation - How It Works

**Date:** December 27, 2025
**Status:** ✅ OPTIMIZED

---

## 📋 Overview

Mock tests are generated using **existing questions from the database**, not AI-generated questions. AI is only used for naming and description.

---

## 🔄 Generation Process

### Step 1: Fetch Existing Questions
```typescript
const questions = await prisma.question.findMany({
  where: {
    certificationId: validatedData.certificationId,
    difficulty: { gte: minDifficulty },
  },
  select: { id: true, difficulty: true },
  take: validatedData.totalQuestions * 2, // Get more to select from
});
```

**What happens:**
- Fetches all questions for the certification
- Filters by minimum difficulty level
- Gets 2x the required questions (for better selection)

### Step 2: Balanced Question Selection
```typescript
const selectedQuestions = selectBalancedQuestions(
  questions,
  validatedData.totalQuestions,
  validatedData.difficulty
);
```

**Selection Algorithm:**

**Expert Level (60% hard, 40% medium):**
- 60% of questions with difficulty 4-5
- 40% of questions with difficulty 3

**Advanced Level (50% hard, 50% medium):**
- 50% of questions with difficulty 4-5
- 50% of questions with difficulty 3

**Mixed Level (33% each):**
- 33% easy (difficulty 1-2)
- 33% medium (difficulty 3)
- 33% hard (difficulty 4-5)

### Step 3: AI-Generated Name
```typescript
const nameResponse = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{
    role: "user",
    content: `Generate a professional mock test name for ${certification.name}...`
  }],
  max_tokens: 50,
});
```

**Example outputs:**
- "AWS Solutions Architect Professional Practice Exam"
- "Azure Administrator Certification Mock Test"
- "Kubernetes CKAD Comprehensive Assessment"

### Step 4: AI-Generated Description
```typescript
const descriptionResponse = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{
    role: "user",
    content: `Create a brief description for a mock test...
    The test has ${selectedQuestions.length} questions with ${validatedData.difficulty} difficulty...`
  }],
  max_tokens: 100,
});
```

**Example outputs:**
- "Advanced level mock test with 50 challenging questions covering all AWS certification domains"
- "Expert-level assessment designed to prepare you for the Azure Administrator exam"

### Step 5: Create Mock Test Record
```typescript
const mockTest = await prisma.mockTest.create({
  data: {
    certificationId,
    name: mockTestName,
    description: mockTestDescription,
    totalQuestions: selectedQuestions.length,
    timeLimit: Math.ceil((selectedQuestions.length / 60) * 90),
    passingScore: 70,
    difficulty,
    questionIds: selectedQuestions.map((q) => q.id),
    generatedBy: user?.id,
    isPublished: true,
  },
});
```

---

## 📊 Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│ Admin clicks "Generate Mock Test"                            │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ Select Certification & Difficulty Level                      │
│ - Certification: AWS Solutions Architect                     │
│ - Difficulty: Advanced                                       │
│ - Question Count: 50                                         │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ Fetch Existing Questions from Database                       │
│ - WHERE certificationId = 'aws-sa'                           │
│ - WHERE difficulty >= 3 (medium and above)                   │
│ - LIMIT 100 (2x the required 50)                             │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ Balanced Selection Algorithm                                 │
│ - 50% Hard (difficulty 4-5): 25 questions                    │
│ - 50% Medium (difficulty 3): 25 questions                    │
│ - Shuffle for randomness                                     │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ AI Generates Mock Test Name                                  │
│ - Input: Certification name                                  │
│ - Output: "AWS Solutions Architect Professional Mock Test"   │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ AI Generates Description                                     │
│ - Input: Cert name, question count, difficulty              │
│ - Output: "Advanced level test with 50 questions..."         │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ Create Mock Test Record in Database                          │
│ - Store: name, description, question IDs, metadata           │
│ - Status: Published                                          │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ Return Mock Test to Admin                                    │
│ - Display in list                                            │
│ - Ready for users to take                                    │
└─────────────────────────────────────────────────────────────┘
```

---

## ✅ Advantages of This Approach

### 1. **Quality Assurance**
- Questions are already vetted and in the system
- No AI-generated incorrect questions
- Consistent with existing question bank

### 2. **Balanced Difficulty**
- Intelligent selection algorithm
- Ensures proper difficulty distribution
- Matches exam patterns

### 3. **Efficiency**
- No need to generate new questions
- Faster mock test creation
- Reuses existing content

### 4. **Variety**
- Different combinations each time
- Randomized question order
- Multiple mock tests possible

### 5. **AI Enhancement**
- AI used for naming and description
- Makes mock tests more professional
- Better user experience

---

## 🎯 Example Workflow

**Scenario:** Admin wants to create a mock test for AWS Solutions Architect

1. **Admin Input:**
   - Certification: AWS Solutions Architect
   - Difficulty: Advanced
   - Questions: 50

2. **System Processing:**
   - Fetches 100 questions (difficulty >= 3)
   - Selects 25 hard + 25 medium questions
   - Shuffles for randomness

3. **AI Generation:**
   - Name: "AWS Solutions Architect Professional Practice Exam"
   - Description: "Advanced level mock test with 50 challenging questions covering all AWS certification domains"

4. **Result:**
   - Mock test created with 50 existing questions
   - Ready for users to take
   - Can be taken multiple times

---

## 📈 Statistics

### Current Implementation
- ✅ Uses existing questions: YES
- ✅ AI-generated questions: NO
- ✅ Balanced selection: YES
- ✅ AI naming: YES
- ✅ AI description: YES

### Question Sources
- Database questions only
- Filtered by difficulty
- Balanced distribution
- Randomized selection

---

## 🔧 Configuration

### Difficulty Levels
```typescript
minDifficulty = 2  // Mixed: Easy, Medium, Hard
minDifficulty = 3  // Advanced: Medium, Hard
minDifficulty = 4  // Expert: Hard, Very Hard
```

### Time Calculation
```typescript
timeLimit = Math.ceil((totalQuestions / 60) * 90)
// ~90 seconds per question
// 50 questions = ~75 minutes
```

### Passing Score
```typescript
passingScore = 70 // 70% required to pass
```

---

## 🚀 Future Enhancements

### Possible Improvements
1. **Topic-based selection** - Select questions from specific topics
2. **Concept-based selection** - Focus on weak concepts
3. **Time-based selection** - Questions based on average time
4. **Performance-based selection** - Based on user's past performance
5. **Custom selection** - Admin manually selects questions

---

## 📝 Summary

**Mock Test Generation:**
- ✅ Uses existing questions from database
- ✅ Intelligent balanced selection algorithm
- ✅ AI generates professional names and descriptions
- ✅ No AI-generated questions (quality assured)
- ✅ Fast and efficient
- ✅ Variety through randomization

**Status:** ✅ PRODUCTION READY

---

**Generated:** December 27, 2025
**Status:** ✅ OPTIMIZED & DOCUMENTED
