import { AuditTask } from '@/types'

const STORAGE_KEY = 'amrotest_audits'

export const auditStorage = {
  // Get all audits from localStorage
  getAll(): AuditTask[] {
    if (typeof window === 'undefined') return []
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      return data ? JSON.parse(data) : []
    } catch (error) {
      console.error('Error reading audits from storage:', error)
      return []
    }
  },

  // Get a single audit by jobId
  getById(jobId: string): AuditTask | null {
    const audits = this.getAll()
    return audits.find((audit) => audit.jobId === jobId) || null
  },

  // Save a new audit
  save(audit: AuditTask): void {
    if (typeof window === 'undefined') return
    try {
      const audits = this.getAll()
      audits.unshift(audit) // Add to beginning
      localStorage.setItem(STORAGE_KEY, JSON.stringify(audits))
    } catch (error) {
      console.error('Error saving audit to storage:', error)
    }
  },

  // Update an existing audit
  update(jobId: string, updates: Partial<AuditTask>): void {
    if (typeof window === 'undefined') return
    try {
      const audits = this.getAll()
      const index = audits.findIndex((audit) => audit.jobId === jobId)
      if (index !== -1) {
        audits[index] = { ...audits[index], ...updates }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(audits))
      }
    } catch (error) {
      console.error('Error updating audit in storage:', error)
    }
  },

  // Delete an audit
  delete(jobId: string): void {
    if (typeof window === 'undefined') return
    try {
      const audits = this.getAll()
      const filtered = audits.filter((audit) => audit.jobId !== jobId)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
    } catch (error) {
      console.error('Error deleting audit from storage:', error)
    }
  },

  // Clear all audits
  clear(): void {
    if (typeof window === 'undefined') return
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch (error) {
      console.error('Error clearing audits from storage:', error)
    }
  },
}
