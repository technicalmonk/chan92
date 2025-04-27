"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Define the preferences interface
interface Preferences {
  // Default export format
  defaultExportFormat: 'text' | 'markdown' | 'html';
  // Include timestamps in exported files
  includeTimestampInExports: boolean;
  // Dark mode preference
  darkMode: boolean;
  // Content generation settings
  contentGeneration: {
    // Character length preference for Twitter/X content
    twitterMaxLength: number;
    // Style preferences for each platform
    redditStyle: 'casual' | 'formal' | 'academic';
    chanStyle: 'casual' | 'edgy' | 'neutral';
    blogStyle: 'casual' | 'professional' | 'technical';
  };
}

// Default preferences
export const defaultPreferences: Preferences = {
  defaultExportFormat: 'markdown',
  includeTimestampInExports: true,
  darkMode: false,
  contentGeneration: {
    twitterMaxLength: 280,
    redditStyle: 'casual',
    chanStyle: 'neutral',
    blogStyle: 'professional',
  },
};

// Create the context
interface PreferencesContextType {
  preferences: Preferences;
  updatePreferences: (newPrefs: Partial<Preferences>) => void;
  updateContentGenerationPreferences: (newPrefs: Partial<Preferences['contentGeneration']>) => void;
  resetPreferencesToDefault: () => void;
}

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

// Provider component
export function PreferencesProvider({ children }: { children: ReactNode }) {
  // Initialize state from localStorage or default
  const [preferences, setPreferences] = useState<Preferences>(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedPrefs = localStorage.getItem('user-preferences');
        if (storedPrefs) {
          return JSON.parse(storedPrefs);
        }
      } catch (error) {
        console.error('Failed to parse stored preferences:', error);
      }
    }
    return defaultPreferences;
  });

  // Update preferences in localStorage when they change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user-preferences', JSON.stringify(preferences));
    }
  }, [preferences]);

  // Function to update preferences
  const updatePreferences = (newPrefs: Partial<Preferences>) => {
    setPreferences(prev => ({
      ...prev,
      ...newPrefs,
    }));
  };

  // Function to update content generation preferences
  const updateContentGenerationPreferences = (newContentPrefs: Partial<Preferences['contentGeneration']>) => {
    setPreferences(prev => ({
      ...prev,
      contentGeneration: {
        ...prev.contentGeneration,
        ...newContentPrefs,
      },
    }));
  };

  // Function to reset preferences to default
  const resetPreferencesToDefault = () => {
    setPreferences(defaultPreferences);
  };

  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        updatePreferences,
        updateContentGenerationPreferences,
        resetPreferencesToDefault,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

// Custom hook to use the preferences context
export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (context === undefined) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return context;
} 