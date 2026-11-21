import React, { useState, useRef } from 'react';
import { AppLanguage, UserProfile } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';

interface OnboardingFlowProps {
  language: AppLanguage;
  userProfile: UserProfile;
  onComplete: (updates: Partial<UserProfile>) => void;
  onBackToLanding?: () => void;
}

export function OnboardingFlow({
  language,
  userProfile,
  onComplete,
  onBackToLanding
}: OnboardingFlowProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(userProfile.name || '');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(userProfile.avatarUrl);
  const [profession, setProfession] = useState<string>(userProfile.profession || 'Student');
  const fileRef = useRef<HTMLInputElement>(null);

  const professionOptions = [
    { value: 'Student', label: t.professions.student },
    { value: 'Researcher', label: t.professions.researcher },
    { value: 'Hobbyist', label: t.professions.hobbyist },
    { value: 'Writer', label: t.professions.writer },
    { value: 'Educator', label: t.professions.educator },
    { value: 'Engineer', label: t.professions.engineer },
    { value: 'Designer', label: t.professions.designer },
    { value: 'Other', label: t.professions.other }
  ];

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Resize smoothly to keep SQLite lightweight and crisp
        const canvas = document.createElement('canvas');
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          setAvatarUrl(canvas.toDataURL('image/jpeg', 0.86));
        } else {
          setAvatarUrl(String(reader.result));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const displayName = name.trim() || 'Friend';

  const handleNext = () => {
    if (step === 1) {
      setName(name.trim() || 'Researcher');
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else {
      onComplete({
        name: name.trim() || 'Researcher',
        avatarUrl,
        profession,
        title: profession,
        joinedDate:
          userProfile.joinedDate ||
          new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      });
    }
  };

  return (
    <div
      style={{
        height: '100%',
        background: 'var(--bg)',
        color: 'var(--ink)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '28px 24px',
        overflowY: 'auto'
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          maxWidth: 580,
          width: '100%',
          margin: '0 auto'
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', cursor: onBackToLanding ? 'pointer' : 'default' }}
          onClick={onBackToLanding}
        >
          <span style={{ fontFamily: 'var(--ui)', fontWeight: 600, fontSize: 18, letterSpacing: '-0.02em' }}>
            {t.appName}
          </span>
        </div>

        {/* Step Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              style={{
                width: s === step ? 24 : 8,
                height: 6,
                borderRadius: 99,
                background: s === step ? 'var(--accent)' : 'var(--line-strong)',
                transition: 'all 0.25s ease'
              }}
            />
          ))}
        </div>
      </div>

      {/* Main Single-Input Center Card */}
      <div
        style={{
          maxWidth: 520,
          width: '100%',
          margin: 'auto',
          padding: '24px 0'
        }}
      >
        {/* STEP 1: Ask Name */}
        {step === 1 && (
          <div style={{ animation: 'fadeIn 0.2s ease' }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--accent)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: 10
              }}
            >
              {t.stepOf} 1 / 3
            </div>
            <h1
              style={{
                fontFamily: 'var(--ui)',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                fontSize: 'clamp(28px, 5vw, 38px)',
                lineHeight: 1.2,
                marginBottom: 10
              }}
            >
              {t.onboardingNameTitle}
            </h1>
            <p style={{ color: 'var(--mute)', fontSize: 15.5, lineHeight: 1.6, marginBottom: 28 }}>
              {t.onboardingNameSub}
            </p>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNext();
              }}
              placeholder={t.onboardingNamePlaceholder}
              autoFocus
              style={{
                width: '100%',
                fontSize: 18,
                padding: '14px 18px',
                borderRadius: 12,
                border: '1.5px solid var(--line-strong)',
                background: 'var(--surface)',
                color: 'var(--ink)',
                outline: 'none'
              }}
            />
          </div>
        )}

        {/* STEP 2: Warm Greeting by Name + Profile Picture Upload */}
        {step === 2 && (
          <div style={{ animation: 'fadeIn 0.2s ease', textAlign: 'center' }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--accent)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: 10
              }}
            >
              {t.stepOf} 2 / 3
            </div>
            <h1
              style={{
                fontFamily: 'var(--ui)',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                fontSize: 'clamp(28px, 5vw, 36px)',
                lineHeight: 1.2,
                marginBottom: 10
              }}
            >
              {t.onboardingGreetingTitle}, {displayName}!
            </h1>
            <p style={{ color: 'var(--mute)', fontSize: 15, lineHeight: 1.6, marginBottom: 28 }}>
              {t.onboardingPhotoSub}
            </p>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handlePhotoSelect}
            />

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <div
                onClick={() => fileRef.current?.click()}
                style={{
                  width: 112,
                  height: 112,
                  borderRadius: 99,
                  background: avatarUrl ? 'var(--sunk)' : 'var(--btn-pri-bg)',
                  color: 'var(--btn-pri-ink)',
                  border: '2px solid var(--line-strong)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--ui)',
                  fontSize: 40,
                  fontWeight: 600,
                  overflow: 'hidden',
                  cursor: 'pointer'
                }}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  displayName.charAt(0).toUpperCase()
                )}
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn pri"
                  onClick={() => fileRef.current?.click()}
                >
                  <Icon name="camera" size={15} />
                  <span>{avatarUrl ? t.changePhoto : t.uploadPhoto}</span>
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => setAvatarUrl(undefined)}
                  >
                    <Icon name="x" size={15} />
                    <span>{t.clear}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Profession Dropdown */}
        {step === 3 && (
          <div style={{ animation: 'fadeIn 0.2s ease' }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--accent)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: 10
              }}
            >
              {t.stepOf} 3 / 3
            </div>
            <h1
              style={{
                fontFamily: 'var(--ui)',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                fontSize: 'clamp(28px, 5vw, 36px)',
                lineHeight: 1.2,
                marginBottom: 10
              }}
            >
              {t.onboardingProfessionTitle}
            </h1>
            <p style={{ color: 'var(--mute)', fontSize: 15.5, lineHeight: 1.6, marginBottom: 28 }}>
              {t.onboardingProfessionSub}
            </p>

            <label
              htmlFor="onboarding-profession"
              style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--mute)', marginBottom: 8 }}
            >
              {t.selectProfession}
            </label>
            <select
              id="onboarding-profession"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              style={{
                width: '100%',
                fontSize: 17,
                padding: '14px 16px',
                borderRadius: 12,
                border: '1.5px solid var(--line-strong)',
                background: 'var(--surface)',
                color: 'var(--ink)',
                cursor: 'pointer'
              }}
            >
              {professionOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Bottom Footer Nav */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          maxWidth: 580,
          width: '100%',
          margin: '0 auto',
          paddingTop: 20,
          borderTop: '1px solid var(--line)'
        }}
      >
        {step > 1 ? (
          <button
            type="button"
            className="btn ghost"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            style={{ padding: '10px 16px' }}
          >
            <Icon name="chevron-left" size={16} />
            <span>{t.back}</span>
          </button>
        ) : onBackToLanding ? (
          <button
            type="button"
            className="btn ghost"
            onClick={onBackToLanding}
            style={{ padding: '10px 16px', color: 'var(--mute)' }}
          >
            <Icon name="chevron-left" size={16} />
            <span>{t.back}</span>
          </button>
        ) : (
          <div />
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {step === 2 && !avatarUrl && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => setStep(3)}
              style={{ color: 'var(--mute)' }}
            >
              {t.skipForNow}
            </button>
          )}
          <button
            type="button"
            className="btn pri"
            onClick={handleNext}
            style={{ padding: '12px 24px', fontSize: 15, borderRadius: 10, fontWeight: 600 }}
          >
            <span>{step === 3 ? t.openMainHome : t.onboardingContinue}</span>
            <Icon name="chevron-right" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
