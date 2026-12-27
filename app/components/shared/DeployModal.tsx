'use client'

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import styles from './DeployModal.module.css';
import { storeUserProfile, getStoredUser } from '../../lib/chatLocalStorage';
import { track, trackLead } from '../../lib/analytics';
import { submitLead } from '../../lib/leads';
import { businessProblem, websiteProblem } from '../../lib/leadFields';
import { CALLS_PAUSED } from '../../lib/callsPaused';

// The real self-serve setup (reads the website, builds the knowledge base).
// Z, 3 Oct 2026: Deploy must land here, not on the site's placeholder form.
const PROXE_ONBOARDING_URL = 'https://proxe.goproxe.com/onboarding';

interface DeployModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFormSubmit?: () => void;
  /** Which CTA opened this — decides whether it reads as sales or as deploy. */
  source?: string;
}

/**
 * Sources that are explicitly a "talk to a human" ask. Everything else reached
 * this modal as a Deploy click, so it keeps the "See PROXe in action" wording.
 */
const SALES_SOURCES = new Set([
  'pricing_scale',
  'industries',
  'pricing_core_call', // "Not ready? Book a call" under the Core CTA
  'header_call',
]);

/**
 * One form, four required fields (Z, 17 Nov 2026): name, phone, business name,
 * and a website or any link that shows the business. Nothing else is asked.
 * `upsertProxeLead` keys on the normalised phone, so a repeat submit updates
 * the same lead.
 */
export default function DeployModal({ isOpen, onClose, onFormSubmit, source = 'unknown' }: DeployModalProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    phoneNumber: '',
    brandName: '',
    websiteUrl: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Set once the lead has been persisted, so a double tap cannot re-save. */
  const savedLead = useRef(false);
  // Set once the details are in: the form gives way to a thank-you (no videos, Z 6 Dec 2026).
  const [unlocked, setUnlocked] = useState(false);
  /** Fire `lead_form_start` only on the first field interaction per open. */
  const startedRef = useRef(false);

  const cleanPhoneNumber = (phone: string | null | undefined): string => {
    if (!phone) return '';
    return phone.replace(/^\+1\s*/, '').trim();
  };

  // Pre-fill from any stored profile each time we open.
  useEffect(() => {
    if (isOpen) {
      startedRef.current = false;
      savedLead.current = false;
      setErrors({});
      const existingUser = getStoredUser('proxe');
      if (existingUser) {
        setFormData({
          name: existingUser.name || '',
          phoneNumber: cleanPhoneNumber(existingUser.phone),
          brandName: existingUser.brandName || '',
          websiteUrl: existingUser.websiteUrl || '',
        });
      }
    }
  }, [isOpen]);

  // Lock body scroll while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  // ESC to close
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Sales sources get a call back; deploy sources watch the videos.
  const isSales = SALES_SOURCES.has(source);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (!startedRef.current) {
      startedRef.current = true;
      track('lead_form_start', { source: 'deploy_modal' });
    }
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = 'Phone number is required';
    const brandIssue = businessProblem(formData.brandName, formData.name);
    if (brandIssue) newErrors.brandName = brandIssue;
    const siteIssue = websiteProblem(formData.websiteUrl);
    if (siteIssue) newErrors.websiteUrl = siteIssue;
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // A failed check must be visible: on a phone the field with the problem can sit
  // below the fold, and the button then looks dead (seen in Clarity, 5 Oct 2026).
  const showFirstError = (fields: string[]) => {
    window.setTimeout(() => {
      for (const id of fields) {
        const el = document.getElementById(id);
        if (el && el.getAttribute('aria-invalid') !== 'false' && el.className.includes(styles.inputError)) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          (el as HTMLInputElement).focus({ preventScroll: true });
          return;
        }
      }
    }, 0);
  };
  // Saving must never hold the button: give up waiting after 5s (the request still goes).
  const within = <T,>(p: Promise<T>, ms = 5000) => Promise.race([p, new Promise<T | false>((r) => window.setTimeout(() => r(false), ms))]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) { showFirstError(['name', 'phoneNumber', 'brandName', 'websiteUrl']); return; }

    setIsSubmitting(true);

    const profile = {
      name: formData.name.trim(),
      phone: formData.phoneNumber.trim(),
      brandName: formData.brandName.trim(),
      websiteUrl: formData.websiteUrl.trim(),
      promptedName: true,
      promptedPhone: true,
    };
    storeUserProfile(profile, 'proxe');

    if (!savedLead.current) {
      savedLead.current = true;
      // The one Meta/GA Lead for this person: name + phone + business + link.
      track('button_click', { label: 'see_in_action_submit', location: 'deploy_modal', has_brand: true });
      const leadEventId = trackLead({ source: 'deploy_modal', hasBrand: true, hasWebsite: true });
      await within(submitLead({
        type: 'lead',
        name: profile.name,
        phone: profile.phone,
        brandName: profile.brandName,
        websiteUrl: profile.websiteUrl,
        source: isSales ? `${source}_sales` : 'deploy_modal',
        eventId: leadEventId,
      }));
    }

    setIsSubmitting(false);
    setErrors({});
    onFormSubmit?.();
    if (!isSales) {
      // A thank-you in place of the form; PROXe calls them in a few minutes (Z, 6 Dec 2026: no videos).
      setUnlocked(true);
      return;
    }
    // Sales: the team calls back. No calendar, no extra questions.
    onClose();
    router.push('/thank-you');
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className={styles.modalBackdrop} onClick={handleBackdropClick}>
      <div className={styles.flipScene}>
        <div className={styles.flipCard}>
          <div className={`${styles.flipFace} ${styles.flipFront} ${styles.modalContainer}`}>
            <button
              className={styles.closeButton}
              onClick={onClose}
              aria-label="Close modal"
              type="button"
            >×</button>

            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>{isSales ? 'Talk to sales' : unlocked ? `Thanks${formData.name.trim() ? `, ${formData.name.trim().split(' ')[0]}` : ''}` : 'Get PROXe for your business'}</h2>
              <p className={styles.modalSubtitle}>
                {isSales
                  ? (CALLS_PAUSED ? 'Your name, number, business and website. We will message you on WhatsApp.' : 'Your name, number, business and website. We will call you back.')
                  : unlocked
                    ? (CALLS_PAUSED ? 'PROXe will message you on WhatsApp in a few minutes with the details.' : 'PROXe will call you in a few minutes and send the details on WhatsApp.')
                    : CALLS_PAUSED ? 'Your name, number, business and website. PROXe messages you on WhatsApp in a few minutes.' : 'Your name, number, business and website. PROXe calls you in a few minutes.'}
              </p>
            </div>

            {!(unlocked && !isSales) && (
            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              <div className={styles.formGroup}>
                <label htmlFor="name" className={styles.label}>
                  Name <span className={styles.required}>*</span>
                </label>
                <input
                  type="text" id="name" name="name"
                  value={formData.name} onChange={handleChange}
                  className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
                  placeholder="Your full name"
                  autoComplete="name"
                />
                {errors.name && <span className={styles.errorText}>{errors.name}</span>}
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label htmlFor="phoneNumber" className={styles.label}>
                    Phone <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="tel" id="phoneNumber" name="phoneNumber"
                    value={formData.phoneNumber} onChange={handleChange}
                    className={`${styles.input} ${errors.phoneNumber ? styles.inputError : ''}`}
                    placeholder="Mobile no."
                    autoComplete="tel"
                  />
                  {errors.phoneNumber && <span className={styles.errorText}>{errors.phoneNumber}</span>}
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="brandName" className={styles.label}>
                    Business name <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="text" id="brandName" name="brandName"
                    value={formData.brandName} onChange={handleChange}
                    className={`${styles.input} ${errors.brandName ? styles.inputError : ''}`}
                    placeholder="Your business"
                    autoComplete="organization"
                  />
                  {errors.brandName && <span className={styles.errorText}>{errors.brandName}</span>}
                </div>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="websiteUrl" className={styles.label}>
                  Website or link <span className={styles.required}>*</span>
                </label>
                <input
                  type="text" id="websiteUrl" name="websiteUrl"
                  value={formData.websiteUrl} onChange={handleChange}
                  className={`${styles.input} ${errors.websiteUrl ? styles.inputError : ''}`}
                  placeholder="yourbrand.com or your Instagram link"
                  autoComplete="url"
                />
                {errors.websiteUrl && <span className={styles.errorText}>{errors.websiteUrl}</span>}
              </div>

              {!(unlocked && !isSales) && (
                <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : isSales ? (CALLS_PAUSED ? 'WhatsApp me →' : 'Call me back →') : 'Get PROXe →'}
                </button>
              )}
            </form>
            )}

            {!isSales && unlocked && (
              <a className={styles.onboardLink} href={PROXE_ONBOARDING_URL}>Set PROXe up on my business →</a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
