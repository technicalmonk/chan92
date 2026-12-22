"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface Preferences {
  defaultExportFormat: 'text' | 'markdown' | 'html';
  includeTimestampInExports: boolean;
  darkMode: boolean;
  contentGeneration: {
    twitterMaxLength: number;
    redditStyle: 'casual' | 'formal' | 'academic';
    chanStyle: 'casual' | 'edgy' | 'neutral';
    blogStyle: 'casual' | 'professional' | 'technical';
  };
}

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

interface PreferencesContextType {
  preferences: Preferences;
  updatePreferences: (newPrefs: Partial<Preferences>) => void;
  updateContentGenerationPreferences: (newPrefs: Partial<Preferences['contentGeneration']>) => void;
  resetPreferencesToDefault: () => void;
}

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedPrefs = localStorage.getItem('user-preferences');
        if (storedPrefs) {
          const parsed = JSON.parse(storedPrefs);
          const { llmProvider, ...rest } = parsed;
          void llmProvider;
          return { ...defaultPreferences, ...rest };
        }
      } catch (error) {
        console.error('Failed to parse stored preferences:', error);
      }
    }
    return defaultPreferences;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user-preferences', JSON.stringify(preferences));
    }
  }, [preferences]);

  const updatePreferences = (newPrefs: Partial<Preferences>) => {
    setPreferences(prev => ({
      ...prev,
      ...newPrefs,
    }));
  };

  const updateContentGenerationPreferences = (newContentPrefs: Partial<Preferences['contentGeneration']>) => {
    setPreferences(prev => ({
      ...prev,
      contentGeneration: {
        ...prev.contentGeneration,
        ...newContentPrefs,
      },
    }));
  };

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

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (context === undefined) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return context;
}
