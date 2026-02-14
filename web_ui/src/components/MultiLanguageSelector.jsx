/**
 * Multi-Language Selector - Beautiful UI for language selection
 */

import React, { useState } from 'react';
import '../styles/ModernUI.css';

const LANGUAGES = [
  // Major Global Languages
  { code: 'en', name: 'English', flag: '🇺🇸', nativeName: 'English' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸', nativeName: 'Español' },
  { code: 'fr', name: 'French', flag: '🇫🇷', nativeName: 'Français' },
  { code: 'de', name: 'German', flag: '🇩🇪', nativeName: 'Deutsch' },
  { code: 'pt', name: 'Portuguese', flag: '🇵🇹', nativeName: 'Português' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳', nativeName: '中文' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳', nativeName: 'हिन्दी' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦', nativeName: 'العربية' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵', nativeName: '日本語' },
  { code: 'it', name: 'Italian', flag: '🇮🇹', nativeName: 'Italiano' },
  { code: 'ru', name: 'Russian', flag: '🇷🇺', nativeName: 'Русский' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷', nativeName: '한국어' },
  
  // European Languages
  { code: 'nl', name: 'Dutch', flag: '🇳🇱', nativeName: 'Nederlands' },
  { code: 'pl', name: 'Polish', flag: '🇵🇱', nativeName: 'Polski' },
  { code: 'sv', name: 'Swedish', flag: '🇸🇪', nativeName: 'Svenska' },
  { code: 'no', name: 'Norwegian', flag: '🇳🇴', nativeName: 'Norsk' },
  { code: 'da', name: 'Danish', flag: '🇩🇰', nativeName: 'Dansk' },
  { code: 'fi', name: 'Finnish', flag: '🇫🇮', nativeName: 'Suomi' },
  { code: 'el', name: 'Greek', flag: '🇬🇷', nativeName: 'Ελληνικά' },
  { code: 'cs', name: 'Czech', flag: '🇨🇿', nativeName: 'Čeština' },
  { code: 'ro', name: 'Romanian', flag: '🇷🇴', nativeName: 'Română' },
  { code: 'uk', name: 'Ukrainian', flag: '🇺🇦', nativeName: 'Українська' },
  { code: 'tr', name: 'Turkish', flag: '🇹🇷', nativeName: 'Türkçe' },
  
  // Asian & Middle Eastern Languages
  { code: 'vi', name: 'Vietnamese', flag: '🇻🇳', nativeName: 'Tiếng Việt' },
  { code: 'th', name: 'Thai', flag: '🇹🇭', nativeName: 'ไทย' },
  { code: 'id', name: 'Indonesian', flag: '🇮🇩', nativeName: 'Bahasa Indonesia' },
  { code: 'he', name: 'Hebrew', flag: '🇮🇱', nativeName: 'עברית' },
  { code: 'fa', name: 'Persian', flag: '🇮🇷', nativeName: 'فارسی' },
  { code: 'ur', name: 'Urdu', flag: '🇵🇰', nativeName: 'اردو' },
  { code: 'bn', name: 'Bengali', flag: '🇧🇩', nativeName: 'বাংলা' },
  { code: 'ta', name: 'Tamil', flag: '🇮🇳', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', flag: '🇮🇳', nativeName: 'తెలుగు' },
  { code<p className="text-muted mt-sm">
          <strong>✨ 43 Languages Available</strong> - Select as many as you need!
        </p>
        : 'mr', name: 'Marathi', flag: '🇮🇳', nativeName: 'मराठी' },
  
  // Other Major Languages
  { code: 'ms', name: 'Malay', flag: '🇲🇾', nativeName: 'Bahasa Melayu' },
  { code: 'fil', name: 'Filipino', flag: '🇵🇭', nativeName: 'Filipino' },
  { code: 'hu', name: 'Hungarian', flag: '🇭🇺', nativeName: 'Magyar' },
  { code: 'sk', name: 'Slovak', flag: '🇸🇰', nativeName: 'Slovenčina' },
  { code: 'bg', name: 'Bulgarian', flag: '🇧🇬', nativeName: 'Български' },
  { code: 'hr', name: 'Croatian', flag: '🇭🇷', nativeName: 'Hrvatski' },
  { code: 'sr', name: 'Serbian', flag: '🇷🇸', nativeName: 'Српски' },
  { code: 'ca', name: 'Catalan', flag: '🇪🇸', nativeName: 'Català' },
  { code: 'af', name: 'Afrikaans', flag: '🇿🇦', nativeName: 'Afrikaans' },
  { code: 'sw', name: 'Swahili', flag: '🇰🇪', nativeName: 'Kiswahili' },
];

function MultiLanguageSelector({ selectedLanguages, onChange, maxSelection = null, showNative = true }) {
  const toggleLanguage = (code) => {
    if (selectedLanguages.includes(code)) {
      // Remove language
      onChange(selectedLanguages.filter(lang => lang !== code));
    } else {
      // Add language (check max)
      if (maxSelection && selectedLanguages.length >= maxSelection) {
        alert(`You can select up to ${maxSelection} languages`);
        return;
      }
      onChange([...selectedLanguages, code]);
    }
  };

  return (
    <div className="language-selector fade-in">
      <div className="mb-md">
        <h3>🌍 Select Languages</h3>
        <p className="text-muted">
          Choose the languages your voice agent should support. Your agent will automatically
          detect and respond in the customer's preferred language.
        </p>
        {maxSelection && (
          <p className="text-muted mt-sm">
            <strong>Selected: {selectedLanguages.length}/{maxSelection}</strong>
          </p>
        )}
      </div>

      <div className="language-grid">
        {LANGUAGES.map(language => (
          <div
            key={language.code}
            className={`language-option ${selectedLanguages.includes(language.code) ? 'selected' : ''}`}
            onClick={() => toggleLanguage(language.code)}
          >
            <div className="language-flag">{language.flag}</div>
            <div className="language-name">{language.name}</div>
            {showNative && (
              <div className="language-code">{language.nativeName}</div>
            )}
            {selectedLanguages.includes(language.code) && (
              <div style={{ marginTop: '8px' }}>
                <span style={{
                  background: '#10B981',
                  color: 'white',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '0.75rem',
                  fontWeight: '600'
                }}>
                  ✓
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="info-box mt-lg">
        <h4>💡 Pro Tips:</h4>
        <ul>
          <li><strong>43 Languages Available</strong> - From English to Swahili, covering global markets</li>
          <li><strong>Start with 1-3 languages</strong> - Focus on your main customer base</li>
          <li><strong>Auto-detection</strong> - Agent automatically detects customer's language</li>
          <li><strong>Multi-language transcription</strong> - Uses Deepgram's multi-language support</li>
          <li><strong>Add more later</strong> - You can enable additional languages anytime</li>
        </ul>
      </div>
    </div>
  );
}

export default MultiLanguageSelector;
