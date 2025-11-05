export interface AuditTask {
  id: string;
  url: string;
  task: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  jobId?: string;
  liveUrl?: string;
  createdAt: Date;
  completedAt?: Date;
  finalResult?: string;
  steps?: number;
  error?: string;
  recordingUrl?: string;
  videoRecordingUrl?: string;
  screenshots?: string[];
  sessionId?: string;
}

export interface AuditConfig {
  url: string;
  task: string;
  maxSteps?: number;
  useProxy?: boolean;
  solveCaptchas?: boolean;
  useStealth?: boolean;
}

export interface AuditResult {
  jobId: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  data?: {
    finalResult?: string;
    steps?: any[];
    sessionId?: string;
  };
  error?: string;
  liveUrl?: string;
  recordingUrl?: string;
  videoRecordingUrl?: string;
}
