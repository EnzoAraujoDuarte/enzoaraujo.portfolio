'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../hooks/useLanguage';
import { t } from '../../locales/translations';
import { FIXER_STORAGE_KEY, levelForXp } from '../../lib/fixer';
import { HandNote } from '../ui/HandNote';
import { FiAlertCircle, FiCheck, FiFileText, FiMail, FiMessageSquare, FiSend, FiUser } from 'react-icons/fi';

export default function ContactForm() {
  const { language } = useLanguage();
  const isEnglish = language === 'en-US';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [focusedField, setFocusedField] = useState(null);

  // The mascot at the form he has grown into, so the confirmation is his.
  const savedLevel = () => {
    try {
      const xp = parseInt(window.localStorage.getItem(FIXER_STORAGE_KEY), 10);
      return levelForXp(Number.isFinite(xp) ? xp : 0);
    } catch {
      return 1;
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = t('contact.form.nameRequired', language);
    }

    if (!formData.email.trim()) {
      newErrors.email = t('contact.form.emailRequired', language);
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = t('contact.form.emailInvalid', language);
    }

    if (!formData.subject.trim()) {
      newErrors.subject = t('contact.form.subjectRequired', language);
    }

    if (!formData.message.trim()) {
      newErrors.message = t('contact.form.messageRequired', language);
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    if (submitStatus) {
      setSubmitStatus(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setSubmitStatus('success');
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        setSubmitStatus('error');
      }
    } catch (error) {
      console.error('Form submission error:', error);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClasses = (fieldName) => `
    field w-full pl-12 pr-4 py-3.5
    text-bone placeholder:text-ash
    focus:outline-none
    ${errors[fieldName]
      ? 'border-ember focus:border-ember focus:ring-4 focus:ring-ember/10'
      : focusedField === fieldName
        ? 'border-ember focus:border-ember focus:ring-4 focus:ring-ember/10'
        : 'border-bone/10 hover:border-bone/20'
    }
  `;

  const iconClasses = (fieldName) => `
    absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-300
    ${errors[fieldName]
      ? 'text-ember'
      : focusedField === fieldName
        ? 'text-ember'
        : 'text-ash'
    }
  `;

  if (submitStatus === 'success') {
    return (
      <div role="status" className="flex flex-col items-center py-6 text-center">
        <div className="relative aspect-[3/4] w-40">
          <HandNote arrow="right" rotate={-6} delay={0.6} className="absolute right-[calc(100%+2.5rem)] top-8">
            {t('craft.received', language)}
          </HandNote>
          <Image
            src={`/fixer/l${savedLevel()}-rise.webp`}
            alt=""
            width={896}
            height={1200}
            unoptimized
            draggable={false}
            className="h-full w-full select-none"
          />
        </div>
        <h3 className="mt-4 font-display text-2xl font-semibold text-bone">{t('contact.form.sentTitle', language)}</h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-bone/70">{t('contact.form.success', language)}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href="https://www.linkedin.com/in/enzo-araujo-duarte/"
            target="_blank"
            rel="noopener noreferrer"
            className="cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-ink"
          >
            LinkedIn
          </a>
          <button
            type="button"
            onClick={() => setSubmitStatus(null)}
            className="cta-ghost inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-bone/80 hover:text-ember"
          >
            {t('contact.form.another', language)}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Name Field */}
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-bone/70 mb-2">
          {t('contact.form.name', language)} <span className="text-ember">*</span>
        </label>
        <div className="relative">
          <FiUser className={iconClasses('name')} size={18} />
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            onFocus={() => setFocusedField('name')}
            onBlur={() => setFocusedField(null)}
            className={inputClasses('name')}
            placeholder={isEnglish ? 'Your name' : 'Seu nome'}
          />
        </div>
        <AnimatePresence>
          {errors.name && (
            <motion.p
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="mt-2 text-sm text-ember flex items-center gap-1.5"
            >
              <FiAlertCircle size={14} />
              {errors.name}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Email Field */}
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-bone/70 mb-2">
          {t('contact.form.email', language)} <span className="text-ember">*</span>
        </label>
        <div className="relative">
          <FiMail className={iconClasses('email')} size={18} />
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            onFocus={() => setFocusedField('email')}
            onBlur={() => setFocusedField(null)}
            className={inputClasses('email')}
            placeholder={isEnglish ? 'your.email@example.com' : 'seu.email@exemplo.com'}
          />
        </div>
        <AnimatePresence>
          {errors.email && (
            <motion.p
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="mt-2 text-sm text-ember flex items-center gap-1.5"
            >
              <FiAlertCircle size={14} />
              {errors.email}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Subject Field */}
      <div>
        <label htmlFor="subject" className="block text-sm font-medium text-bone/70 mb-2">
          {t('contact.form.subject', language)} <span className="text-ember">*</span>
        </label>
        <div className="relative">
          <FiFileText className={iconClasses('subject')} size={18} />
          <input
            type="text"
            id="subject"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            onFocus={() => setFocusedField('subject')}
            onBlur={() => setFocusedField(null)}
            className={inputClasses('subject')}
            placeholder={isEnglish ? 'What is this about?' : 'Sobre o que é?'}
          />
        </div>
        <AnimatePresence>
          {errors.subject && (
            <motion.p
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="mt-2 text-sm text-ember flex items-center gap-1.5"
            >
              <FiAlertCircle size={14} />
              {errors.subject}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* FiMessageSquare Field */}
      <div>
        <label htmlFor="message" className="block text-sm font-medium text-bone/70 mb-2">
          {t('contact.form.message', language)} <span className="text-ember">*</span>
        </label>
        <div className="relative">
          <FiMessageSquare className={`absolute left-4 top-4 transition-colors duration-300 ${
            errors.message
              ? 'text-ember'
              : focusedField === 'message'
                ? 'text-ember'
                : 'text-ash'
          }`} size={18} />
          <textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            onFocus={() => setFocusedField('message')}
            onBlur={() => setFocusedField(null)}
            rows={5}
            className={`
              field w-full pl-12 pr-4 py-3.5
              text-bone placeholder:text-ash
              focus:outline-none resize-none
              ${errors.message
                ? 'border-ember focus:border-ember focus:ring-4 focus:ring-ember/10'
                : focusedField === 'message'
                  ? 'border-ember focus:border-ember focus:ring-4 focus:ring-ember/10'
                  : 'border-bone/10 hover:border-bone/20'
              }
            `}
            placeholder={isEnglish ? 'Your message...' : 'Sua mensagem...'}
          />
        </div>
        <AnimatePresence>
          {errors.message && (
            <motion.p
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="mt-2 text-sm text-ember flex items-center gap-1.5"
            >
              <FiAlertCircle size={14} />
              {errors.message}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Status Messages */}
      <AnimatePresence>
        {submitStatus === 'error' && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="surface surface-bubble flex items-start gap-3 p-4 [--surface-radius:1rem]"
          >
            <FiAlertCircle className="mt-0.5 flex-shrink-0 text-ember" size={18} />
            <div className="text-sm leading-relaxed">
              <p className="font-medium text-bone">{t('contact.form.error', language)}</p>
              <p className="mt-1 text-bone/70">
                {t('contact.form.errorFallback', language)}{' '}
                <a href="mailto:araujoduarteenzo@gmail.com" className="font-semibold text-ember underline underline-offset-4 hover:text-ember-bright">
                  araujoduarteenzo@gmail.com
                </a>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Submit Button */}
      <motion.button
        type="submit"
        disabled={isSubmitting}
        whileHover={{ scale: isSubmitting ? 1 : 1.01 }}
        whileTap={{ scale: isSubmitting ? 1 : 0.99 }}
        className={`
          w-full py-4 px-6 rounded-full font-semibold text-ink
          flex items-center justify-center gap-2.5
          ${isSubmitting
            ? 'cta opacity-70 cursor-not-allowed'
            : 'cta'
          }
        `}
      >
        {isSubmitting ? (
          <>
            <div className="w-5 h-5 border-2 border-ink/30 border-t-ink rounded-full animate-spin" />
            <span>{t('contact.form.sending', language)}</span>
          </>
        ) : (
          <>
            <FiSend size={18} />
            <span>{t('contact.form.send', language)}</span>
          </>
        )}
      </motion.button>
    </form>
  );
}
