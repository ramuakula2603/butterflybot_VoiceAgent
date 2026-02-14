/**
 * Industry Template Selector - Beautiful UX for selecting business templates
 */

import React, { useState, useEffect } from 'react';
import '../styles/ModernUI.css';

// 20+ Industry templates with full details
const INDUSTRY_TEMPLATES = {
  // Education
  school_k12: {
    name: "School (K-12)",
    icon: "🏫",
    category: "Education",
    description: "Elementary, middle, and high schools",
    languages: ["en", "es", "fr", "de", "zh"],
    color: "#3B82F6"
  },
  college_university: {
    name: "College/University",
    icon: "🎓",
    category: "Education",
    description: "Higher education institutions",
    languages: ["en", "es", "fr", "de", "zh", "ar"],
    color: "#8B5CF6"
  },
  
  // Healthcare
  hospital_medical: {
    name: "Hospital/Medical Center",
    icon: "🏥",
    category: "Healthcare",
    description: "Hospitals and medical facilities",
    languages: ["en", "es", "zh", "ar", "hi"],
    color: "#EF4444"
  },
  dental_clinic: {
    name: "Dental Practice",
    icon: "🦷",
    category: "Healthcare",
    description: "Dental offices and clinics",
    languages: ["en", "es", "fr"],
    color: "#06B6D4"
  },
  
  // Retail
  jewelry_store: {
    name: "Jewelry Store",
    icon: "💎",
    category: "Retail",
    description: "Jewelry retail and custom design",
    languages: ["en", "es", "ar", "zh"],
    color: "#F59E0B"
  },
  
  // Industrial
  mining_industrial: {
    name: "Mining/Industrial",
    icon: "⛏️",
    category: "Industrial",
    description: "Mining and industrial services",
    languages: ["en", "es", "pt", "ru"],
    color: "#64748B"
  },
  
  // Professional Services
  law_firm: {
    name: "Law Firm",
    icon: "⚖️",
    category: "Professional Services",
    description: "Legal services and practices",
    languages: ["en", "es", "fr", "zh"],
    color: "#1E40AF"
  },
  accounting_firm: {
    name: "Accounting Firm",
    icon: "🧾",
    category: "Professional Services",
    description: "Accounting and tax services",
    languages: ["en", "es", "zh"],
    color: "#14532D"
  },
  
  // Hospitality
  hotel_resort: {
    name: "Hotel/Resort",
    icon: "🏨",
    category: "Hospitality",
    description: "Hotels and accommodations",
    languages: ["en", "es", "fr", "de", "zh", "ja", "ar"],
    color: "#BE123C"
  },
  restaurant: {
    name: "Restaurant",
    icon: "🍽️",
    category: "Hospitality",
    description: "Dining establishments",
    languages: ["en", "es", "fr", "it", "zh", "ja"],
    color: "#DC2626"
  },
  
  // Real Estate
  real_estate: {
    name: "Real Estate Agency",
    icon: "🏘️",
    category: "Real Estate",
    description: "Property sales and management",
    languages: ["en", "es", "zh", "ar"],
    color: "#059669"
  },
  
  // Automotive
  car_dealership: {
    name: "Car Dealership",
    icon: "🚗",
    category: "Automotive",
    description: "Auto sales and service",
    languages: ["en", "es", "fr", "de"],
    color: "#0891B2"
  },
  
  // Fitness & Wellness
  fitness_gym: {
    name: "Gym/Fitness Center",
    icon: "💪",
    category: "Fitness & Wellness",
    description: "Fitness facilities and training",
    languages: ["en", "es", "pt", "fr"],
    color: "#EA580C"
  },
  spa_wellness: {
    name: "Spa/Wellness Center",
    icon: "🧖",
    category: "Fitness & Wellness",
    description: "Spa and beauty services",
    languages: ["en", "es", "fr", "ar"],
    color: "#D946EF"
  },
  
  // Technology
  it_services: {
    name: "IT Services",
    icon: "💻",
    category: "Technology",
    description: "IT support and services",
    languages: ["en", "es", "hi", "zh"],
    color: "#4F46E5"
  },
  saas_sales: {
    name: "SaaS/Software Sales",
    icon: "☁️",
    category: "Technology",
    description: "Software as a Service",
    languages: ["en", "es", "fr", "de", "pt"],
    color: "#7C3AED"
  },
  
  // Home Services
  hvac_plumbing: {
    name: "HVAC/Plumbing",
    icon: "🔧",
    category: "Home Services",
    description: "Home maintenance services",
    languages: ["en", "es"],
    color: "#0284C7"
  },
  
  // Financial Services
  insurance_agency: {
    name: "Insurance Agency",
    icon: "🛡️",
    category: "Financial Services",
    description: "Insurance sales and services",
    languages: ["en", "es"],
    color: "#15803D"
  },
  
  // General
  customer_support: {
    name: "Customer Support",
    icon: "🎧",
    category: "Professional Services",
    description: "General customer support",
    languages: ["en", "es", "fr", "de", "pt", "hi", "zh", "ja"],
    color: "#6366F1"
  }
};

const LANGUAGE_INFO = {
  en: { name: "English", flag: "🇺🇸" },
  es: { name: "Spanish", flag: "🇪🇸" },
  fr: { name: "French", flag: "🇫🇷" },
  de: { name: "German", flag: "🇩🇪" },
  pt: { name: "Portuguese", flag: "🇵🇹" },
  zh: { name: "Chinese", flag: "🇨🇳" },
  hi: { name: "Hindi", flag: "🇮🇳" },
  ar: { name: "Arabic", flag: "🇸🇦" },
  ja: { name: "Japanese", flag: "🇯🇵" },
  it: { name: "Italian", flag: "🇮🇹" },
  ru: { name: "Russian", flag: "🇷🇺" },
  ko: { name: "Korean", flag: "🇰🇷" },
  nl: { name: "Dutch", flag: "🇳🇱" },
  pl: { name: "Polish", flag: "🇵🇱" },
  sv: { name: "Swedish", flag: "🇸🇪" },
  no: { name: "Norwegian", flag: "🇳🇴" },
  da: { name: "Danish", flag: "🇩🇰" },
  fi: { name: "Finnish", flag: "🇫🇮" },
  el: { name: "Greek", flag: "🇬🇷" },
  cs: { name: "Czech", flag: "🇨🇿" },
  ro: { name: "Romanian", flag: "🇷🇴" },
  uk: { name: "Ukrainian", flag: "🇺🇦" },
  tr: { name: "Turkish", flag: "🇹🇷" },
  vi: { name: "Vietnamese", flag: "🇻🇳" },
  th: { name: "Thai", flag: "🇹🇭" },
  id: { name: "Indonesian", flag: "🇮🇩" },
  he: { name: "Hebrew", flag: "🇮🇱" },
  fa: { name: "Persian", flag: "🇮🇷" },
  ur: { name: "Urdu", flag: "🇵🇰" },
  bn: { name: "Bengali", flag: "🇧🇩" },
  ta: { name: "Tamil", flag: "🇮🇳" },
  te: { name: "Telugu", flag: "🇮🇳" },
  mr: { name: "Marathi", flag: "🇮🇳" },
  ms: { name: "Malay", flag: "🇲🇾" },
  fil: { name: "Filipino", flag: "🇵🇭" },
  hu: { name: "Hungarian", flag: "🇭🇺" },
  sk: { name: "Slovak", flag: "🇸🇰" },
  bg: { name: "Bulgarian", flag: "🇧🇬" },
  hr: { name: "Croatian", flag: "🇭🇷" },
  sr: { name: "Serbian", flag: "🇷🇸" },
  ca: { name: "Catalan", flag: "🇪🇸" },
  af: { name: "Afrikaans", flag: "🇿🇦" },
  sw: { name: "Swahili", flag: "🇰🇪" }
};

function IndustryTemplateSelector({ onSelect, selectedTemplate }) {
  const [customBusinessName, setCustomBusinessName] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);

  // Group templates by category for organized dropdown
  const groupedTemplates = Object.entries(INDUSTRY_TEMPLATES).reduce((acc, [key, template]) => {
    if (!acc[template.category]) {
      acc[template.category] = [];
    }
    acc[template.category].push({ id: key, ...template });
    return acc;
  }, {});

  const handleSelectChange = (e) => {
    const value = e.target.value;
    
    if (value === 'other') {
      setShowCustomInput(true);
      onSelect(value);
    } else {
      setShowCustomInput(false);
      setCustomBusinessName('');
      onSelect(value);
    }
  };

  const handleCustomNameChange = (e) => {
    setCustomBusinessName(e.target.value);
    // Pass custom business data to parent
    onSelect('other', e.target.value);
  };

  // Get selected template details
  const selectedTemplateData = selectedTemplate && selectedTemplate !== 'other' 
    ? INDUSTRY_TEMPLATES[selectedTemplate] 
    : null;

  return (
    <div className="template-selector fade-in">
      <div className="text-center mb-xl">
        <h2>Choose Your Industry</h2>
        <p className="subtitle">
          Select your business type from the dropdown. We'll automatically configure the agent's
          voice, prompts, and lead capture fields for your industry.
        </p>
      </div>

      {/* Business Type Dropdown */}
      <div className="form-group">
        <label htmlFor="industry-select" className="form-label">
          <strong>Select Your Business Type</strong>
        </label>
        <select
          id="industry-select"
          className="industry-dropdown"
          value={selectedTemplate || ''}
          onChange={handleSelectChange}
        >
          <option value="" disabled>-- Choose your industry --</option>
          
          {Object.entries(groupedTemplates).map(([category, templates]) => (
            <optgroup key={category} label={category}>
              {templates.map(template => (
                <option key={template.id} value={template.id}>
                  {template.icon} {template.name}
                </option>
              ))}
            </optgroup>
          ))}
          
          <option value="other">🔧 Other (Custom Business)</option>
        </select>
      </div>

      {/* Custom Business Name Input (shown when Other is selected) */}
      {showCustomInput && selectedTemplate === 'other' && (
        <div className="form-group fade-in">
          <label htmlFor="custom-business" className="form-label">
            <strong>Enter Your Business Type</strong>
          </label>
          <input
            id="custom-business"
            type="text"
            className="form-input"
            placeholder="e.g., Pet Grooming, Landscaping, Photography Studio..."
            value={customBusinessName}
            onChange={handleCustomNameChange}
          />
          <p className="hint-text">
            We'll use a general template that you can customize in the next steps.
          </p>
        </div>
      )}

      {/* Selected Template Preview */}
      {selectedTemplateData && (
        <div className="template-preview fade-in">
          <div className="preview-header">
            <span className="preview-icon">{selectedTemplateData.icon}</span>
            <div>
              <h3>{selectedTemplateData.name}</h3>
              <span className="badge" style={{ background: selectedTemplateData.color }}>
                {selectedTemplateData.category}
              </span>
            </div>
          </div>
          
          <p className="preview-description">{selectedTemplateData.description}</p>
          
          <div className="preview-languages">
            <strong>Supported Languages:</strong>
            <div className="language-badges">
              {selectedTemplateData.languages.map(lang => (
                <span key={lang} className="language-badge" title={LANGUAGE_INFO[lang]?.name}>
                  {LANGUAGE_INFO[lang]?.flag} {LANGUAGE_INFO[lang]?.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedTemplate === 'other' && customBusinessName && (
        <div className="template-preview fade-in">
          <div className="preview-header">
            <span className="preview-icon">🔧</span>
            <div>
              <h3>{customBusinessName}</h3>
              <span className="badge" style={{ background: '#6366F1' }}>Custom Business</span>
            </div>
          </div>
          <p className="preview-description">
            We'll use a flexible template that you can customize completely in the next steps.
          </p>
        </div>
      )}

      <div className="info-box mt-xl">
        <p>
          ✨ <strong>Pro Tip:</strong> Each industry template includes pre-configured prompts,
          voice settings, and lead fields optimized for your business type. You can further
          customize everything in the following steps!
        </p>
      </div>
    </div>
  );
}

export default IndustryTemplateSelector;
