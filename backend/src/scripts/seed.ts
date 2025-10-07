import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

async function main() {
  logger.info('Starting database seed...');

  // Create sample question bank
  const questions = [
    // Frontend Developer Questions
    {
      question: "What is the difference between let, const, and var in JavaScript?",
      type: "TECHNICAL",
      category: "TECHNICAL_DEPTH",
      role: "Frontend Developer",
      experienceLevel: "FRESHER",
      difficulty: "EASY",
      tags: ["javascript", "variables", "fundamentals"],
      followUpPatterns: ["Can you give an example?", "What about hoisting?"],
    },
    {
      question: "Explain the concept of React hooks and give examples.",
      type: "TECHNICAL",
      category: "ROLE_SPECIFIC",
      role: "Frontend Developer",
      experienceLevel: "JUNIOR_1_3",
      difficulty: "MEDIUM",
      tags: ["react", "hooks", "frontend"],
      followUpPatterns: ["How do you handle side effects?", "What about custom hooks?"],
    },
    {
      question: "How would you optimize a React application for performance?",
      type: "TECHNICAL",
      category: "ROLE_SPECIFIC",
      role: "Frontend Developer",
      experienceLevel: "MID_3_7",
      difficulty: "HARD",
      tags: ["react", "performance", "optimization"],
      followUpPatterns: ["What about bundle size?", "How do you measure performance?"],
    },

    // Backend Developer Questions
    {
      question: "Explain the difference between SQL and NoSQL databases.",
      type: "TECHNICAL",
      category: "TECHNICAL_DEPTH",
      role: "Backend Developer",
      experienceLevel: "FRESHER",
      difficulty: "EASY",
      tags: ["database", "sql", "nosql"],
      followUpPatterns: ["When would you use each?", "What about ACID properties?"],
    },
    {
      question: "How do you handle authentication and authorization in a REST API?",
      type: "TECHNICAL",
      category: "ROLE_SPECIFIC",
      role: "Backend Developer",
      experienceLevel: "JUNIOR_1_3",
      difficulty: "MEDIUM",
      tags: ["auth", "api", "security"],
      followUpPatterns: ["What about JWT tokens?", "How do you handle refresh tokens?"],
    },
    {
      question: "Design a system to handle millions of requests per day.",
      type: "TECHNICAL",
      category: "SYSTEM_DESIGN",
      role: "Backend Developer",
      experienceLevel: "SENIOR_7_PLUS",
      difficulty: "EXPERT",
      tags: ["system-design", "scalability", "architecture"],
      followUpPatterns: ["How would you handle failures?", "What about data consistency?"],
    },

    // Behavioral Questions
    {
      question: "Tell me about a time when you had to work with a difficult team member.",
      type: "BEHAVIORAL",
      category: "TEAMWORK",
      role: "General",
      experienceLevel: "JUNIOR_1_3",
      difficulty: "MEDIUM",
      tags: ["teamwork", "conflict-resolution", "communication"],
      followUpPatterns: ["How did you handle it?", "What did you learn?"],
    },
    {
      question: "Describe a project where you had to learn a new technology quickly.",
      type: "BEHAVIORAL",
      category: "PROBLEM_SOLVING",
      role: "General",
      experienceLevel: "MID_3_7",
      difficulty: "MEDIUM",
      tags: ["learning", "adaptability", "problem-solving"],
      followUpPatterns: ["How did you approach learning?", "What challenges did you face?"],
    },
    {
      question: "How do you handle tight deadlines and pressure?",
      type: "BEHAVIORAL",
      category: "GENERAL",
      role: "General",
      experienceLevel: "FRESHER",
      difficulty: "EASY",
      tags: ["pressure", "time-management", "stress"],
      followUpPatterns: ["Can you give a specific example?", "How do you prioritize tasks?"],
    },

    // HR Questions
    {
      question: "Why do you want to work for our company?",
      type: "HR",
      category: "COMPANY_CULTURE",
      role: "General",
      experienceLevel: "FRESHER",
      difficulty: "EASY",
      tags: ["motivation", "company-culture", "fit"],
      followUpPatterns: ["What do you know about us?", "How do you see yourself fitting in?"],
    },
    {
      question: "Where do you see yourself in 5 years?",
      type: "HR",
      category: "GENERAL",
      role: "General",
      experienceLevel: "JUNIOR_1_3",
      difficulty: "EASY",
      tags: ["career-goals", "future", "ambition"],
      followUpPatterns: ["How does this role help you get there?", "What skills do you want to develop?"],
    },
  ];

  // Insert questions
  for (const q of questions) {
    await prisma.questionBank.create({
      data: {
        question: q.question,
        type: q.type,
        category: q.category,
        role: q.role,
        experienceLevel: q.experienceLevel,
        difficulty: q.difficulty,
        tags: JSON.stringify(q.tags),
        followUpPatterns: JSON.stringify(q.followUpPatterns),
      },
    });
  }

  logger.info(`Seeded ${questions.length} questions`);

  // Create sample achievements
  const achievements = [
    {
      type: "INTERVIEW_COUNT",
      title: "First Steps",
      description: "Complete your first mock interview",
      iconUrl: "/icons/first-interview.svg",
    },
    {
      type: "INTERVIEW_COUNT",
      title: "Getting Started",
      description: "Complete 5 mock interviews",
      iconUrl: "/icons/five-interviews.svg",
    },
    {
      type: "INTERVIEW_COUNT",
      title: "Interview Pro",
      description: "Complete 10 mock interviews",
      iconUrl: "/icons/ten-interviews.svg",
    },
    {
      type: "SCORE_IMPROVEMENT",
      title: "Rising Star",
      description: "Improve your average score by 20 points",
      iconUrl: "/icons/improvement.svg",
    },
    {
      type: "CONSISTENCY_STREAK",
      title: "Consistent Learner",
      description: "Practice for 7 consecutive days",
      iconUrl: "/icons/streak.svg",
    },
    {
      type: "CONFIDENCE_BOOST",
      title: "Confidence Builder",
      description: "Score 90+ on confidence in 3 interviews",
      iconUrl: "/icons/confidence.svg",
    },
    {
      type: "COMMUNICATION_EXCELLENCE",
      title: "Great Communicator",
      description: "Score 85+ on communication in 5 interviews",
      iconUrl: "/icons/communication.svg",
    },
  ];

  // Note: Achievements will be created per user, so we don't seed them globally
  logger.info('Sample achievements defined');

  logger.info('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    logger.error('Database seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
