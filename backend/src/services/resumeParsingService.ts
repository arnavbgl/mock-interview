import pdf from 'pdf-parse'
import mammoth from 'mammoth'
import natural from 'natural'
import { logger } from '@/utils/logger'

export interface ParsedResumeData {
  skills: string[]
  experience: string
  projects: string[]
  education: string
  currentRole?: string
  companies: string[]
  achievements: string[]
  rawText: string
}

export class ResumeParsingService {
  
  /**
   * Parse PDF or DOCX resume and extract structured data
   */
  async parseResume(buffer: Buffer, mimeType: string): Promise<ParsedResumeData> {
    try {
      let text = ''
      
      if (mimeType === 'application/pdf') {
        const pdfData = await pdf(buffer)
        text = pdfData.text
      } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const docxResult = await mammoth.extractRawText({ buffer })
        text = docxResult.value
      } else {
        throw new Error('Unsupported file type. Please upload PDF or DOCX files only.')
      }

      logger.info(`Successfully extracted text from resume. Length: ${text.length} characters`)
      
      return this.extractStructuredData(text)
    } catch (error) {
      logger.error('Failed to parse resume:', error)
      throw new Error('Failed to parse resume. Please ensure the file is a valid PDF or DOCX.')
    }
  }

  /**
   * Extract structured data from resume text using NLP
   */
  private extractStructuredData(text: string): ParsedResumeData {
    const normalizedText = text.toLowerCase()
    
    return {
      skills: this.extractSkills(normalizedText),
      experience: this.extractExperience(normalizedText),
      projects: this.extractProjects(text),
      education: this.extractEducation(text),
      currentRole: this.extractCurrentRole(text),
      companies: this.extractCompanies(text),
      achievements: this.extractAchievements(text),
      rawText: text
    }
  }

  /**
   * Extract technical and soft skills from resume
   */
  private extractSkills(text: string): string[] {
    const skillKeywords = [
      // Programming Languages
      'javascript', 'python', 'java', 'c++', 'c#', 'php', 'ruby', 'go', 'rust', 'swift', 'kotlin',
      'typescript', 'scala', 'r', 'matlab', 'sql', 'html', 'css',
      
      // Frameworks & Libraries
      'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'spring', 'laravel',
      'bootstrap', 'jquery', 'redux', 'next.js', 'nuxt.js', 'gatsby', 'svelte',
      
      // Databases
      'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'oracle', 'sqlite', 'cassandra',
      
      // Cloud & DevOps
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'git', 'github', 'gitlab',
      'terraform', 'ansible', 'linux', 'nginx', 'apache',
      
      // Data Science & ML
      'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'pandas', 'numpy', 'scikit-learn',
      'data analysis', 'data visualization', 'tableau', 'power bi',
      
      // Mobile Development
      'react native', 'flutter', 'ios', 'android', 'xamarin',
      
      // Soft Skills
      'leadership', 'communication', 'teamwork', 'problem solving', 'analytical thinking',
      'project management', 'agile', 'scrum', 'time management'
    ]

    const foundSkills = skillKeywords.filter(skill => {
      const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
      return regex.test(text)
    })

    // Also extract skills from common skill sections
    const skillSections = this.extractSection(text, ['skills', 'technical skills', 'technologies', 'expertise'])
    if (skillSections.length > 0) {
      const sectionSkills = this.extractSkillsFromSection(skillSections[0])
      foundSkills.push(...sectionSkills)
    }

    return [...new Set(foundSkills)] // Remove duplicates
  }

  /**
   * Extract years of experience
   */
  private extractExperience(text: string): string {
    // Look for patterns like "5 years", "3+ years", "2-4 years"
    const experiencePatterns = [
      /(\d+)\+?\s*years?\s*of\s*experience/i,
      /(\d+)\s*years?\s*experience/i,
      /(\d+)-(\d+)\s*years/i,
      /(\d+)\+\s*years/i
    ]

    for (const pattern of experiencePatterns) {
      const match = text.match(pattern)
      if (match) {
        return match[0]
      }
    }

    // If no explicit mention, try to infer from work history dates
    const yearPattern = /\b(19|20)\d{2}\b/g
    const years = text.match(yearPattern)?.map(y => parseInt(y)) || []
    
    if (years.length >= 2) {
      const minYear = Math.min(...years)
      const maxYear = Math.max(...years)
      const experienceYears = new Date().getFullYear() - minYear
      
      if (experienceYears > 0 && experienceYears < 50) {
        return `${experienceYears} years (estimated)`
      }
    }

    return 'Not specified'
  }

  /**
   * Extract project information
   */
  private extractProjects(text: string): string[] {
    const projectSections = this.extractSection(text, ['projects', 'personal projects', 'key projects', 'notable projects'])
    
    if (projectSections.length === 0) return []

    const projectText = projectSections[0]
    
    // Split by bullet points or line breaks to get individual projects
    const projects = projectText
      .split(/[•\-\*]|\n/)
      .map(p => p.trim())
      .filter(p => p.length > 10 && p.length < 200) // Filter reasonable project descriptions
      .slice(0, 5) // Limit to 5 projects

    return projects
  }

  /**
   * Extract education information
   */
  private extractEducation(text: string): string {
    const educationSections = this.extractSection(text, ['education', 'academic background', 'qualifications'])
    
    if (educationSections.length > 0) {
      return educationSections[0].trim().slice(0, 300) // Limit length
    }

    // Look for degree patterns
    const degreePatterns = [
      /\b(bachelor|master|phd|doctorate|mba|ms|bs|ba|ma|btech|mtech)\b.*?\b(in|of)\b.*?\b(from|at)\b.*?\b(university|college|institute)\b/gi,
      /\b(bsc|msc|bca|mca|be|me)\b.*?\b(from|at)\b.*?\b(university|college|institute)\b/gi
    ]

    for (const pattern of degreePatterns) {
      const match = text.match(pattern)
      if (match) {
        return match[0]
      }
    }

    return 'Not specified'
  }

  /**
   * Extract current role/position
   */
  private extractCurrentRole(text: string): string | undefined {
    const rolePatterns = [
      /current.*?position.*?:?\s*([^\n]+)/i,
      /currently.*?working.*?as.*?([^\n]+)/i,
      /present.*?:?\s*([^\n]+)/i
    ]

    for (const pattern of rolePatterns) {
      const match = text.match(pattern)
      if (match && match[1]) {
        return match[1].trim().slice(0, 100)
      }
    }

    return undefined
  }

  /**
   * Extract company names
   */
  private extractCompanies(text: string): string[] {
    const companyPatterns = [
      /\b(at|@)\s+([A-Z][a-zA-Z\s&,\.]+?)(?:\s*,|\s*\n|\s*\.|$)/g,
      /\b(worked\s+at|employed\s+at|joined)\s+([A-Z][a-zA-Z\s&,\.]+?)(?:\s*,|\s*\n|\s*\.|$)/gi
    ]

    const companies: string[] = []
    
    for (const pattern of companyPatterns) {
      let match
      while ((match = pattern.exec(text)) !== null) {
        if (match[2]) {
          companies.push(match[2].trim())
        }
      }
    }

    return [...new Set(companies)].slice(0, 5) // Remove duplicates and limit
  }

  /**
   * Extract achievements
   */
  private extractAchievements(text: string): string[] {
    const achievementSections = this.extractSection(text, ['achievements', 'accomplishments', 'awards', 'honors'])
    
    if (achievementSections.length === 0) return []

    const achievementText = achievementSections[0]
    
    const achievements = achievementText
      .split(/[•\-\*]|\n/)
      .map(a => a.trim())
      .filter(a => a.length > 10 && a.length < 200)
      .slice(0, 5)

    return achievements
  }

  /**
   * Extract specific sections from resume text
   */
  private extractSection(text: string, sectionNames: string[]): string[] {
    const sections: string[] = []
    
    for (const sectionName of sectionNames) {
      const regex = new RegExp(`\\b${sectionName}\\b.*?(?=\\n\\s*\\n|\\n\\s*[A-Z][A-Z\\s]*:)`, 'gi')
      const matches = text.match(regex)
      
      if (matches) {
        sections.push(...matches)
      }
    }

    return sections
  }

  /**
   * Extract skills from a skills section text
   */
  private extractSkillsFromSection(text: string): string[] {
    // Remove common section headers
    const cleanText = text.replace(/^(technical\s+)?skills?\s*:?\s*/i, '')
    
    // Split by common delimiters
    const skills = cleanText
      .split(/[,;|•\-\*\n]/)
      .map(skill => skill.trim())
      .filter(skill => skill.length > 1 && skill.length < 30)
      .filter(skill => !/^\d+$/.test(skill)) // Remove pure numbers
    
    return skills
  }

  /**
   * Generate AI-friendly resume summary for question generation
   */
  generateResumeSummary(parsedData: ParsedResumeData): string {
    const summary = []

    if (parsedData.currentRole) {
      summary.push(`Currently working as ${parsedData.currentRole}`)
    }

    if (parsedData.experience !== 'Not specified') {
      summary.push(`Experience: ${parsedData.experience}`)
    }

    if (parsedData.skills.length > 0) {
      summary.push(`Technical skills: ${parsedData.skills.slice(0, 10).join(', ')}`)
    }

    if (parsedData.companies.length > 0) {
      summary.push(`Previous companies: ${parsedData.companies.join(', ')}`)
    }

    if (parsedData.projects.length > 0) {
      summary.push(`Key projects: ${parsedData.projects.slice(0, 3).join('; ')}`)
    }

    if (parsedData.education !== 'Not specified') {
      summary.push(`Education: ${parsedData.education}`)
    }

    return summary.join('. ')
  }
}

export const resumeParsingService = new ResumeParsingService()