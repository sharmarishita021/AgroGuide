import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { IMAGES } from '../data/imagesData';

const FAQ_CATEGORIES = ['All', 'Weather', 'Marketplace', 'Government Schemes', 'Technology'];

const FAQS = [
  {
    category: 'Weather',
    q: 'How is the live climatic weather data retrieved?',
    hi: 'AgroGuide Open-Meteo REST API, fetch और async/await का उपयोग करके मौसम की जानकारी प्राप्त करता है। मौसम अनुरोध चुने गए स्थान के अक्षांश और देशांतर का उपयोग करते हैं।',
    a: 'AgroGuide uses the Open-Meteo REST API with browser fetch and async/await. Weather requests use the selected locality coordinates. The page that displays weather data handles its own loading and error states.'
  },
  {
    category: 'Marketplace',
    q: 'How does the closest-to-farthest marketplace distance sorting work?',
    hi: 'Marketplace खरीदार और विक्रेता के coordinates का उपयोग करके दूरी निकालता है। Haversine formula से अनुमानित दूरी मिलती है और परिणाम निकटतम से सबसे दूर क्रम में दिखते हैं।',
    a: 'Marketplace products can be sorted using buyer and seller coordinates. The Haversine formula estimates the great-circle distance between two geographic points, and results can be ordered by distance.'
  },
  {
    category: 'Technology',
    q: 'How are product updates and ratings shared across components?',
    hi: 'Marketplace Context साझा स्थिति को संभालता है। Context का उपयोग करने वाले components provider की स्थिति बदलने पर अपडेट दिखा सकते हैं।',
    a: 'The Marketplace Context manages shared marketplace state. Components consuming that context can reflect updates after the provider state changes. The project also uses browser storage for persistence where implemented.'
  },
  {
    category: 'Government Schemes',
    q: 'How is scheme relevance calculated?',
    hi: 'योजना मिलान में खोज के शब्द, राज्य की पात्रता, श्रेणी और भूमि-स्वामित्व की जानकारी शामिल हो सकती है।',
    a: 'Scheme matching can consider search keywords, state applicability, category and land-holding criteria. The schemes feature contains the project-specific filtering and relevance logic.'
  },
  {
    category: 'Technology',
    q: 'Why does AgroGuide use React components?',
    hi: 'React components इंटरफ़ेस को छोटे और दोबारा उपयोग किए जा सकने वाले हिस्सों में बाँटते हैं। इससे ऐप को बनाए रखना, जाँचना और बढ़ाना आसान होता है।',
    a: 'Components divide the interface into smaller reusable pieces. This makes the application easier to maintain, test and extend.'
  },
  {
    category: 'Weather',
    q: 'Why does a weather request need latitude and longitude?',
    hi: 'मौसम सेवा सही स्थान पहचानने के लिए latitude और longitude का उपयोग करती है। स्थान चयनकर्ता ये coordinates देता है।',
    a: 'Weather services use geographic coordinates to identify the requested location. The locality selector supplies coordinates to the weather feature.'
  }
];

const INITIAL_FORM = {
  name: '',
  phone: '',
  queryType: 'Technical Question',
  message: ''
};

const FEEDBACK_STORAGE_KEY = 'agroguide-about-feedback-v1';
const DRAFT_STORAGE_KEY = 'agroguide-about-contact-draft-v1';
const FAQ_VOTES_KEY = 'agroguide-about-faq-votes-v1';
const COPY = {
  en: { weatherTitle: 'Live Weather Explorer', weatherSub: 'Search a city or district to fetch current conditions from Open-Meteo.', cityLabel: 'City or district', search: 'Get weather', loading: 'Fetching live weather...', retry: 'Retry', language: 'हिन्दी', analytics: 'Feedback Analytics', average: 'Average rating', total: 'Total reviews', fiveStar: '5-star reviews', faqHelpful: 'Was this answer helpful?', yes: 'Yes', no: 'No', votes: 'Responses', faqTitle: 'Frequently Asked Questions', faqSub: 'Search answers or filter by an agricultural topic.' },
  hi: { weatherTitle: 'लाइव मौसम जानकारी', weatherSub: 'Open-Meteo से वर्तमान मौसम जानने के लिए शहर या जिला खोजें।', cityLabel: 'शहर या जिला', search: 'मौसम देखें', loading: 'लाइव मौसम प्राप्त हो रहा है...', retry: 'दोबारा प्रयास करें', language: 'English', analytics: 'फीडबैक विश्लेषण', average: 'औसत रेटिंग', total: 'कुल समीक्षाएँ', fiveStar: '5-स्टार समीक्षाएँ', faqHelpful: 'क्या यह उत्तर उपयोगी था?', yes: 'हाँ', no: 'नहीं', votes: 'प्रतिक्रियाएँ', faqTitle: 'अक्सर पूछे जाने वाले प्रश्न', faqSub: 'उत्तर खोजें या कृषि विषय के अनुसार फ़िल्टर करें।' }
};

export default function About({ onOpenConsultation, onOpenValidationTopic }) {
  const { showToast } = useToast();

  const [openFaq, setOpenFaq] = useState(0);
  const [faqSearch, setFaqSearch] = useState('');
  const [faqCategory, setFaqCategory] = useState('All');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [feedback, setFeedback] = useState([]);
  const [language, setLanguage] = useState('en');
  const [faqVotes, setFaqVotes] = useState({});
  const [weatherCity, setWeatherCity] = useState('New Delhi');
  const [weatherData, setWeatherData] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');
  const [weatherRetry, setWeatherRetry] = useState(0);
  const [rating, setRating] = useState(0);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [editingFeedbackId, setEditingFeedbackId] = useState(null);
  const feedbackInputRef = useRef(null);
  const nameInputRef = useRef(null);
  const weatherRequestRef = useRef(0);
  const t = COPY[language];

  // Restore a saved contact draft and previously submitted local feedback once on mount.
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedDraft) {
        const parsedDraft = JSON.parse(savedDraft);
        setFormData({ ...INITIAL_FORM, ...parsedDraft });
        setDraftRestored(true);
      }

      const savedVotes = localStorage.getItem(FAQ_VOTES_KEY);
      if (savedVotes) setFaqVotes(JSON.parse(savedVotes) || {});

      const savedFeedback = localStorage.getItem(FEEDBACK_STORAGE_KEY);
      if (savedFeedback) {
        const parsedFeedback = JSON.parse(savedFeedback);
        if (Array.isArray(parsedFeedback)) setFeedback(parsedFeedback);
      }
    } catch {
      showToast('Some locally saved About page data could not be restored.', 'warning');
    }
  }, [showToast]);

  // Debounce FAQ search to avoid filtering on every keystroke.
  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(faqSearch.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [faqSearch]);

  // Persist the contact form as a draft. This is browser-local storage, not a server submission.
  useEffect(() => {
    try {
      const hasContent = Object.values(formData).some((value) => value.trim());
      if (hasContent && !formSubmitted) {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formData));
      }
    } catch {
      showToast('Unable to save your form draft in this browser.', 'warning');
    }
  }, [formData, formSubmitted, showToast]);

  // Persist feedback whenever the local feedback list changes.
  useEffect(() => {
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(feedback));
    } catch {
      showToast('Unable to save feedback in this browser.', 'warning');
    }
  }, [feedback, showToast]);

  useEffect(() => {
    try { localStorage.setItem(FAQ_VOTES_KEY, JSON.stringify(faqVotes)); }
    catch { showToast('Unable to save FAQ votes in this browser.', 'warning'); }
  }, [faqVotes, showToast]);

  const feedbackAnalytics = useMemo(() => {
    const total = feedback.length;
    const sum = feedback.reduce((value, item) => value + Number(item.rating || 0), 0);
    return { total, average: total ? (sum / total).toFixed(1) : '0.0', fiveStar: feedback.filter((item) => item.rating === 5).length, distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: feedback.filter((item) => item.rating === stars).length })) };
  }, [feedback]);

  const submitFaqVote = (question, helpful) => {
    setFaqVotes((previous) => ({ ...previous, [question]: { ...(previous[question] || { yes: 0, no: 0 }), [helpful ? 'yes' : 'no']: (previous[question]?.[helpful ? 'yes' : 'no'] || 0) + 1 } }));
    showToast('Thank you for rating this answer.', 'success');
  };

  const fetchWeather = async (event) => {
    event?.preventDefault();
    const requestId = ++weatherRequestRef.current;
    setWeatherLoading(true); setWeatherError(''); setWeatherData(null);
    try {
      const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(weatherCity.trim())}&count=1&language=en&format=json`);
      if (!geoResponse.ok) throw new Error('Location search failed. Please try again.');
      const geo = await geoResponse.json();
      const place = geo.results?.[0];
      if (!place) throw new Error('No matching location found. Check the spelling and try again.');
      const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto`);
      if (!weatherResponse.ok) throw new Error('Weather service is temporarily unavailable.');
      const json = await weatherResponse.json();
      if (requestId === weatherRequestRef.current) setWeatherData({ place, current: json.current, units: json.current_units });
    } catch (error) { if (requestId === weatherRequestRef.current) setWeatherError(error.message || 'Unable to fetch weather.'); }
    finally { if (requestId === weatherRequestRef.current) setWeatherLoading(false); }
  };

  useEffect(() => { fetchWeather(); return () => { weatherRequestRef.current += 1; }; }, [weatherRetry]);

  const filteredFaqs = useMemo(() => {
    const query = debouncedSearch.toLowerCase();
    return FAQS.filter((faq) => {
      const matchesCategory = faqCategory === 'All' || faq.category === faqCategory;
      const matchesSearch =
        !query ||
        faq.q.toLowerCase().includes(query) ||
        faq.a.toLowerCase().includes(query) ||
        faq.category.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [debouncedSearch, faqCategory]);

  const stats = useMemo(() => ([
    { label: 'Knowledge topics', value: FAQS.length, detail: 'Across key platform areas' },
    { label: 'Support categories', value: FAQ_CATEGORIES.length - 1, detail: 'Ways to explore help' },
    { label: 'Core platform pages', value: 4, detail: 'Main project areas' }
  ]), []);

  const validate = useCallback(() => {
    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = 'Full name is required.';
    } else if (formData.name.trim().length < 3) {
      nextErrors.name = 'Name must be at least 3 characters.';
    }

    if (!formData.phone.trim()) {
      nextErrors.phone = 'Mobile phone number is required.';
    } else {
      const cleanPhone = formData.phone.replace(/\s+|-/g, '').replace(/^\+91/, '');
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        nextErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
      }
    }

    if (!formData.message.trim()) {
      nextErrors.message = 'Please provide details of your inquiry.';
    } else if (formData.message.trim().length < 15) {
      nextErrors.message = 'Inquiry message must be at least 15 characters long.';
    }
    return nextErrors;
  }, [formData]);

  const handleInputChange = useCallback((field, value) => {
    setFormData((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => previous[field] ? { ...previous, [field]: '' } : previous);
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();
    setTouched({ name: true, phone: true, message: true });
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      showToast('Please fix the highlighted form validation errors.', 'warning');
      nameInputRef.current?.focus();
      return;
    }

    setFormSubmitted(true);
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    showToast('Your inquiry passed validation. This demo does not send it to a backend.', 'success');
  };

  const handleFeedbackSubmit = (event) => {
    event.preventDefault();
    if (rating < 1) {
      showToast('Please select a star rating first.', 'warning');
      return;
    }
    if (feedbackMessage.trim().length < 5) {
      showToast('Please enter at least 5 characters of feedback.', 'warning');
      feedbackInputRef.current?.focus();
      return;
    }

    if (editingFeedbackId) {
      setFeedback((previous) => previous.map((item) =>
        item.id === editingFeedbackId
          ? { ...item, rating, message: feedbackMessage.trim(), updatedAt: new Date().toISOString() }
          : item
      ));
      showToast('Your feedback was updated on this device.', 'success');
    } else {
      setFeedback((previous) => [{
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        rating,
        message: feedbackMessage.trim(),
        createdAt: new Date().toISOString()
      }, ...previous]);
      showToast('Thank you! Your feedback was saved on this device.', 'success');
    }
    setRating(0);
    setFeedbackMessage('');
    setEditingFeedbackId(null);
  };

  const editFeedback = (item) => {
    setEditingFeedbackId(item.id);
    setRating(item.rating);
    setFeedbackMessage(item.message);
    feedbackInputRef.current?.focus();
  };

  const deleteFeedback = (id) => {
    setFeedback((previous) => previous.filter((item) => item.id !== id));
    if (editingFeedbackId === id) {
      setEditingFeedbackId(null);
      setRating(0);
      setFeedbackMessage('');
    }
    showToast('Feedback deleted from this browser.', 'success');
  };

  return (
    <div className="about-page container">
      {/* Header with Hero Banner */}
      <div className="page-header-with-hero">
        <div className="header-image-container">
          <img
            src={IMAGES.heroes.about}
            alt="Agricultural science research center and smart farming technologies"
            className="header-hero-img"
          />
          <div className="header-overlay-gradient"></div>
        </div>

        <div className="header-text-content">
          <span className="page-eyebrow">AGROGUIDE PORTAL OVERVIEW</span>
          <h1 className="page-title">About AgroGuide &amp; Technical Architecture</h1>
          <p className="page-lead">
            A web application bridging agricultural science, government support programs,
            and direct-to-consumer farm marketplace trade.
          </p>

          <div className="about-header-buttons">
            {onOpenValidationTopic && (
              <button
                type="button"
                className="btn-primary"
                onClick={onOpenValidationTopic}
              >
                Review Form Validation &amp; Modal Architecture
              </button>
            )}
            {onOpenConsultation && (
              <button
                type="button"
                className="btn-secondary"
                onClick={onOpenConsultation}
              >
                Launch Agronomy Consultation Form
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="about-language-bar">
        <span>{language === 'en' ? 'Choose language' : 'भाषा चुनें'}</span>
        <button type="button" className="about-language-toggle" onClick={() => setLanguage((current) => current === 'en' ? 'hi' : 'en')} aria-label="Switch page language">{t.language}</button>
      </div>

      {/* Live REST API weather demonstration: geocoding followed by current weather. */}
      <section className="about-weather-section" aria-labelledby="about-weather-title">
        <div className="about-section-heading">
          <span className="section-category-badge">LIVE REST API DEMO</span>
          <h3 id="about-weather-title" className="section-heading">{t.weatherTitle}</h3>
          <p className="section-sub">{t.weatherSub}</p>
        </div>
        <form className="about-weather-search" onSubmit={fetchWeather}>
          <label className="form-label" htmlFor="about-weather-city">{t.cityLabel}</label>
          <input id="about-weather-city" className="form-control" value={weatherCity} onChange={(event) => setWeatherCity(event.target.value)} placeholder="e.g. Chandigarh" required />
          <button className="btn-primary" type="submit" disabled={weatherLoading || !weatherCity.trim()}>{weatherLoading ? t.loading : t.search}</button>
        </form>
        {weatherLoading && <p className="about-weather-status" role="status">{t.loading}</p>}
        {weatherError && <div className="about-weather-error" role="alert"><p>{weatherError}</p><button type="button" className="btn-secondary" onClick={() => setWeatherRetry((value) => value + 1)}>{t.retry}</button></div>}
        {weatherData && !weatherLoading && <div className="about-weather-result">
          <div><span className="about-weather-place">{weatherData.place.name}, {weatherData.place.country}</span><strong className="about-weather-temp">{Math.round(weatherData.current.temperature_2m)}°C</strong><span>{weatherData.current.relative_humidity_2m}% humidity</span></div>
          <div className="about-weather-metrics"><span>Feels like <strong>{Math.round(weatherData.current.apparent_temperature)}°C</strong></span><span>Wind <strong>{weatherData.current.wind_speed_10m} km/h</strong></span><span>Precipitation <strong>{weatherData.current.precipitation} mm</strong></span></div>
          <p className="about-local-data-note">Live data from Open-Meteo. Location is resolved using its Geocoding API.</p>
        </div>}
      </section>

      {/* Mission & Vision with Relevant Photography */}
      <section className="about-mission-section">
        <div className="mission-grid">
          <div className="mission-card">
            <div className="mission-media-wrap">
              <img
                src={IMAGES.about.mission}
                alt="Empowered Indian rural agricultural community"
                className="mission-card-img"
                loading="lazy"
              />
              <span className="mission-tag">CORE PURPOSE</span>
            </div>
            <div className="mission-card-body">
              <h3>Our Mission</h3>
              <p>
                To democratize agricultural intelligence for every Indian farmer. By combining satellite telemetry,
                soil profile matching, and open government databases, we empower growers to make scientific crop choices
                and eliminate predatory middleman commissions.
              </p>
            </div>
          </div>

          <div className="mission-card">
            <div className="mission-media-wrap">
              <img
                src={IMAGES.about.vision}
                alt="Sustainable regenerative farmland ecosystem"
                className="mission-card-img"
                loading="lazy"
              />
              <span className="mission-tag">FUTURE HORIZON</span>
            </div>
            <div className="mission-card-body">
              <h3>Our Vision</h3>
              <p>
                A sustainable, water-secure, and prosperous rural agrarian ecosystem where regenerative practices
                like stubble mulching, micro-irrigation, and chemical-free bio-inputs restore topsoil fertility and
                deliver premium profits directly to the cultivators.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Form Validation & Modals Showcase Banner */}
      <section className="validation-spotlight-section">
        <div className="validation-spotlight-card">
          <div className="spotlight-left">
            <span className="spotlight-pill">CURRICULUM TOPIC HIGHLIGHT</span>
            <h3>Form Validation Strategies &amp; Accessible Modal Architecture</h3>
            <p>
              Explore how controlled inputs, regular expressions, dirty/touched state tracking, focus traps,
              and non-blocking dialogs are structured across every user interface in AgroGuide.
            </p>
          </div>
          <div className="spotlight-right">
            {onOpenValidationTopic && (
              <button
                type="button"
                className="btn-primary"
                onClick={onOpenValidationTopic}
              >
                Open Form Validation Topic Modal
              </button>
            )}
          </div>
        </div>
      </section>

     

      {/* Platform statistics: values are derived from the page's actual data. */}
      <section className="about-stats-section" aria-label="AgroGuide overview statistics">
        <div className="about-section-heading">
          <span className="section-category-badge">AT A GLANCE</span>
          <h3 className="section-heading">AgroGuide in Numbers</h3>
          <p className="section-sub">A quick overview of the information available in this help centre.</p>
        </div>
        <div className="about-stats-grid">
          {stats.map((stat) => (
            <article className="about-stat-card" key={stat.label}>
              <strong>{stat.value}</strong>
              <h4>{stat.label}</h4>
              <p>{stat.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Searchable FAQ: category filtering is immediate and text search is debounced. */}
      <section className="faq-section">
        <div className="section-title-wrap">
          <span className="section-category-badge">KNOWLEDGE BASE</span>
          <div>
            <h3 className="section-heading">{t.faqTitle}</h3>
            <p className="section-sub">{t.faqSub}</p>
          </div>
        </div>

        <div className="about-faq-tools">
          <label className="about-search-label" htmlFor="about-faq-search">Search help topics</label>
          <input
            id="about-faq-search"
            className="form-control"
            type="search"
            value={faqSearch}
            onChange={(event) => setFaqSearch(event.target.value)}
            placeholder="Search weather, schemes, marketplace..."
          />
          <div className="about-filter-row" aria-label="FAQ categories">
            {FAQ_CATEGORIES.map((category) => (
              <button
                type="button"
                key={category}
                className={`about-filter-chip ${faqCategory === category ? 'active' : ''}`}
                onClick={() => { setFaqCategory(category); setOpenFaq(0); }}
                aria-pressed={faqCategory === category}
              >
                {category}
              </button>
            ))}
          </div>
          <p className="about-result-count" aria-live="polite">
            Showing {filteredFaqs.length} of {FAQS.length} questions
          </p>
        </div>

        <div className="faq-accordion-list">
          {filteredFaqs.length > 0 ? filteredFaqs.map((faq, idx) => (
            <div key={faq.q} className={`faq-item ${openFaq === idx ? 'expanded' : ''}`}>
              <button
                type="button"
                className="faq-question-btn"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                aria-expanded={openFaq === idx}
              >
                <span>
                  <small className="about-faq-category">{faq.category}</small>
                  {language === 'hi' ? ([
                    'लाइव मौसम की जानकारी कैसे प्राप्त होती है?',
                    'Marketplace में दूरी के अनुसार क्रम कैसे काम करता है?',
                    'अलग-अलग components में उत्पाद अपडेट और रेटिंग कैसे साझा होते हैं?',
                    'सरकारी योजना की प्रासंगिकता कैसे तय होती है?',
                    'AgroGuide में React components का उपयोग क्यों होता है?',
                    'मौसम अनुरोध के लिए latitude और longitude क्यों चाहिए?'
                  ][FAQS.indexOf(faq)] || faq.q) : faq.q}
                </span>
                <span className="faq-toggle-state">{openFaq === idx ? 'Collapse' : 'Expand'}</span>
              </button>
              {openFaq === idx && <div className="faq-answer-body"><p>{language === 'hi' ? (faq.hi || faq.a) : faq.a}</p><div className="about-faq-vote"><span>{t.faqHelpful}</span><button type="button" onClick={() => submitFaqVote(faq.q, true)}>{t.yes}</button><button type="button" onClick={() => submitFaqVote(faq.q, false)}>{t.no}</button><small>{t.votes}: {faqVotes[faq.q]?.yes || 0} {t.yes} / {faqVotes[faq.q]?.no || 0} {t.no}</small></div></div>}
            </div>
          )) : (
            <div className="about-empty-state">
              <h4>No matching questions found</h4>
              <p>Try another keyword or choose the All category.</p>
              <button type="button" className="btn-secondary" onClick={() => { setFaqSearch(''); setFaqCategory('All'); }}>
                Clear search and filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Contact / Kisan Query Form with Validation */}
      <section className="contact-section">
        <div className="contact-card">
          <div className="contact-info-col">
            <span className="contact-pill">AGRONOMY HELP DESK</span>
            <h3>Have an Agricultural Question or Platform Feedback?</h3>
            <p>
              Our agronomists, soil scientists, and support coordinators are available to help you navigate schemes
              or verify your organic farm certificate.
            </p>
            <div className="contact-details">
              <div className="c-item">
                <span className="c-label">Toll-Free Helpline:</span>
                <strong>1800-180-1551</strong>
              </div>
              <div className="c-item">
                <span className="c-label">Support Email:</span>
                <strong>support@agroguide.in</strong>
              </div>
              <div className="c-item">
                <span className="c-label">Central Hub:</span>
                <strong>National Krishi Bhavan, New Delhi</strong>
              </div>
            </div>
          </div>

          <div className="contact-form-col">
            {draftRestored && !formSubmitted && <p className="about-draft-note" role="status">Your previous draft was restored from this browser.</p>}
            {!formSubmitted ? (
              <form onSubmit={handleSubmit} className="contact-form" noValidate>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-name">Your Full Name: *</label>
                  <input
                    id="contact-name"
                    type="text"
                    className={`form-control ${touched.name && errors.name ? 'input-error' : ''}`}
                    placeholder="e.g. Ramesh Kumar"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                    required
                  />
                  {touched.name && errors.name && (
                    <span className="field-error-message">{errors.name}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="contact-phone">10-Digit Phone Number: *</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    className={`form-control ${touched.phone && errors.phone ? 'input-error' : ''}`}
                    placeholder="e.g. 9876543210"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                    required
                  />
                  {touched.phone && errors.phone && (
                    <span className="field-error-message">{errors.phone}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="contact-query-type">Inquiry Subject:</label>
                  <select
                    id="contact-query-type"
                    className="form-control"
                    value={formData.queryType}
                    onChange={(e) => handleInputChange('queryType', e.target.value)}
                  >
                    <option value="Technical Question">Technical / Platform Question</option>
                    <option value="Scheme Application">Scheme / Subsidy Guidance</option>
                    <option value="Organic Certification">Organic Certification &amp; Pledge</option>
                    <option value="Marketplace Dispute">Marketplace / Delivery Inquiry</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="contact-message">Your Message (Min 15 Characters): *</label>
                  <textarea
                    id="contact-message"
                    rows="3"
                    className={`form-control ${touched.message && errors.message ? 'input-error' : ''}`}
                    placeholder="Describe your farmland query or suggestion..."
                    value={formData.message}
                    onChange={(e) => handleInputChange('message', e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, message: true }))}
                    required
                  />
                  <span className="about-character-count">{formData.message.length}/500 characters</span>
                  {touched.message && errors.message && (
                    <span className="field-error-message">{errors.message}</span>
                  )}
                </div>

                <button type="submit" className="btn-primary btn-submit-contact">
                  Send Message to Advisory Team
                </button>
              </form>
            ) : (
              <div className="contact-success-state">
                <span className="success-tag-badge">INQUIRY DISPATCHED</span>
                <h4>Thank You, {formData.name}!</h4>
                <p>Your message regarding <strong>{formData.queryType}</strong> has been forwarded to our agronomy team.</p>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setFormSubmitted(false);
                    setFormData({ name: '', phone: '', queryType: 'Technical Question', message: '' });
                    setErrors({});
                    setTouched({});
                  }}
                >
                  Submit Another Question
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
      {/* Analytics are calculated from the feedback entries saved in this browser. */}
      <section className="about-feedback-analytics" aria-label="Feedback analytics">
        <div className="about-section-heading"><span className="section-category-badge">COMMUNITY RESPONSE</span><h3 className="section-heading">{t.analytics}</h3></div>
        <div className="about-feedback-metrics">
          <article><strong>{feedbackAnalytics.average}/5</strong><span>{t.average}</span></article>
          <article><strong>{feedbackAnalytics.total}</strong><span>{t.total}</span></article>
          <article><strong>{feedbackAnalytics.fiveStar}</strong><span>{t.fiveStar}</span></article>
        </div>
        <div className="about-rating-distribution">{feedbackAnalytics.distribution.map((row) => <div className="about-rating-row" key={row.stars}><span>{row.stars} ★</span><div className="about-rating-track"><span style={{ width: `${feedbackAnalytics.total ? row.count / feedbackAnalytics.total * 100 : 0}%` }} /></div><strong>{row.count}</strong></div>)}</div>
        <p className="about-local-data-note">Analytics use feedback saved in this browser only; they are not global user statistics.</p>
      </section>

      {/* Feedback CRUD: create, read, update and delete browser-local entries. */}
      <section className="about-feedback-section">
        <div className="section-title-wrap">
          <span className="section-category-badge">YOUR VOICE MATTERS</span>
          <div>
            <h3 className="section-heading">Rate Your AgroGuide Experience</h3>
            <p className="section-sub">Leave feedback and manage the entries saved in this browser.</p>
          </div>
        </div>

        <div className="about-feedback-layout">
          <form className="about-feedback-form" onSubmit={handleFeedbackSubmit}>
            <label className="form-label">Your rating *</label>
            <div className="about-star-picker" role="radiogroup" aria-label="Choose a rating from one to five stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  className={star <= rating ? 'selected' : ''}
                  onClick={() => setRating(star)}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  aria-pressed={rating === star}
                >
                  ★
                </button>
              ))}
            </div>
            <label className="form-label" htmlFor="about-feedback-message">Your feedback *</label>
            <textarea
              id="about-feedback-message"
              ref={feedbackInputRef}
              className="form-control"
              rows="4"
              maxLength={300}
              value={feedbackMessage}
              onChange={(event) => setFeedbackMessage(event.target.value)}
              placeholder="Tell us what worked well or what we can improve..."
            />
            <span className="about-character-count">{feedbackMessage.length}/300 characters</span>
            <div className="about-feedback-actions">
              <button type="submit" className="btn-primary">
                {editingFeedbackId ? 'Update Feedback' : 'Submit Feedback'}
              </button>
              {editingFeedbackId && (
                <button type="button" className="btn-secondary" onClick={() => {
                  setEditingFeedbackId(null); setRating(0); setFeedbackMessage('');
                }}>
                  Cancel edit
                </button>
              )}
            </div>
            <p className="about-local-data-note">Feedback is stored in this browser's localStorage. It is not uploaded to a server.</p>
          </form>

          <div className="about-feedback-list">
            <h4>Saved feedback ({feedback.length})</h4>
            {feedback.length === 0 ? (
              <div className="about-empty-state">
                <p>No feedback yet. Your first review will appear here.</p>
              </div>
            ) : feedback.map((item) => (
              <article className="about-feedback-item" key={item.id}>
                <div className="about-feedback-item-top">
                  <span className="about-feedback-stars" aria-label={`${item.rating} out of 5 stars`}>
                    {'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}
                  </span>
                  <time>{new Date(item.updatedAt || item.createdAt).toLocaleDateString()}</time>
                </div>
                <p>{item.message}</p>
                <div className="about-feedback-item-actions">
                  <button type="button" onClick={() => editFeedback(item)}>Edit</button>
                  <button type="button" onClick={() => deleteFeedback(item.id)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
