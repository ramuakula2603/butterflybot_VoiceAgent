/**
 * Onboarding Step 1 - Business Profile
 */

import React, { useState } from 'react';
import IndustryTemplateSelector from '../IndustryTemplateSelector';
import '../../styles/OnboardingSteps.css';

const TIMEZONES = [
  'UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Asia/Dubai', 'Australia/Sydney'
];

const COUNTRIES = [
  { code: 'US', name: '🇺🇸 United States' },
  { code: 'CA', name: '🇨🇦 Canada' },
  { code: 'UK', name: '🇬🇧 United Kingdom' },
  { code: 'AU', name: '🇦🇺 Australia' },
  { code: 'IN', name: '🇮🇳 India' },
  { code: 'DE', name: '🇩🇪 Germany' },
  { code: 'FR', name: '🇫🇷 France' },
  { code: 'JP', name: '🇯🇵 Japan' },
  { code: 'SG', name: '🇸🇬 Singapore' },
  { code: 'NZ', name: '🇳🇿 New Zealand' }
];

const STATES_BY_COUNTRY = {
  US: [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
    'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
    'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
    'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
    'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
    'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
    'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
    'Wisconsin', 'Wyoming'
  ],
  CA: [
    'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
    'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island',
    'Quebec', 'Saskatchewan', 'Yukon'
  ],
  UK: ['England', 'Scotland', 'Wales', 'Northern Ireland'],
  AU: [
    'New South Wales', 'Queensland', 'South Australia', 'Tasmania', 'Victoria',
    'Western Australia', 'Australian Capital Territory', 'Northern Territory'
  ],
  IN: [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
    'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
    'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
    'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
  ],
  DE: ['Baden-Württemberg', 'Bavaria', 'Berlin', 'Brandenburg', 'Bremen', 'Hamburg', 'Hesse', 'Lower Saxony', 'Mecklenburg-Vorpommern', 'North Rhine-Westphalia', 'Rhineland-Palatinate', 'Saarland', 'Saxony', 'Saxony-Anhalt', 'Schleswig-Holstein', 'Thuringia'],
  FR: ['Ile-de-France', 'Provence-Alpes-Côte d\'Azur', 'Auvergne-Rhône-Alpes', 'Nouvelle-Aquitaine', 'Occitanie', 'Bourgogne-Franche-Comté', 'Grand Est', 'Hauts-de-France', 'Pays de la Loire', 'Bretagne'],
  JP: ['Tokyo', 'Kyoto', 'Osaka', 'Hokkaido', 'Okinawa', 'Fukuoka', 'Hiroshima', 'Nagoya', 'Saitama', 'Kanagawa'],
  SG: ['Central Singapore', 'East Singapore', 'North Singapore', 'North-East Singapore', 'West Singapore'],
  NZ: ['Auckland', 'Canterbury', 'Gisborne', 'Hawke\'s Bay', 'Manawatū-Wanganui', 'Marlborough', 'Nelson', 'Northland', 'Otago', 'Southland', 'Taranaki', 'Tasman', 'Waikato', 'Wellington', 'West Coast']
};

const CITIES_BY_STATE = {
  // US - Major cities per state (sample)
  'California': ['Los Angeles', 'San Francisco', 'San Diego', 'Sacramento', 'Long Beach', 'Oakland', 'Anaheim'],
  'Texas': ['Houston', 'Dallas', 'Austin', 'San Antonio', 'Fort Worth', 'Arlington', 'Corpus Christi'],
  'New York': ['New York City', 'Buffalo', 'Rochester', 'Yonkers', 'Syracuse', 'Albany'],
  'Florida': ['Miami', 'Tampa', 'Orlando', 'Jacksonville', 'Fort Lauderdale', 'Tallahassee'],
  'Illinois': ['Chicago', 'Aurora', 'Rockford', 'Joliet', 'Naperville', 'Springfield'],
  'Pennsylvania': ['Philadelphia', 'Pittsburgh', 'Allentown', 'Erie', 'Reading'],
  'Ohio': ['Columbus', 'Cleveland', 'Cincinnati', 'Toledo', 'Akron', 'Dayton'],
  'Georgia': ['Atlanta', 'Augusta', 'Savannah', 'Columbus', 'Macon'],
  'Michigan': ['Detroit', 'Grand Rapids', 'Warren', 'Sterling Heights', 'Ann Arbor'],
  'North Carolina': ['Charlotte', 'Raleigh', 'Greensboro', 'Durham', 'Winston-Salem'],
  // Add more as needed
};

const ZIP_CODES_BY_CITY = {
  // US Sample zip codes
  'Los Angeles': ['90001', '90002', '90003', '90004', '90005', '90007', '90008', '90011'],
  'San Francisco': ['94102', '94103', '94104', '94105', '94107', '94108', '94109'],
  'New York City': ['10001', '10002', '10003', '10004', '10005', '10006', '10007', '10009'],
  'Chicago': ['60601', '60602', '60603', '60604', '60605', '60606', '60607'],
  'Houston': ['77001', '77002', '77003', '77004', '77005', '77006', '77007'],
  // Add more as needed
};

function Step1BusinessProfile({ onNext }) {
  const [formData, setFormData] = useState({
    business_name: '',
    industry: '',
    custom_business: '',
    contact_email: '',
    country: 'US',
    state: '',
    city: '',
    zip_code: '',
    timezone: 'UTC',
    languages: ['en']
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updatedData = {
      [name]: value
    };
    
    // Reset dependent fields when parent changes
    if (name === 'country') {
      updatedData.state = '';
      updatedData.city = '';
      updatedData.zip_code = '';
    } else if (name === 'state') {
      updatedData.city = '';
      updatedData.zip_code = '';
    } else if (name === 'city') {
      updatedData.zip_code = '';
    }
    
    setFormData(prev => ({
      ...prev,
      ...updatedData
    }));
    setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleIndustrySelect = (industryId, customName) => {
    setFormData(prev => ({
      ...prev,
      industry: industryId,
      custom_business: customName || ''
    }));
    setErrors(prev => ({ ...prev, industry: '' }));
  };

  const handleLanguageToggle = (lang) => {
    setFormData(prev => ({
      ...prev,
      languages: prev.languages.includes(lang)
        ? prev.languages.filter(l => l !== lang)
        : [...prev.languages, lang].sort()
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.business_name.trim()) {
      newErrors.business_name = 'Business name is required';
    }
    
    if (!formData.industry) {
      newErrors.industry = 'Please select your business type';
    }
    
    if (formData.industry === 'other' && !formData.custom_business.trim()) {
      newErrors.industry = 'Please enter your business type';
    }
    
    if (!formData.contact_email.includes('@')) {
      newErrors.contact_email = 'Valid email is required';
    }
    
    if (!formData.country) {
      newErrors.country = 'Please select a country';
    }
    
    if (!formData.state) {
      newErrors.state = 'Please select a state/province';
    }
    
    if (!formData.city) {
      newErrors.city = 'Please select a city';
    }
    
    if (formData.languages.length === 0) {
      newErrors.languages = 'Select at least one language';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateForm()) {
      onNext(formData);
    }
  };

  return (
    <div className="step-form">
      <h2>Tell us about your business</h2>
      <p className="step-subtitle">We'll customize the voice agent for your specific industry.</p>

      <div className="form-group">
        <label>Business Name *</label>
        <input
          type="text"
          name="business_name"
          placeholder="Your company name"
          value={formData.business_name}
          onChange={handleChange}
          className={errors.business_name ? 'error' : ''}
        />
        {errors.business_name && <span className="error-text">{errors.business_name}</span>}
      </div>

      {/* Industry Template Selector - Dropdown */}
      <div className="form-group">
        <IndustryTemplateSelector 
          onSelect={handleIndustrySelect}
          selectedTemplate={formData.industry}
        />
        {errors.industry && <span className="error-text">{errors.industry}</span>}
      </div>

      <div className="form-group">
        <label>Email Address *</label>
        <input
          type="email"
          name="contact_email"
          placeholder="your.email@company.com"
          value={formData.contact_email}
          onChange={handleChange}
          className={errors.contact_email ? 'error' : ''}
        />
        {errors.contact_email && <span className="error-text">{errors.contact_email}</span>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Country *</label>
          <select name="country" value={formData.country} onChange={handleChange} className={errors.country ? 'error' : ''}>
            <option value="">Select Country</option>
            {COUNTRIES.map(country => (
              <option key={country.code} value={country.code}>{country.name}</option>
            ))}
          </select>
          {errors.country && <span className="error-text">{errors.country}</span>}
        </div>

        <div className="form-group">
          <label>State/Province *</label>
          <select name="state" value={formData.state} onChange={handleChange} className={errors.state ? 'error' : ''}>
            <option value="">Select State/Province</option>
            {formData.country && STATES_BY_COUNTRY[formData.country] && STATES_BY_COUNTRY[formData.country].map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
          {errors.state && <span className="error-text">{errors.state}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>City *</label>
          <select name="city" value={formData.city} onChange={handleChange} className={errors.city ? 'error' : ''}>
            <option value="">Select City</option>
            {formData.state && CITIES_BY_STATE[formData.state] && CITIES_BY_STATE[formData.state].map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
          {errors.city && <span className="error-text">{errors.city}</span>}
        </div>

        <div className="form-group">
          <label>Zip Code</label>
          <select name="zip_code" value={formData.zip_code} onChange={handleChange} className={errors.zip_code ? 'error' : ''}>
            <option value="">Select Zip Code</option>
            {formData.city && ZIP_CODES_BY_CITY[formData.city] && ZIP_CODES_BY_CITY[formData.city].map(zip => (
              <option key={zip} value={zip}>{zip}</option>
            ))}
          </select>
          {errors.zip_code && <span className="error-text">{errors.zip_code}</span>}
        </div>
      </div>

      <div className="form-group">
        <label>Timezone</label>
        <select name="timezone" value={formData.timezone} onChange={handleChange}>
          {TIMEZONES.map(tz => (
            <option key={tz} value={tz}>{tz}</option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>Languages *</label>
        <p className="help-text">Select all languages your voice agent should support (43 languages available!)</p>
        <div className="language-checkboxes">
          {[
            { code: 'en', label: '🇺🇸 English' },
            { code: 'es', label: '🇪🇸 Spanish' },
            { code: 'fr', label: '🇫🇷 French' },
            { code: 'de', label: '🇩🇪 German' },
            { code: 'pt', label: '🇵🇹 Portuguese' },
            { code: 'zh', label: '🇨🇳 Chinese' },
            { code: 'hi', label: '🇮🇳 Hindi' },
            { code: 'ar', label: '🇸🇦 Arabic' },
            { code: 'ja', label: '🇯🇵 Japanese' },
            { code: 'it', label: '🇮🇹 Italian' },
            { code: 'ru', label: '🇷🇺 Russian' },
            { code: 'ko', label: '🇰🇷 Korean' },
            { code: 'nl', label: '🇳🇱 Dutch' },
            { code: 'pl', label: '🇵🇱 Polish' },
            { code: 'tr', label: '🇹🇷 Turkish' },
            { code: 'vi', label: '🇻🇳 Vietnamese' },
            { code: 'th', label: '🇹🇭 Thai' },
            { code: 'id', label: '🇮🇩 Indonesian' },
            { code: 'he', label: '🇮🇱 Hebrew' },
            { code: 'bn', label: '🇧🇩 Bengali' },
            { code: 'ur', label: '🇵🇰 Urdu' },
            { code: 'ta', label: '🇮🇳 Tamil' },
            { code: 'fil', label: '🇵🇭 Filipino' },
            { code: 'sw', label: '🇰🇪 Swahili' }
          ].map(lang => (
            <label key={lang.code} className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.languages.includes(lang.code)}
                onChange={() => handleLanguageToggle(lang.code)}
              />
              <span>{lang.label}</span>
            </label>
          ))}
        </div>
        <p className="help-text mt-sm">
          💡 <strong>Tip:</strong> Select primary languages here. You can enable all 43 languages in the next step!
        </p>
        {errors.languages && <span className="error-text">{errors.languages}</span>}
      </div>

      <div className="form-actions">
        <button className="btn-next" onClick={handleNext}>
          Next Step →
        </button>
      </div>
    </div>
  );
}

export default Step1BusinessProfile;
