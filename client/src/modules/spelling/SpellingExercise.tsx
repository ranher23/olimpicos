import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, Keyboard, Layers, Volume2, XCircle } from 'lucide-react';
import type { LocalizedQuestion } from '../../types';
import { isSpeechSupported, speakText } from './speechService';

interface SpellingExerciseProps {
  question: LocalizedQuestion;
  isContest?: boolean;
  onResolved: (isCorrect: boolean) => void;
  onNext: () => void;
}

const SPANISH_ACCENTS = ['á', 'é', 'í', 'ó', 'ú', 'ü', 'ñ'];

export function SpellingExercise({ question, isContest = false, onResolved, onNext }: SpellingExerciseProps) {
  const word = (question.payload.word || question.answer_key).trim();
  const lang = question.payload.language === 'en' ? 'en' : 'es';
  const isEn = lang === 'en';

  const [inputMode, setInputMode] = useState<'type' | 'tiles'>('type');
  const [typed, setTyped] = useState('');
  const [usedTileIndexes, setUsedTileIndexes] = useState<number[]>([]);
  const [showDefinition, setShowDefinition] = useState(true);
  const [showSentence, setShowSentence] = useState(false);
  const [showOrigin, setShowOrigin] = useState(false);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [audioStatus, setAudioStatus] = useState('');

  const scrambledTiles = useMemo(() => {
    const chars = Array.from(word.toLowerCase());
    // Deterministic Fisher-Yates seeded by word length + char codes so tiles don't jump on re-render
    let seed = word.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 17);
    for (let i = chars.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const j = seed % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars;
  }, [word]);

  useEffect(() => {
    const ok = speakText(word, lang, 0.92);
    if (!ok) {
      setAudioStatus(
        isEn
          ? 'Browser voice unavailable — use the definition, sentence & phonetic guide below.'
          : 'Voz no disponible en este navegador — usa la definición, oración y guía de sílabas.'
      );
    }
  }, [word, lang, isEn]);

  function handleSpeak(slow = false) {
    const ok = speakText(word, lang, slow ? 0.65 : 0.95);
    if (!ok) {
      setAudioStatus(isEn ? 'Audio unavailable on this browser' : 'Audio no disponible en este navegador');
    }
  }

  function handleSpeakSentence() {
    setShowSentence(true);
    if (question.payload.sentence) {
      speakText(question.payload.sentence, lang, 0.92);
    }
  }

  function appendAccent(char: string) {
    if (checked) return;
    setTyped((prev) => prev + char);
  }

  function handleTileClick(tileIdx: number) {
    if (checked || usedTileIndexes.includes(tileIdx)) return;
    setUsedTileIndexes((prev) => [...prev, tileIdx]);
    setTyped((prev) => prev + scrambledTiles[tileIdx]);
  }

  function handleBackspaceTile() {
    if (checked || usedTileIndexes.length === 0) return;
    setUsedTileIndexes((prev) => prev.slice(0, -1));
    setTyped((prev) => prev.slice(0, -1));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (checked || !typed.trim()) return;
    const normalizedInput = typed.trim().toLowerCase();
    const normalizedTarget = word.toLowerCase();
    const ok = normalizedInput === normalizedTarget;
    setChecked(true);
    setIsCorrect(ok);
    onResolved(ok);
  }

  const maskedSentence = (question.payload.sentence || '').replace(
    new RegExp(word, 'ig'),
    '________'
  );

  return (
    <div className="spelling-stage">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span className="badge-chip chip-amber">
          {isContest
            ? isEn
              ? '🎤 Stage Spelling Bee'
              : '🎤 Concurso Oficial de Deletreo'
            : `${question.topic} · ${question.payload.partOfSpeech || ''}`}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${inputMode === 'type' ? 'btn-amber' : 'btn-outline'}`}
            onClick={() => {
              setInputMode('type');
              setTyped('');
              setUsedTileIndexes([]);
            }}
          >
            <Keyboard size={14} /> {isEn ? 'Type' : 'Teclado'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${inputMode === 'tiles' ? 'btn-amber' : 'btn-outline'}`}
            onClick={() => {
              setInputMode('tiles');
              setTyped('');
              setUsedTileIndexes([]);
            }}
          >
            <Layers size={14} /> {isEn ? 'Letter Tiles' : 'Fichas'}
          </button>
        </div>
      </div>

      {/* Audio Pronunciation Controls */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, margin: '24px 0 14px', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-amber btn-lg" onClick={() => handleSpeak(false)}>
          <Volume2 size={22} /> {isEn ? 'Pronounce Word' : 'Escuchar Palabra'}
        </button>
        <button type="button" className="btn btn-outline" onClick={() => handleSpeak(true)}>
          🐢 {isEn ? 'Slow (0.65x)' : 'Lento (0.65x)'}
        </button>
        <button type="button" className="btn btn-outline" onClick={handleSpeakSentence}>
          <BookOpen size={16} /> {isEn ? 'Use in Sentence' : 'Escuchar en Oración'}
        </button>
      </div>

      {(!isSpeechSupported() || audioStatus) && (
        <p style={{ textAlign: 'center', fontSize: '0.86rem', color: 'var(--amber-dark)', fontWeight: 700, marginBottom: 10 }}>
          {audioStatus || (isEn ? 'Use the clues below to spell the word!' : '¡Usa las pistas de abajo para deletrear la palabra!')}
        </p>
      )}

      {/* Judge Clues (Authentic Spelling Bee questions) */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowDefinition((v) => !v)}>
          <HelpCircle size={14} /> {isEn ? 'Definition' : 'Definición'}
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowSentence((v) => !v)}>
          {isEn ? 'Example Sentence' : 'Oración de ejemplo'}
        </button>
        {!isContest && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowOrigin((v) => !v)}>
            {isEn ? 'Origin / Hint' : 'Regla / Origen'}
          </button>
        )}
      </div>

      <div
        style={{
          background: '#FFFFFF',
          border: '2px solid var(--border-soft)',
          borderRadius: 16,
          padding: '14px 18px',
          marginBottom: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 6
        }}
      >
        {showDefinition && (
          <p style={{ fontSize: '0.96rem' }}>
            <strong>{isEn ? 'Definition:' : 'Definición:'}</strong> {question.payload.definition}
          </p>
        )}
        {showSentence && (
          <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
            <strong>{isEn ? 'Context:' : 'Oración:'}</strong> {maskedSentence}
          </p>
        )}
        {showOrigin && (
          <p style={{ fontSize: '0.9rem', color: 'var(--sky-dark)' }}>
            <strong>{isEn ? 'Origin / Rule:' : 'Pista ortográfica:'}</strong> {question.payload.originOrRule}
          </p>
        )}
        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 700 }}>
          {isEn ? `${word.length} letters` : `${word.length} letras`} ·{' '}
          {question.payload.partOfSpeech}
        </div>
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          className="spelling-input"
          value={typed}
          disabled={checked}
          readOnly={inputMode === 'tiles'}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={isEn ? 'Spell the word here...' : 'Escribe la palabra aquí...'}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
        />

        {inputMode === 'type' && !isEn && (
          <div className="accent-keyboard" aria-label="Teclado de tildes y ñ">
            {SPANISH_ACCENTS.map((ch) => (
              <button key={ch} type="button" className="accent-key" disabled={checked} onClick={() => appendAccent(ch)}>
                {ch}
              </button>
            ))}
          </div>
        )}

        {inputMode === 'tiles' && (
          <div>
            <div className="letter-tiles">
              {scrambledTiles.map((ch, idx) => (
                <button
                  key={`${ch}-${idx}`}
                  type="button"
                  className="letter-tile"
                  disabled={checked || usedTileIndexes.includes(idx)}
                  onClick={() => handleTileClick(idx)}
                >
                  {ch}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 12 }}>
              <button type="button" className="btn btn-outline btn-sm" disabled={checked} onClick={handleBackspaceTile}>
                ⌫ {isEn ? 'Undo letter' : 'Borrar letra'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={checked}
                onClick={() => {
                  setTyped('');
                  setUsedTileIndexes([]);
                }}
              >
                {isEn ? 'Clear' : 'Limpiar'}
              </button>
            </div>
          </div>
        )}

        {!checked && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 22 }}>
            <button type="submit" className="btn btn-primary btn-lg" disabled={!typed.trim()}>
              {isEn ? 'Check Spelling' : 'Comprobar Deletreo'}
            </button>
          </div>
        )}
      </form>

      {/* Instant Feedback & Letter-by-Letter Diff */}
      {checked && (
        <div className={`feedback-banner ${isCorrect ? 'ok' : 'err'}`} style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            {isCorrect ? <CheckCircle2 size={26} /> : <XCircle size={26} />}
            <div>
              <strong style={{ fontSize: '1.08rem' }}>
                {isCorrect
                  ? isEn
                    ? `Perfect spelling: ${word.toUpperCase()}!`
                    : `¡Deletreo perfecto: ${word.toUpperCase()}!`
                  : isEn
                    ? `Correct spelling: ${word}`
                    : `Escritura correcta: ${word}`}
              </strong>
              <div style={{ marginTop: 6, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {Array.from(word).map((ch, idx) => {
                  const userCh = Array.from(typed.trim())[idx];
                  const match = userCh && userCh.toLowerCase() === ch.toLowerCase();
                  return (
                    <span
                      key={idx}
                      style={{
                        display: 'inline-flex',
                        width: 28,
                        height: 30,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 6,
                        fontWeight: 900,
                        background: match ? '#22C55E' : '#EF4444',
                        color: '#FFFFFF',
                        textTransform: 'uppercase'
                      }}
                    >
                      {ch}
                    </span>
                  );
                })}
              </div>
              {question.payload.syllables && (
                <p style={{ marginTop: 8, fontSize: '0.9rem' }}>
                  <strong>{isEn ? 'Syllables:' : 'Sílabas:'}</strong> {question.payload.syllables}
                </p>
              )}
              <p style={{ marginTop: 4, fontSize: '0.92rem' }}>{question.payload.originOrRule}</p>
            </div>
          </div>

          <button type="button" className={`btn ${isCorrect ? 'btn-primary' : 'btn-coral'}`} onClick={onNext}>
            {isEn ? 'Next Word' : 'Siguiente'}
          </button>
        </div>
      )}
    </div>
  );
}
