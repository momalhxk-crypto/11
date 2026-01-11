
export enum SecurityLevel {
  HIGH = 'High',
  MEDIUM = 'Medium',
  LOW = 'Low',
  CRITICAL = 'Critical'
}

export interface User {
  id: string;
  username: string;
  isTwoFactorEnabled: boolean;
  lastLogin: Date;
  ipAddress: string;
}

export interface EmergencyCode {
  code: string;
  isUsed: boolean;
}

export interface VaultFileVersion {
  id: string;
  updatedAt: Date;
  size: number;
  action: string; // e.g., "Modified", "Restored"
}

export interface VaultFile {
  id: string;
  name: string;
  size: number; // in bytes
  type: string; // 'folder' for folders
  updatedAt: Date;
  encrypted: boolean;
  shared: boolean;
  shareLinkActive?: boolean;
  folderId?: string;
  versions?: VaultFileVersion[];
}

export interface VaultNote {
  id: string;
  title: string;
  contentCiphertext: string; // Simulated encrypted content
  updatedAt: Date;
  tags: string[];
}

export interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}

export interface ActivityLogEntry {
  id: string;
  action: string;
  timestamp: Date;
  ipAddress: string;
  location: string;
  device: string;
  status: 'Success' | 'Failed' | 'Warning';
}

export interface SecurityScoreMetrics {
  twoFactorEnabled: boolean;
  passwordComplexity: number; // 0-100
  failedLoginAttempts: number;
  activeShareLinks: number;
  activeSessions: number;
  vaultUnlockedMinutes: number;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  VAULT = 'VAULT',
  NOTEPAD = 'NOTEPAD',
  AI_CHAT = 'AI_CHAT',
  ACTIVITY = 'ACTIVITY',
  SETTINGS = 'SETTINGS',
  LOCKED = 'LOCKED'
}